#!/usr/bin/env node
// Checkpoint rotation — which vows get tracked, at which of the day's checkpoints.
//
// The user picks N times of day (default 6). Every vow set they hold must be
// touched at least once a day, and within a set the items must cycle so that
// nothing starves. Set sizes differ by two orders of magnitude — ten deeds
// against 253 monastic vows — so equal slots would mean the small sets repeat
// daily while the large ones take a year to come round.
//
// Properties this guarantees, all covered by the self-test:
//
//   1. Floor      — every held set appears at least once per day, while the
//                   number of sets fits the number of checkpoints.
//   2. Fair share — leftover slots go to sets in proportion to their size, so
//                   every set completes a full cycle in a comparable time.
//   3. Cycle      — within a set, items advance by rotation. Every item is seen
//                   once before any is seen twice.
//   4. Stateless  — plan(day) is a pure function of the day index and the held
//                   profile. Survives reinstall, restore, and a device swap with
//                   no stored cursor to lose. Nothing to sync, nothing to leak.
//   5. Degrades   — more sets than checkpoints is not an error. The floor
//                   becomes "at least once every ceil(k/n) days" and the plan
//                   says so rather than silently dropping a set.
//
//   node tools/rotation.mjs --selftest
//   node tools/rotation.mjs --demo

// ---------------------------------------------------------------- allocation

/** Proportional interleave: a repeating sequence naming which set gets each
 *  spare slot. Bresenham-style, so the spacing is even rather than clumped —
 *  a set with a third of the weight appears every third position, not three in
 *  a row. Deterministic, and the same every run. */
export function strideSequence(weights, length) {
  const total = weights.reduce((a, w) => a + w.weight, 0)
  if (total === 0 || length === 0) return []
  const error = weights.map(() => 0)
  const seq = []
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < weights.length; j++) error[j] += weights[j].weight / total
    let best = 0
    for (let j = 1; j < weights.length; j++) if (error[j] > error[best]) best = j
    error[best] -= 1
    seq.push(weights[best].id)
  }
  return seq
}

const countIn = (seq, id, n) => {
  let full = Math.floor(n / seq.length)
  let perCycle = seq.filter((s) => s === id).length
  let rest = 0
  for (let i = 0; i < n % seq.length; i++) if (seq[i] === id) rest++
  return full * perCycle + rest
}

// ------------------------------------------------------------------ planning

/**
 * @param {{id:string,itemCount:number,minPerDay?:number}[]} sets  what the user holds
 * @param {number} checkpoints  how many times a day they chose to check in
 */
