import test from 'node:test'
import assert from 'node:assert/strict'
import { compare } from './research.mjs'
import { annual, defaults } from './model.mjs'
import { readFileSync } from 'node:fs'
const x = annual(readFileSync('coal.csv', 'utf8'))
test('A future shock cannot alter a forecast at or before its arrival', () => {
  const a = compare(x),
    b = compare(x.map((n, i) => (i === 104 ? 40 : n)))
  assert.deepEqual(a.slice(0, 9), b.slice(0, 9))
  assert.deepEqual(a[9].slice(2, 5), b[9].slice(2, 5))
  assert.notEqual(a[9][5], b[9][5])
  assert.notEqual(a[10][2], b[10][2])
})
test('Predictive probabilities normalize for the first forecast', () => {
  const totals = [0, 0, 0]
  for (let n = 0; n <= 40; n++) {
    const sample = x.slice(0, 96)
    sample[95] = n
    compare(sample, [1, 10, 2])[0]
      .slice(5)
      .forEach((loss, j) => (totals[j] += Math.exp(-loss)))
  }
  totals.forEach((v) => assert.ok(Math.abs(v - 1) < 1e-10))
})
test('Training window identical to expanding history gives equal scores at first origin', () => {
  const a = compare(x, defaults, 95)[0]
  assert.equal(a[5], a[7])
  assert.equal(a[2], a[4])
})
test('All slider corners produce finite values', () => {
  for (const hold of [5, 35])
    for (const min of [5, 30])
      for (const w of [1, 15])
        for (const window of [3, 30]) {
          const rows = compare(x, [hold, min, w], window)
          assert.equal(rows.length, hold)
          assert.ok(rows.flat().every(Number.isFinite))
        }
})
