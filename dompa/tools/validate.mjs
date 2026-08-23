#!/usr/bin/env node
// dompa corpus validator — no dependencies, on purpose.
//
// The package has to run in a fresh checkout with nothing installed, so this
// implements the slice of JSON Schema 2020-12 that data/vow.schema.json uses
// rather than pulling in a validator. If you add a keyword to a schema, add it
// here too — a silently-unsupported keyword validates everything.
//
// Two layers:
//   1. schema validation of vow-set documents against data/vow.schema.json
//   2. corpus invariants the schema cannot express, including cross-file link
//      resolution and the rules in CLAUDE.md that are structural rather than
//      shape-level
//
//   node tools/validate.mjs
//
// Sibling gate, which this does NOT do: python3 tools/check_tibetan.py

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dataDir = resolve(here, '../data')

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

function validate(data, schema, root, path = '$') {
  if (schema === true) return []
  if (schema === false) return [`${path}: schema forbids any value`]
  const errs = []

  for (const kw of Object.keys(schema))
    if (!SUPPORTED.has(kw)) errs.push(`${path}: unsupported schema keyword "${kw}"`)

  if (schema.$ref) errs.push(...validate(data, resolveRef(schema.$ref, root), root, path))

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type]
    if (!types.some((t) => typeMatches(data, t)))
      errs.push(`${path}: expected ${types.join('|')}, got ${typeOf(data)}`)
  }
  if (schema.enum && !schema.enum.some((e) => deepEqual(e, data)))
    errs.push(`${path}: ${JSON.stringify(data)} not in enum ${JSON.stringify(schema.enum)}`)
  if ('const' in schema && !deepEqual(schema.const, data))
    errs.push(`${path}: expected ${JSON.stringify(schema.const)}, got ${JSON.stringify(data)}`)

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

// --- corpus invariants -----------------------------------------------------

const BINDING_FACTOR_TIERS = new Set(['bodhisattva', 'secret'])
// CLAUDE.md rule 6: no aggregate over observations, under any name.
const BANNED_IN_CONTENT = [/\bstreak\b/i, /\bisBroken\b/, /\bdays clean\b/i]

function records(doc) {
  return [...(doc.vows ?? []), ...(doc.deeds ?? []), ...(doc.frames ?? []), ...(doc.courses ?? [])]
}

function corpusChecks(docs) {
  const errors = [], warnings = []
  const allIds = new Map()

  for (const { name, doc } of docs) {
    for (const r of records(doc)) {
      if (allIds.has(r.id)) errors.push(`${name}: id "${r.id}" already defined in ${allIds.get(r.id)}`)
      allIds.set(r.id, name)
    }
  }

  for (const { name, doc } of docs) {
    const declared = new Set((doc.review_flags ?? []).map((f) => f.id))
    const referenced = new Set()

    if (doc.gated === true && !doc.gate_kind)
      errors.push(`${name}: set is gated but names no gate_kind — gating without a stated gate is rule 1 unenforced`)

    for (const r of records(doc)) {
      const at = `${name}:${r.id}`

      for (const f of r.review_flags ?? []) {
        referenced.add(f)
        if (!declared.has(f)) errors.push(`${at}: references review flag ${f}, not declared in this file`)
      }

      if (r.alignment === 'unverified' && r.reconciliation_required !== true)
        errors.push(`${at}: alignment is unverified but reconciliation_required is not true`)

      const nameSets = [r.names, r.negative?.names, r.positive?.names].filter(Boolean)
      for (const n of nameSets) {
        if (n.acip && !n.tibetan)
          errors.push(`${at}: has acip ${JSON.stringify(n.acip)} but no tibetan — run tools/check_tibetan.py --generate`)
        if (n.hgm_locked === false && !n.deviation)
          errors.push(`${at}: hgm_locked is false without a DEVIATION marker (rule 2)`)
      }

      // The category-error guard. The four binding factors frame bodhisattva and
      // tantric root vows only; showing them elsewhere teaches something false.
      if (r.binding_factors_apply === true && !BINDING_FACTOR_TIERS.has(r.tier))
        errors.push(`${at}: binding_factors_apply is true on tier "${r.tier}" — the four binding factors are not the frame for this class of vow (CLAUDE.md)`)

      for (const link of [...(r.deed_links ?? []), ...(r.vow_links ?? []), ...(r.related_vow_ids ?? [])])
        if (!allIds.has(link))
          warnings.push(`${at}: link "${link}" does not resolve — expected once that tier is authored`)
    }

    // A document with records must attach its open flags to one, or nobody sees them.
    // A reference document with no records carries its flags at document level, which is
    // legitimate — hgm_source.json is about the source itself, not about any one vow.
    if (records(doc).length) {
      for (const f of doc.review_flags ?? [])
        if (f.status === 'open' && !referenced.has(f.id))
          errors.push(`${name}: ${f.id} is open but no record carries it — a flag nobody sees is not a flag`)
    }

    const text = JSON.stringify(doc)
    for (const pattern of BANNED_IN_CONTENT)
      if (pattern.test(text)) errors.push(`${name}: content matches banned pattern ${pattern} (CLAUDE.md rule 6)`)
  }

  return { errors, warnings }
}

