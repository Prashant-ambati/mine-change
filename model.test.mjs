import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { annual, study, evidence } from './model.mjs'
const csv = readFileSync(new URL('./coal.csv', import.meta.url), 'utf8'),
  data = annual(csv)
test('Source checksum and complete calendar years', () => {
  assert.equal(
    createHash('sha256').update(csv).digest('hex'),
    '8c8c9f98dca57efc85c8a2e6d73a19f414fcc5e6ece32b1135e95dd176e422f8',
  )
  assert.equal(data.length, 110)
  assert.equal(
    data.reduce((a, b) => a + b),
    186,
  )
  assert.ok(data.includes(0))
})
test('Mutating the holdout cannot move training weights or predictions', () => {
  const r = study(data),
    q = study(data.map((x, i) => (i >= 95 ? 30 : x)))
  assert.deepEqual(
    r.rows.map((x) => x.mass),
    q.rows.map((x) => x.mass),
  )
  assert.equal(r.forecast, q.forecast)
  assert.notEqual(r.gain, q.gain)
})
test('Gamma integral checks against exponential prior', () => {
  assert.ok(Math.abs(Math.exp(evidence(1, 2, 1, 1)) - 1 / 9) < 1e-12)
})
test('Default posterior normalizes with correct interval and score', () => {
  const r = study(data)
  assert.ok(Math.abs(r.rows.reduce((a, x) => a + x.mass, 0) - 1) < 1e-10)
  assert.deepEqual([r.mode.year, r.lo, r.hi], [1892, 1887, 1894])
  assert.equal(r.gain.toFixed(3), '7.598')
})
test('Recovers known boundary in stress test', () => {
  assert.equal(study(data.map((_, i) => (i < 40 ? 10 : 0))).mode.year, 1892)
  assert.throws(() => study(data, [70, 30, 1]))
})
