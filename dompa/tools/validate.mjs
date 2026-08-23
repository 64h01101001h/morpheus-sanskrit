#!/usr/bin/env node
// dompa corpus validator — no dependencies, on purpose.
//
// The handoff package has to run in a fresh directory with nothing installed,
// so this implements the slice of JSON Schema 2020-12 that vow.schema.json
// actually uses rather than pulling in a validator. If you add a keyword to the
// schema, add it here too — a silently-unsupported keyword validates everything.
//
//   node dompa/tools/validate.mjs [schema.json] [data.json]

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const schemaPath = process.argv[2] ?? resolve(here, '../schema/vow.schema.json')
const dataPath = process.argv[3] ?? resolve(here, '../data/one_day_vows.json')

const SUPPORTED = new Set([
  '$schema', '$id', '$defs', '$ref', 'title', 'description',
  'type', 'enum', 'const', 'required', 'properties', 'additionalProperties',
  'items', 'minItems', 'minLength', 'minimum', 'pattern',
  'oneOf', 'anyOf', 'allOf', 'not', 'if', 'then', 'else',
])

const typeOf = (v) =>
  v === null ? 'null' : Array.isArray(v) ? 'array'
  : Number.isInteger(v) ? 'integer' : typeof v === 'number' ? 'number' : typeof v

const typeMatches = (v, t) =>
  t === 'number' ? (typeOf(v) === 'number' || typeOf(v) === 'integer') : typeOf(v) === t

const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function resolveRef(ref, root) {
  if (!ref.startsWith('#/')) throw new Error(`unsupported $ref: ${ref}`)
  let node = root
  for (const seg of ref.slice(2).split('/')) {
    node = node[seg.replace(/~1/g, '/').replace(/~0/g, '~')]
    if (node === undefined) throw new Error(`unresolvable $ref: ${ref}`)
  }
  return node
}

// Returns an array of error strings. Empty means valid.
function validate(data, schema, root, path = '$') {
  if (schema === true) return []
  if (schema === false) return [`${path}: schema forbids any value`]
  const errs = []

  for (const kw of Object.keys(schema)) {
    if (!SUPPORTED.has(kw)) errs.push(`${path}: unsupported schema keyword "${kw}" — validator would ignore it`)
  }

  if (schema.$ref) errs.push(...validate(data, resolveRef(schema.$ref, root), root, path))

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type]
    if (!types.some((t) => typeMatches(data, t)))
      errs.push(`${path}: expected ${types.join('|')}, got ${typeOf(data)}`)
  }
  if (schema.enum && !schema.enum.some((e) => deepEqual(e, data)))
    errs.push(`${path}: ${JSON.stringify(data)} not in enum ${JSON.stringify(schema.enum)}`)
  if ('const' in schema && !deepEqual(schema.const, data))
    errs.push(`${path}: expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(data)}`)

  if (typeof data === 'string') {
    if (schema.minLength != null && data.length < schema.minLength)
      errs.push(`${path}: length ${data.length} < minLength ${schema.minLength}`)
    if (schema.pattern && !new RegExp(schema.pattern).test(data))
      errs.push(`${path}: ${JSON.stringify(data)} does not match /${schema.pattern}/`)
  }
  if (typeof data === 'number' && schema.minimum != null && data < schema.minimum)
    errs.push(`${path}: ${data} < minimum ${schema.minimum}`)

  if (Array.isArray(data)) {
    if (schema.minItems != null && data.length < schema.minItems)
      errs.push(`${path}: ${data.length} items < minItems ${schema.minItems}`)
    if (schema.items) data.forEach((v, i) => errs.push(...validate(v, schema.items, root, `${path}[${i}]`)))
  }

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const key of schema.required ?? [])
      if (!(key in data)) errs.push(`${path}: missing required property "${key}"`)
    for (const [key, sub] of Object.entries(schema.properties ?? {}))
      if (key in data) errs.push(...validate(data[key], sub, root, `${path}.${key}`))
    if (schema.additionalProperties === false) {
      const known = new Set(Object.keys(schema.properties ?? {}))
      for (const key of Object.keys(data))
        if (!known.has(key)) errs.push(`${path}: unexpected property "${key}"`)
    }
  }

  for (const sub of schema.allOf ?? []) errs.push(...validate(data, sub, root, path))
  if (schema.anyOf && !schema.anyOf.some((s) => validate(data, s, root, path).length === 0))
    errs.push(`${path}: matched none of anyOf`)
  if (schema.oneOf) {
    const hits = schema.oneOf.filter((s) => validate(data, s, root, path).length === 0).length
    if (hits !== 1) errs.push(`${path}: matched ${hits} of oneOf, expected exactly 1`)
  }
  if (schema.not && validate(data, schema.not, root, path).length === 0)
    errs.push(`${path}: matched "not" schema`)
  if (schema.if) {
    const branch = validate(data, schema.if, root, path).length === 0 ? schema.then : schema.else
    if (branch) errs.push(...validate(data, branch, root, path))
  }

  return errs
}

