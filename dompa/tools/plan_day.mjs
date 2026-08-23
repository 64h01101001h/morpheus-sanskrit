#!/usr/bin/env node
// Plan a real day from the real corpus.
//
// This is the app's core loop in miniature, and it exercises the whole chain:
// the HGM index -> the held-vow profile -> the rotation -> six checkpoints with
// actual vow text. If this prints something a practitioner could use, the data
// model and the scheduler are both sound.
//
//   node tools/plan_day.mjs                     # today, default profile
//   node tools/plan_day.mjs --day 0 --days 3    # first three days
//   node tools/plan_day.mjs --profile ordained --checkpoints 6
//   node tools/plan_day.mjs --coverage          # prove every vow is reached
//
// The plan is a pure function of the day index and the profile. Nothing is
// stored, so there is no cursor to lose and nothing to sync — which is a
// privacy property as much as a reliability one. See THREAT-MODEL.md.

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makePlanner } from './rotation.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const index = JSON.parse(readFileSync(resolve(here, '../data/vow_index.json'), 'utf8'))

// The sections of the source booklet, as trackable sets. Ranges are the master
// numbers printed beside each entry — the citation system, see hgm_source.json.
export const SETS = [
  { id: 'refuge',             label: 'Refuge commitments',            range: [1, 12],    tier: 'refuge' },
  { id: 'freedom',            label: 'Vows of freedom (the ten)',     range: [13, 22],   tier: 'ten_deeds' },
  { id: 'bodhisattva_root',   label: 'Bodhisattva root downfalls',    range: [23, 57],   tier: 'bodhisattva' },
  { id: 'bodhisattva_second', label: 'Bodhisattva secondary offenses', range: [58, 125], tier: 'bodhisattva' },
  { id: 'bodhichitta',        label: 'Precepts of the wish',          range: [126, 134], tier: 'bodhisattva' },
  { id: 'black_white',        label: 'Black and white deeds',         range: [135, 142], tier: 'bodhisattva' },
  { id: 'lay_lifetime',       label: "Lifetime layperson's vows",     range: [143, 147], tier: 'lay_full' },
]

// Who holds what. The ladder in CLAUDE.md decides which of these a user sees;
// these are the shapes worth testing the rotation against.
export const PROFILES = {
  beginner:  ['freedom'],
  refugee:   ['refuge', 'freedom'],
  lay:       ['refuge', 'freedom', 'lay_lifetime'],
  bodhi:     ['refuge', 'freedom', 'lay_lifetime', 'bodhisattva_root', 'bodhisattva_second'],
  ordained:  SETS.map((s) => s.id),
}

const vowsIn = (set) =>
  index.vows.filter((v) => v.master >= set.range[0] && v.master <= set.range[1])

// The four bodhisattva sections are one vow class — you take the bodhisattva vows
// once, not four times. Grouping them is the correct model, and it is also what
// makes the daily-touch guarantee reachable: seven sections do not fit in six
// checkpoints, four sets do. Grouping is therefore the default.
const GROUPS = {
  bodhisattva: {
    label: 'Bodhisattva vows',
    members: ['bodhisattva_root', 'bodhisattva_second', 'bodhichitta', 'black_white'],
  },
}

export function buildPlanner(profileName, checkpoints, { grouped = true } = {}) {
  const held = PROFILES[profileName]
  if (!held) throw new Error(`unknown profile "${profileName}" — try ${Object.keys(PROFILES).join(', ')}`)
  let chosen = SETS.filter((s) => held.includes(s.id))

  if (grouped) {
    const merged = []
    for (const [gid, g] of Object.entries(GROUPS)) {
      const inGroup = chosen.filter((s) => g.members.includes(s.id))
      if (inGroup.length > 1) {
        const lo = Math.min(...inGroup.map((s) => s.range[0]))
        const hi = Math.max(...inGroup.map((s) => s.range[1]))
        merged.push({ id: gid, label: g.label, range: [lo, hi], tier: inGroup[0].tier, merged: true })
        chosen = chosen.filter((s) => !g.members.includes(s.id))
      }
    }
    chosen = [...chosen, ...merged].sort((a, b) => a.range[0] - b.range[0])
  }

  const sets = chosen.map((s) => ({ id: s.id, itemCount: vowsIn(s).length }))
  return { planner: makePlanner(sets, checkpoints), sets, resolved: chosen }
}

const wrap = (s, width, pad) =>
  s.split(' ').reduce((lines, w) => {
    const last = lines[lines.length - 1]
    if ((last + ' ' + w).trim().length <= width) lines[lines.length - 1] = (last + ' ' + w).trim()
    else lines.push(w)
    return lines
  }, ['']).join('\n' + ' '.repeat(pad))

