import { study, evidence, defaults } from './model.mjs'
export const headers = [
  'year',
  'actual',
  'constant_mean',
  'change_mean',
  'recent_mean',
  'constant_nll',
  'change_nll',
  'recent_nll',
]
export function compare(series, [hold, min, prior] = defaults, window = 10) {
  if (!Number.isInteger(window) || window < 1 || window > series.length - hold)
    throw Error('Invalid window')
  const rows = []
  for (let i = series.length - hold; i < series.length; i++) {
    const x = series[i],
      prefix = series.slice(0, i)
    // The placeholder supplies the required one-year test slot. All
    // forecasts and split probabilities come from the training prefix.
    const r = study([...prefix, 0], [1, min, prior])
    const count = (a) => a.reduce((s, v) => s + v, 0)
    const score = (a) => {
      let factorial = 0
      for (let k = 1; k <= x; k++) factorial += Math.log(k)
      const n = count(a)
      return (
        evidence(n, a.length, 2 * prior, prior) -
        evidence(n + x, a.length + 1, 2 * prior, prior) +
        factorial
      )
    }
    const recent = prefix.slice(-window)
    const mixture = r.rows.reduce(
      (s, b) => s + b.mass * Math.exp(-score(prefix.slice(b.year - 1852))),
      0,
    )
    rows.push([
      1852 + i,
      x,
      r.flat,
      r.forecast,
      (2 * prior + count(recent)) / (prior + window),
      score(prefix),
      -Math.log(mixture),
      score(recent),
    ])
  }
  return rows
}
export const settings = ['Recent history · years', 3, 30, 1, 10]
export function view([series, args], window) {
  const rows = compare(series, args, window),
    names = ['Constant', 'One change', 'Recent window']
  const scores = names.map(
    (_, i) => rows.reduce((s, r) => s + r[i + 5], 0) / rows.length,
  )
  const winner = scores.indexOf(Math.min(...scores))
  return {
    rows,
    title: names[winner] + ' has the lowest loss',
    summary:
      rows.length +
      ' annual forecasts · mean negative log probability in nats · lower is better',
    chart: names.map((name, i) => [name, scores[i]]),
    legend: ['Mean log loss'],
    columns: ['Year', 'Observed', 'Constant', 'Change', 'Recent', 'Best score'],
    table: rows.map(([year, x, a, b, c, ...score]) => [
      year,
      x,
      ...[a, b, c].map((v) => v.toFixed(2)),
      names[score.indexOf(Math.min(...score))],
    ]),
  }
}
export const reference = (data) =>
  Array.from({ length: 28 }, (_, i) =>
    compare(data, defaults, i + 3).map((row) => [i + 3, ...row]),
  ).flat()