// --- corpus rules the schema cannot express -------------------------------

function corpusChecks(doc) {
  const errs = []
  const declared = new Set((doc.review_flags ?? []).map((f) => f.id))
  const referenced = new Set()
  const ids = new Set()
  const ordinals = []

  for (const r of doc.records ?? []) {
    if (ids.has(r.id)) errs.push(`duplicate record id "${r.id}"`)
    ids.add(r.id)
    ordinals.push(r.ordinal)
    for (const f of r.review_flags ?? []) {
      referenced.add(f)
      if (!declared.has(f)) errs.push(`${r.id}: references undeclared review flag ${f}`)
    }
    // CLAUDE.md 1.3 — Tibetan Unicode is generated, never stored.
    if (r.name?.tib_unicode !== null) errs.push(`${r.id}: name.tib_unicode must be null (generated at build time)`)
    // CLAUDE.md 1.2 — the HGM lock, restated as an assertion rather than a hope.
    if (r.alignment === 'unverified' && !r.reconciliation_required)
      errs.push(`${r.id}: unverified records must set reconciliation_required`)
    if (r.alignment === 'deviation' && !r.deviation?.justification)
      errs.push(`${r.id}: deviation without justification`)
  }

  for (const f of doc.review_flags ?? [])
    if (f.status === 'open' && !referenced.has(f.id))
      errs.push(`${f.id} is open but no record carries it — a flag nobody sees is not a flag`)

  ordinals.sort((a, b) => a - b)
  ordinals.forEach((o, i) => { if (o !== i + 1) errs.push(`ordinals must be contiguous from 1; found ${ordinals.join(',')}`) })

  if (doc.authored?.from_sources_in_hand === false) {
    const bad = (doc.records ?? []).filter((r) => r.alignment !== 'unverified')
    if (bad.length) errs.push(`from_sources_in_hand is false, so no record may claim alignment other than unverified: ${bad.map((r) => r.id).join(', ')}`)
  }
  return errs
}

// --- run -------------------------------------------------------------------

const schema = JSON.parse(readFileSync(schemaPath, 'utf8'))
const data = JSON.parse(readFileSync(dataPath, 'utf8'))
const errors = [...validate(data, schema, schema), ...corpusChecks(data)]

if (errors.length) {
  console.error(`FAIL — ${errors.length} problem(s):`)
  for (const e of errors) console.error('  ' + e)
  process.exit(1)
}

const open = (data.review_flags ?? []).filter((f) => f.status === 'open').length
const unver = (data.records ?? []).filter((r) => r.alignment === 'unverified').length
console.log(`OK — ${data.corpus_id} v${data.corpus_version}: ${data.records.length} records validate.`)
console.log(`     ${unver} unverified against HGM (corpus capped at T2), ${open} review flag(s) open.`)