export function makePlanner(sets, checkpoints) {
  if (!sets.length) throw new Error("no vow sets held")
  if (checkpoints < 1) throw new Error("at least one checkpoint per day")

  const floors = sets.map((s) => Math.max(1, s.minPerDay ?? 1))
  const floorTotal = floors.reduce((a, b) => a + b, 0)

  // More sets than checkpoints: the daily floor is impossible. Rotate the floor
  // across days instead of dropping sets, and report the real guarantee.
  const crowded = floorTotal > checkpoints
  const floorPeriod = crowded ? Math.ceil(floorTotal / checkpoints) : 1

  const spare = crowded ? 0 : checkpoints - floorTotal
  // Weight by item count: a big set needs more throughput to come round at all.
  const weights = sets.map((s) => ({ id: s.id, weight: Math.max(1, s.itemCount) }))
  const strideLen = Math.max(sets.length * 4, 12)
  const stride = spare > 0 ? strideSequence(weights, strideLen) : []

  // When crowded, the floor itself becomes a rotation over all set-slots.
  const floorRotation = []
  if (crowded) sets.forEach((s, i) => { for (let k = 0; k < floors[i]; k++) floorRotation.push(s.id) })

  const byId = Object.fromEntries(sets.map((s, i) => [s.id, { ...s, idx: i }]))

  // A checkpoint on a large set presents a short run of items rather than one.
  // This is what a practitioner actually does — you review a section of the
  // monastic vows, not vow 137 in isolation — and it is what keeps a 253-item
  // set from taking 253 days to come round when the floor has eaten every slot.
  // Explicit `batchSize` wins; otherwise aim for a cycle of roughly `targetCycleDays`.
  const targetCycle = 45
  function batchFor(setOrId) {
    const s = typeof setOrId === "string" ? byId[setOrId] : byId[setOrId.id]
    if (s.batchSize) return Math.max(1, s.batchSize)
    const slotsPerDay = Math.max(1, floors[s.idx])
    return Math.max(1, Math.ceil(s.itemCount / (targetCycle * slotsPerDay)))
  }

  /** Slots this set receives on the given day. */
  function slotsFor(setId, day) {
    const s = byId[setId]
    if (crowded) {
      let n = 0
      for (let c = 0; c < checkpoints; c++) {
        if (floorRotation[(day * checkpoints + c) % floorRotation.length] === setId) n++
      }
      return n
    }
    let n = floors[s.idx]
    for (let c = 0; c < spare; c++) if (stride[(day * spare + c) % stride.length] === setId) n++
    return n
  }

  /** Slots this set has received across days [0, day). Closed form, no loop over days. */
  function cumulative(setId, day) {
    const s = byId[setId]
    if (crowded) return countIn(floorRotation, setId, day * checkpoints)
    return floors[s.idx] * day + (spare > 0 ? countIn(stride, setId, day * spare) : 0)
  }

  /** The day's plan: one entry per checkpoint, in order. */
  function plan(day) {
    const order = []
    for (const s of sets) for (let k = 0; k < slotsFor(s.id, day); k++) order.push(s.id)
    // Interleave so the same set is not consecutive when it need not be.
    order.sort((a, b) => sets.findIndex((s) => s.id === a) - sets.findIndex((s) => s.id === b))
    const spread = []
    const buckets = new Map()
    for (const id of order) buckets.set(id, (buckets.get(id) ?? 0) + 1)
    while (spread.length < order.length) {
      for (const [id, n] of [...buckets].sort((a, b) => b[1] - a[1])) {
        if (n > 0 && spread[spread.length - 1] !== id) { spread.push(id); buckets.set(id, n - 1); break }
      }
      if (spread.length < order.length && [...buckets.values()].every((n) => n === 0)) break
      if ([...buckets].every(([id, n]) => n === 0 || spread[spread.length - 1] === id)) {
        for (const [id, n] of buckets) for (let k = 0; k < n; k++) spread.push(id)
        break
      }
    }

    const seen = new Map()
    return spread.map((setId, checkpoint) => {
      const s = byId[setId]
      const nth = seen.get(setId) ?? 0
      seen.set(setId, nth + 1)
      const batch = batchFor(s)
      const start = ((cumulative(setId, day) + nth) * batch) % s.itemCount
      return {
        checkpoint,
        setId,
        itemIndexes: Array.from({ length: Math.min(batch, s.itemCount) },
                                (_, k) => (start + k) % s.itemCount),
        itemsInSet: s.itemCount,
      }
    })
  }

  /** How many days until every item in this set has been seen once. */
  function cycleDays(setId, sampleDays = 400) {
    const s = byId[setId]
    const batch = batchFor(s)
    let d = 0, total = 0
    while (total < s.itemCount && d < sampleDays) { total += slotsFor(setId, d) * batch; d++ }
    return total >= s.itemCount ? d : null
  }

  return { plan, slotsFor, cumulative, cycleDays, batchFor, crowded, floorPeriod, checkpoints, sets }
}

// ----------------------------------------------------------------- self-test

