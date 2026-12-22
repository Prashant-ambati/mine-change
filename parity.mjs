import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as model from './model.mjs'
import { reference } from './research.mjs'
const expected = reference(model.annual?.(readFileSync('coal.csv', 'utf8')))
const actual = execFileSync('./verify', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .map((s) => s.split(',').map(Number))
assert.equal(actual.length, expected.length)
let count = 0,
  maximum = 0
expected.forEach((row, i) => {
  assert.equal(row.length, actual[i].length)
  row.forEach((x, j) => {
    const diff = Math.abs(x - actual[i][j])
    assert.ok(
      diff <= 1e-9,
      'row ' + i + ' column ' + j + ' expected ' + x + ' got ' + actual[i][j],
    )
    maximum = Math.max(diff, maximum)
    count++
  })
})
console.log(
  'Matched',
  count,
  'numbers across',
  expected.length,
  'rows. Maximum absolute error',
  maximum,
)
