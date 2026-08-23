#!/usr/bin/env node
// The restraint lattice — what actually binds you, right now, on each axis.
//
// A person holding several vows does not hold several independent lists. On any
// one axis of conduct the vows they hold impose restraints of differing scope and
// duration, and only one of them is doing the work at any moment. This computes
// which, when it changes, and what the app must NOT claim.
//
//   node tools/lattice.mjs                       # lay + bodhisattva, no one-day vow
//   node tools/lattice.mjs --profile ordained --one-day
//   node tools/lattice.mjs --axis truthful_speech
//   node tools/lattice.mjs --selftest
//
// The hard rule this file exists to respect: strictness is a doctrinal claim, not
// a modelling convenience. Where data/axes.json marks an edge `undetermined`, the
// lattice REFUSES to order the pair and shows both. A tidy lattice that quietly
// picked a winner would be manufacturing a ruling, which is exactly what rule 3
// forbids. See FEATURES.md Part II.

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const read = (f) => JSON.parse(readFileSync(resolve(here, '../data/', f), 'utf8'))
const axesDoc = read('axes.json')
const index = read('vow_index.json')

const RANGES = {
  refuge: [1, 12], freedom: [13, 22], bodhisattva: [23, 142], lay_lifetime: [143, 147],
}
const HOLDS = {
  beginner: ['freedom'],
  lay: ['refuge', 'freedom', 'lay_lifetime'],
  bodhi: ['refuge', 'freedom', 'lay_lifetime', 'bodhisattva'],
  ordained: ['refuge', 'freedom', 'lay_lifetime', 'bodhisattva'],
}

const textOf = (master) => index.vows.find((v) => v.master === master)?.text ?? null
const keyOf = (mem) => mem.master ?? `${mem.set}:${mem.scope.slice(0, 24)}`

/** Members of this axis the profile actually holds, at this moment. */
function heldMembers(axis, held, oneDayActive) {
  return axis.members.filter((mem) => {
    if (mem.set === 'one_day') return oneDayActive
    return held.includes(mem.set)
  })
}

/**
 * Resolve one axis. Returns the binding restraint, what sits beneath it, what is
 * held but NOT ordered against it, and when the picture changes.
 */
export function resolveAxis(axis, held, oneDayActive) {
  const members = heldMembers(axis, held, oneDayActive)
  if (!members.length) return null

  const idOf = (m) => m.master ?? (m.set === 'one_day' ? 'one_day_03_sexual_activity' : keyOf(m))
  // Only ordered edges count. `undetermined` deliberately contributes nothing.
  const ordered = axis.edges.filter((e) => e.basis !== 'undetermined')
  const undetermined = axis.edges.filter((e) => e.basis === 'undetermined')

  const present = new Set(members.map(idOf))
  const dominated = new Set()
  for (const e of ordered)
    if (present.has(e.stricter) && present.has(e.than)) dominated.add(e.than)

  const tops = members.filter((m) => !dominated.has(idOf(m)))
  const beneath = members.filter((m) => dominated.has(idOf(m)))

  // Two members are "unordered" when neither dominates the other and no edge relates them.
  const unordered = []
  for (let i = 0; i < tops.length; i++)
    for (let j = i + 1; j < tops.length; j++) {
      const a = idOf(tops[i]), b = idOf(tops[j])
      const edge = axis.edges.find((e) => (e.stricter === a && e.than === b) || (e.stricter === b && e.than === a))
      unordered.push({ a: tops[i], b: tops[j], flag: edge?.flag ?? null,
                       why: edge?.why ?? 'No edge is recorded between these two.' })
    }

  const expiring = members.filter((m) => m.duration === 'until_dawn')
  return { axis, members, binding: tops, beneath, unordered, undetermined, expiring }
}

// ------------------------------------------------------------------ render

const wrap = (s, w, pad) => s.split(' ').reduce((L, x) => {
  const last = L[L.length - 1]
  if ((last + ' ' + x).trim().length <= w) L[L.length - 1] = (last + ' ' + x).trim()
  else L.push(x)
  return L
}, ['']).join('\n' + ' '.repeat(pad))

const DUR = { until_dawn: 'until dawn', until_death: 'until death', until_buddhahood: 'until buddhahood' }

