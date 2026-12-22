export const defaults = [15, 10, 2]
export function annual(csv) {
  const events = csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((row) => Math.floor(Number(row.split(',')[1])))
  if (
    events.length !== 191 ||
    events.some((x) => !Number.isFinite(x) || x < 1851 || x > 1962)
  )
    throw Error('Unexpected source series')
  return Array.from(
    { length: 110 },
    (_, i) => events.filter((x) => x === 1852 + i).length,
  )
}
const sum = (a) => a.reduce((s, x) => s + x, 0)
function logFact(n) {
  let s = 0
  for (let j = 2; j <= n; j++) s += Math.log(j)
  return s
}
function logSum(a) {
  const m = Math.max(...a)
  return m + Math.log(sum(a.map((x) => Math.exp(x - m))))
}
// Poisson likelihood integrated against Gamma(shape,rate), up to
// the factorial term shared by every partition of the same observations.
export function evidence(count, time, shape, rate) {
  return (
    logFact(shape + count - 1) -
    logFact(shape - 1) +
    shape * Math.log(rate) -
    (shape + count) * Math.log(rate + time)
  )
}
export function study(series, [hold, min, prior] = defaults) {
  const n = series.length - hold
  if (
    ![hold, min, prior].every(Number.isInteger) ||
    hold < 1 ||
    min < 1 ||
    prior < 1 ||
    n < 2 * min ||
    series.some((x) => !Number.isInteger(x) || x < 0)
  )
    throw Error('Invalid count series or split')
  const prefix = [0]
  for (const x of series) prefix.push(prefix.at(-1) + x)
  const total = prefix[n],
    future = prefix.at(-1) - total
  const shape = 2 * prior
  const E = (k, t) => evidence(k, t, shape, prior)
  const mean = (k, t) => (k + shape) / (t + prior)
  const rows = []
  for (let j = min; j <= n - min; j++) {
    const left = prefix[j],
      right = total - left
    rows.push({
      year: 1852 + j,
      pre: mean(left, j),
      post: mean(right, n - j),
      log: E(left, j) + E(right, n - j),
      predict: E(right + future, n - j + hold) - E(right, n - j),
    })
  }
  const norm = logSum(rows.map((r) => r.log))
  for (const r of rows) r.mass = Math.exp(r.log - norm)
  const mode = rows.reduce((a, b) => (a.mass >= b.mass ? a : b))
  function quantile(p) {
    let acc = 0
    return rows.find((r) => (acc += r.mass) >= p).year
  }
  const gain =
    logSum(rows.map((r) => r.log - norm + r.predict)) -
    (E(total + future, n + hold) - E(total, n))
  return {
    rows,
    mode,
    n,
    lo: quantile(0.05),
    hi: quantile(0.95),
    gain,
    flat: mean(total, n),
    forecast: sum(rows.map((r) => r.post * r.mass)),
    observed: future / hold,
    logBF: norm - Math.log(rows.length) - E(total, n),
  }
}
export function report(series, args = defaults) {
  const r = study(series, args)
  return [
    [
      'holdout_years',
      'min_segment',
      'prior_years',
      'first_new_year',
      'posterior_mass',
      'pre_mean',
      'post_mean',
      'test_log_gain',
    ],
    ...r.rows.map((x) => [...args, x.year, x.mass, x.pre, x.post, r.gain]),
  ]
}