// --- lattice documents: edges must be justified and their flags declared ----
function latticeChecks(docs) {
  const errs = []
  for (const { name, doc } of docs) {
    if (doc.doc_kind !== 'lattice') continue
    const declared = new Set((doc.review_flags ?? []).map((f) => f.id))
    for (const axis of doc.axes ?? []) {
      for (const e of axis.edges ?? []) {
        if (!['sourced', 'inferred', 'undetermined'].includes(e.basis))
          errs.push(`${name}:${axis.id}: edge ${e.stricter}>${e.than} has no valid basis`)
        if (!e.why || e.why.length < 30)
          errs.push(`${name}:${axis.id}: edge ${e.stricter}>${e.than} states no reasoning`)
        // An inferred edge orders two restraints on a reading rather than a citation.
        // It must carry a flag, or the reading silently becomes a ruling.
        if (e.basis === 'inferred' && !e.flag)
          errs.push(`${name}:${axis.id}: inferred edge ${e.stricter}>${e.than} carries no review flag`)
        if (e.flag && !declared.has(e.flag))
          errs.push(`${name}:${axis.id}: edge cites ${e.flag}, which is not declared in this file`)
      }
    }
  }
  return errs
}

// --- run -------------------------------------------------------------------

const files = readdirSync(dataDir).filter((f) => f.endsWith('.json') && !f.endsWith('.schema.json')).sort()
const docs = files.map((f) => ({ name: f, doc: JSON.parse(readFileSync(join(dataDir, f), 'utf8')) }))
const vowSchema = JSON.parse(readFileSync(join(dataDir, 'vow.schema.json'), 'utf8'))

const errors = []
let schemaChecked = 0
for (const { name, doc } of docs) {
  // An index document carries printed text and numbering only — no definitions, no four
  // branches, no schools. Holding it to the vow-set schema would demand fields the source
  // does not give, which is how corpora get invented content. It gets its own check below.
  if (!doc.vows || doc.doc_kind === 'vow_index') continue
  errors.push(...validate(doc, vowSchema, vowSchema, name))
  schemaChecked++
}

// --- index documents: the master sequence must be complete and unique -------
let indexed = 0
for (const { name, doc } of docs) {
  if (doc.doc_kind !== 'vow_index') continue
  const masters = doc.vows.map((v) => v.master)
  const expected = doc.count ?? masters.length
  const seen = new Set()
  for (const m of masters) {
    if (typeof m !== 'number') errors.push(`${name}: a row has no master number`)
    else if (seen.has(m)) errors.push(`${name}: master ${m} appears more than once`)
    seen.add(m)
  }
  for (let m = 1; m <= expected; m++)
    if (!seen.has(m)) errors.push(`${name}: master ${m} is missing from the sequence`)
  for (const v of doc.vows)
    if (!v.text || v.text.length < 3) errors.push(`${name}: master ${v.master} has no text`)
  indexed += masters.length
}

const { errors: cErrors, warnings } = corpusChecks(docs)
errors.push(...cErrors, ...latticeChecks(docs))

if (errors.length) {
  console.error(`FAIL — ${errors.length} problem(s):`)
  for (const e of errors) console.error('  ' + e)
  process.exit(1)
}

const all = docs.flatMap(({ doc }) => records(doc))
const unverified = all.filter((r) => r.alignment === 'unverified').length
const openFlags = docs.flatMap(({ doc }) => doc.review_flags ?? []).filter((f) => f.status === 'open').length

console.log(`OK — ${docs.length} corpus file(s), ${all.length} record(s); ${schemaChecked} schema-validated.`)
if (indexed) console.log(`     ${indexed} indexed vow(s), master sequence complete and unique.`)
console.log(`     ${unverified} unverified against HGM, ${openFlags} review flag(s) open.`)
if (warnings.length) {
  console.log(`     ${warnings.length} unresolved link(s) to tiers not yet authored:`)
  const shown = warnings.slice(0, 6)
  for (const w of shown) console.log('       ' + w)
  if (warnings.length > shown.length) console.log(`       … and ${warnings.length - shown.length} more`)
}
console.log(`     Not checked here: Tibetan round-trip. Run python3 tools/check_tibetan.py`)