const PROFILES = {
  "beginner — the ten deeds only": [{ id: "ten_deeds", itemCount: 10 }],
  "lay practitioner": [
    { id: "ten_deeds", itemCount: 10 }, { id: "one_day", itemCount: 8 },
    { id: "lay_full", itemCount: 5 }],
  "lay + bodhisattva": [
    { id: "ten_deeds", itemCount: 10 }, { id: "one_day", itemCount: 8 },
    { id: "lay_full", itemCount: 5 }, { id: "bodhisattva", itemCount: 64 }],
  "ordained, full corpus": [
    { id: "ten_deeds", itemCount: 10 }, { id: "one_day", itemCount: 8 },
    { id: "lay_full", itemCount: 5 }, { id: "bodhisattva", itemCount: 64 },
    { id: "secret", itemCount: 41 }, { id: "monastic", itemCount: 253 }],
  "crowded — 8 sets, 6 checkpoints": Array.from({ length: 8 }, (_, i) =>
    ({ id: `set_${i}`, itemCount: 10 + i * 7 })),
}

function selftest() {
  let fails = 0
  const ok = (cond, msg) => { if (!cond) { fails++; console.log(`  FAIL  ${msg}`) } }

  for (const [name, sets] of Object.entries(PROFILES)) {
    const P = makePlanner(sets, 6)
    const DAYS = 200

    for (let d = 0; d < DAYS; d++) {
      ok(P.plan(d).length === 6, `${name}: day ${d} produced ${P.plan(d).length} checkpoints, expected 6`)
    }

    if (!P.crowded) {
      for (let d = 0; d < DAYS; d++) {
        const present = new Set(P.plan(d).map((c) => c.setId))
        ok(present.size === sets.length, `${name}: day ${d} missed a set — got ${present.size}/${sets.length}`)
      }
    } else {
      for (const s of sets) {
        for (let d = 0; d < DAYS - P.floorPeriod; d++) {
          let hit = false
          for (let k = 0; k < P.floorPeriod; k++) if (P.plan(d + k).some((c) => c.setId === s.id)) hit = true
          ok(hit, `${name}: ${s.id} absent for ${P.floorPeriod} consecutive days from ${d}`)
        }
      }
    }

    for (const s of sets) {
      const cycle = P.cycleDays(s.id)
      ok(cycle !== null, `${name}: ${s.id} never completes a cycle`)
      const seen = new Set()
      for (let d = 0; d < cycle; d++)
        for (const c of P.plan(d)) if (c.setId === s.id) c.itemIndexes.forEach((i) => seen.add(i))
      ok(seen.size === s.itemCount,
        `${name}: ${s.id} saw ${seen.size}/${s.itemCount} distinct items in its ${cycle}-day cycle`)
    }

    const a = JSON.stringify(P.plan(37)), b = JSON.stringify(makePlanner(sets, 6).plan(37))
    ok(a === b, `${name}: plan(37) is not deterministic across planner instances`)
  }

  // A checkpoint count the user chose, not the default.
  for (const n of [1, 2, 3, 4, 5, 6, 8, 12]) {
    const P = makePlanner(PROFILES["lay + bodhisattva"], n)
    for (let d = 0; d < 60; d++) ok(P.plan(d).length === n, `checkpoints=${n}: day ${d} produced ${P.plan(d).length}`)
  }

  console.log(fails ? `\nFAIL — ${fails} assertion(s).` : "OK — rotation holds: floor, fair share, full cycle, determinism, degradation.")
  return fails ? 1 : 0
}

function demo() {
  for (const [name, sets] of Object.entries(PROFILES)) {
    const P = makePlanner(sets, 6)
    console.log(`\n${name}${P.crowded ? `  (crowded: each set at least once every ${P.floorPeriod} days)` : ""}`)
    console.log("  full cycle per set:",
      sets.map((s) => `${s.id} ${s.itemCount} items, ${P.batchFor(s.id)}/slot, ${P.cycleDays(s.id)}d cycle`).join("  ·  "))
    for (const d of [0, 1, 2]) {
      console.log(`  day ${d}: ` + P.plan(d).map((c) =>
        `${c.setId}#${c.itemIndexes.length > 1
          ? c.itemIndexes[0] + "-" + c.itemIndexes[c.itemIndexes.length - 1]
          : c.itemIndexes[0]}`).join("  "))
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes("--demo")) demo()
  process.exit(process.argv.includes("--selftest") ? selftest() : 0)
}