let RESOLVED = SETS
function printDay(planner, day, checkpoints) {
  // Times are illustrative. The real ones come from dayBoundaries(): dawn and
  // true solar noon are computed, the rest are the user's own choices.
  const CLOCK = { 6: ['dawn', 'mid-morning', 'solar noon', 'mid-afternoon', 'dusk', 'before sleep'] }
  const labels = CLOCK[checkpoints] ?? Array.from({ length: checkpoints }, (_, i) => `check ${i + 1}`)

  console.log(`\n  Day ${day}`)
  for (const c of planner.plan(day)) {
    const set = RESOLVED.find((s) => s.id === c.setId)
    const items = vowsIn(set)
    const picked = c.itemIndexes.map((i) => items[i]).filter(Boolean)
    console.log(`\n  ${(labels[c.checkpoint] ?? '').padEnd(14)} ${set.label}`)
    for (const v of picked)
      console.log(`     ${String(v.master).padStart(3)}  ${wrap(v.text, 66, 10)}`)
  }
}

function coverage(planner, sets, checkpoints) {
  const W = Math.max(...sets.map((s) => RESOLVED.find((x) => x.id === s.id).label.length), 3)
  console.log(`\n  Coverage — ${checkpoints} checkpoints a day\n`)
  console.log(`  ${'set'.padEnd(W)} ${'vows'.padStart(5)}  ${'seen'.padStart(12)}  full cycle`)
  let worst = 0
  for (const s of sets) {
    const set = RESOLVED.find((x) => x.id === s.id)
    const cycle = planner.cycleDays(s.id)
    worst = Math.max(worst, cycle ?? 0)
    // Averaged over the rotation period, because in crowded mode a set can get
    // nothing on a given day. Reporting day 0 alone would print a misleading 0.
    const SAMPLE = 60
    let slots = 0, daysHit = 0
    for (let d = 0; d < SAMPLE; d++) {
      const n = planner.slotsFor(s.id, d)
      slots += n * planner.batchFor(s.id)
      if (n) daysHit++
    }
    const per = (slots / SAMPLE).toFixed(1)
    const freq = daysHit === SAMPLE ? 'every day' : `${(SAMPLE / daysHit).toFixed(1)}d apart`
    console.log(`  ${set.label.padEnd(W)} ${String(s.itemCount).padStart(5)}  ` +
                `${(per + '/d').padStart(12)}  ${cycle} days, ${freq}`)
  }
  const total = sets.reduce((a, s) => a + s.itemCount, 0)
  console.log(`\n  ${total} vows held. Every one is reached within ${worst} days.`)

  if (planner.crowded) {
    console.log(`\n  NOTE — ${sets.length} sets do not fit in ${checkpoints} checkpoints, so the`)
    console.log(`  daily-touch guarantee does NOT hold here. Each set is reached at least`)
    console.log(`  once every ${planner.floorPeriod} days instead. To restore it, either raise the`)
    console.log(`  checkpoint count to ${sets.length}, or group sections into fewer sets —`)
    console.log(`  the four bodhisattva sections are one vow class — try without --ungrouped.`)
  } else {
    console.log(`  Every set is touched every single day.`)
  }

  // Prove it rather than assert it.
  let bad = 0
  for (const s of sets) {
    const cycle = planner.cycleDays(s.id)
    const seen = new Set()
    for (let d = 0; d < cycle; d++)
      for (const c of planner.plan(d)) if (c.setId === s.id) c.itemIndexes.forEach((i) => seen.add(i))
    if (seen.size !== s.itemCount) { bad++; console.log(`  FAIL ${s.id}: ${seen.size}/${s.itemCount}`) }
  }
  console.log(bad ? `\n  FAIL — ${bad} set(s) do not complete.` : `\n  Verified: every vow appears in its cycle.`)
  return bad
}

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const profile = arg('profile', 'bodhi')
  const checkpoints = Number(arg('checkpoints', 6))
  const start = Number(arg('day', 0))
  const days = Number(arg('days', 1))
  const grouped = !process.argv.includes('--ungrouped')
  const { planner, sets, resolved } = buildPlanner(profile, checkpoints, { grouped })
  RESOLVED = resolved

  console.log(`\n  ${index.set_name_english}`)
  console.log(`  profile: ${profile} — ${sets.length} set(s) held, ${checkpoints} checkpoints a day` +
              (grouped ? '' : '  [ungrouped]'))

  if (process.argv.includes('--coverage')) process.exit(coverage(planner, sets, checkpoints) ? 1 : 0)
  for (let d = start; d < start + days; d++) printDay(planner, d, checkpoints)
  console.log()
}