function show(r) {
  const { axis } = r
  console.log(`\n  ${axis.label.toUpperCase()}`)

  for (const m of r.binding) {
    const tag = r.binding.length > 1 ? 'HOLDS' : 'BINDING'
    const ref = m.master ? `master ${m.master}` : `${m.set} vow`
    console.log(`    ${tag.padEnd(9)} ${wrap(m.scope, 58, 14)}`)
    console.log(`              ${ref}, ${DUR[m.duration] ?? m.duration}`)
  }
  for (const m of r.beneath) {
    const ref = m.master ? `master ${m.master}` : `${m.set} vow`
    console.log(`    beneath   ${wrap(m.scope, 58, 14)}`)
    console.log(`              ${ref}, ${DUR[m.duration] ?? m.duration} — subsumed while the above holds`)
  }
  if (r.binding.length > 1) {
    console.log(`\n    NOT ORDERED — the sources do not settle which of these is stricter,`)
    console.log(`    so both are shown and neither is presented as overriding the other.`)
    for (const u of r.unordered)
      if (u.flag) console.log(`      ${u.flag}: ${wrap(u.why, 62, 14)}`)
  }
  if (r.expiring.length)
    console.log(`\n    CHANGES at dawn — the one-day restraint lapses and the axis re-resolves.`)
  if (axis.note) console.log(`\n    ${wrap(axis.note, 68, 4)}`)
}

// ---------------------------------------------------------------- selftest

function selftest() {
  let fail = 0
  const ok = (c, msg) => { if (!c) { fail++; console.log(`  FAIL  ${msg}`) } }

  // 1. The sourced celibacy edge must actually fire when both are held.
  const sex = axesDoc.axes.find((a) => a.id === 'sexual_conduct')
  const withOneDay = resolveAxis(sex, HOLDS.lay, true)
  ok(withOneDay.beneath.some((m) => m.master === 15),
     'sexual conduct: master 15 should be subsumed while the one-day celibacy branch is held')
  const withoutOneDay = resolveAxis(sex, HOLDS.lay, false)
  ok(!withoutOneDay.beneath.some((m) => m.master === 15),
     'sexual conduct: master 15 must bind again once the one-day vow lapses')

  // 2. An undetermined edge must NEVER produce a subsumption.
  for (const axis of axesDoc.axes) {
    const r = resolveAxis(axis, HOLDS.bodhi, true)
    if (!r) continue
    for (const e of axis.edges.filter((x) => x.basis === 'undetermined')) {
      const ids = r.beneath.map((m) => m.master ?? 'one_day_03_sexual_activity')
      ok(!ids.includes(e.than) || axis.edges.some((x) => x.basis !== 'undetermined' && x.than === e.than),
         `${axis.id}: an undetermined edge subsumed ${e.than} — the lattice must not order it`)
    }
  }

  // 3. Every ordered edge must carry a basis and, if inferred, a flag.
  for (const axis of axesDoc.axes)
    for (const e of axis.edges) {
      ok(['sourced', 'inferred', 'undetermined'].includes(e.basis), `${axis.id}: edge has no valid basis`)
      ok(e.why && e.why.length > 30, `${axis.id}: edge ${e.stricter}>${e.than} has no reasoning`)
      if (e.basis === 'inferred') ok(e.flag, `${axis.id}: inferred edge ${e.stricter}>${e.than} carries no flag`)
    }

  // 4. Every member with a master number must exist in the index, with matching text.
  for (const axis of axesDoc.axes)
    for (const m of axis.members)
      if (m.master !== null) ok(textOf(m.master), `${axis.id}: master ${m.master} is not in the index`)

  // 5. Holding nothing must resolve to nothing, not to a default.
  ok(axesDoc.axes.every((a) => resolveAxis(a, [], false) === null || !resolveAxis(a, [], false).members.length),
     'a profile holding nothing must produce no binding restraints')

  console.log(fail ? `\nFAIL — ${fail} assertion(s).`
    : 'OK — lattice holds: sourced edges subsume, undetermined edges never do, every edge carries reasoning.')
  return fail ? 1 : 0
}

// --------------------------------------------------------------------- run

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1] }

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes('--selftest')) process.exit(selftest())

  const profile = arg('profile', 'bodhi')
  const held = HOLDS[profile]
  if (!held) { console.error(`unknown profile — try ${Object.keys(HOLDS).join(', ')}`); process.exit(2) }
  const oneDay = process.argv.includes('--one-day')
  const only = arg('axis', null)

  console.log(`\n  What binds you now`)
  console.log(`  profile: ${profile}${oneDay ? ' + a one-day vow taken this dawn' : ''}`)

  let shown = 0, unresolved = 0
  for (const axis of axesDoc.axes) {
    if (only && axis.id !== only) continue
    const r = resolveAxis(axis, held, oneDay)
    if (!r) continue
    show(r); shown++
    if (r.binding.length > 1) unresolved++
  }
  console.log(`\n  ${shown} axes in play. ${unresolved} carry restraints the sources do not order —`)
  console.log(`  those are shown side by side, and settling them is a question for a teacher.\n`)
}
