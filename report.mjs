import { report } from './model.mjs'
import { annual } from './model.mjs'
import { readFileSync } from 'node:fs'
const rows = report(
  annual(readFileSync(new URL('./coal.csv', import.meta.url), 'utf8')),
)
console.log(rows.map((r) => r.join(',')).join('\n'))
