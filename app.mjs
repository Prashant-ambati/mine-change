import { analyze } from './display.mjs'
const $ = (s) => document.querySelector(s)
const controls = $('#controls'),
  plot = $('#plot'),
  info = $('#insight'),
  panel = $('#analysis')
let rows = []
function sliders(names, initial, bounds, update) {
  const query = new URLSearchParams(location.search)
  names.forEach((name, i) => {
    const [min, max, step] = bounds[i],
      x = query.get('v' + i)
    const value =
      x !== null && Number.isFinite(+x) && +x >= min && +x <= max
        ? +x
        : initial[i]
    controls.insertAdjacentHTML(
      'beforeend',
      '<label>' +
        name +
        '<output></output><input type="range" value="' +
        value +
        '" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        step +
        '"></label>',
    )
  })
  const inputs = [...controls.querySelectorAll('input')]
  function change() {
    const args = inputs.map((el) => {
      el.previousElementSibling.value = el.value
      return +el.value
    })
    update(args)
  }
  inputs.forEach((el, i) => {
    el.oninput = change
    el.onchange = () => {
      const u = new URL(location.href)
      inputs.forEach((v, k) => u.searchParams.set('v' + k, v.value))
      history.replaceState(null, '', u)
    }
  })
  change()
}
function metrics(values) {
  $('#metrics').innerHTML = values
    .map(
      ([k, v]) =>
        '<div><small>' + k + '</small><strong>' + v + '</strong></div>',
    )
    .join('')
}
function bar(name, v, max, text) {
  return (
    '<div class="row"><span>' +
    name +
    '</span><b>' +
    text +
    '</b></div><div class="scale"><i style="width:' +
    (100 * v) / (max || 1) +
    '%"></i></div>'
  )
}
function svg(content, label) {
  return (
    '<svg role="img" aria-label="' +
    label +
    '" viewBox="0 0 640 260" fill="#eefafa" font-size="15">' +
    content +
    '</svg>'
  )
}
$('#reset').onclick = () => location.assign(location.pathname)
$('#csv').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([rows.map((r) => r.join(',')).join('\n') + '\n'], {
      type: 'text/csv',
    }),
  )
  a.download = document.title.split(' ·')[0] + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
import { defaults, annual, study, report } from './model.mjs'
const data = annual(await (await fetch('coal.csv')).text())
$('#kicker').textContent = '1852–1961 / 186 EVENTS IN 110 COMPLETE YEARS'
sliders(
  ['Holdout years', 'Minimum segment · yr', 'Prior weight · yr'],
  defaults,
  [
    [5, 35, 1],
    [5, 30, 1],
    [1, 15, 1],
  ],
  (args) => {
    analyze([data, args])
    const r = study(data, args)
    rows = report(data, args)
    $('#sweep').textContent =
      'Prior sensitivity · most likely split and held-out log gain by prior weight. ' +
      [1, 5, 10, 15]
        .map((v) => {
          const b = study(data, [args[0], args[1], v])
          return v + ' yr → ' + b.mode.year + ' (' + b.gain.toFixed(2) + ')'
        })
        .join(' / ')
    metrics([
      ['Most likely split', r.mode.year],
      ['90% credible range', r.lo + '–' + r.hi],
      ['Test log gain', r.gain.toFixed(2)],
    ])
    const X = (i) => 36 + i * 5.3,
      Y = (v) => 214 - (180 * v) / Math.max(...data)
    plot.innerHTML =
      svg(
        [0, 2, 4, 6]
          .map(
            (v) =>
              '<text x="4" y="' +
              (Y(v) + 5) +
              '">' +
              v +
              '</text><path d="M32 ' +
              Y(v) +
              'H620" stroke="#40515e"/>',
          )
          .join('') +
          data
            .map(
              (v, i) =>
                '<rect x="' +
                X(i) +
                '" y="' +
                Y(v) +
                '" width="4" height="' +
                (214 - Y(v)) +
                '" fill="' +
                (i >= r.n ? '#ffb77e' : '#98c7f8') +
                '"><title>' +
                (1852 + i) +
                ' · ' +
                v +
                '</title></rect>',
            )
            .join('') +
          '<path d="M' +
          X(r.mode.year - 1852) +
          ' 15V219" stroke="white" stroke-dasharray="5"/><text x="35" y="245">1852</text><text x="' +
          (X(r.n) - 65) +
          '" y="245">Test ' +
          (1852 + r.n) +
          '</text><text x="580" y="245">1961</text>',
        'Annual explosion counts. Orange bars are held out.',
      ) +
      '<small>Annual counts · blue training / orange test · dashed line marks the most likely split</small>'
    info.innerHTML =
      '<p>At that split, estimated annual frequency changes from ' +
      r.mode.pre.toFixed(2) +
      ' to ' +
      r.mode.post.toFixed(2) +
      '.</p>'
    const max = Math.max(r.flat, r.forecast, r.observed)
    panel.innerHTML =
      '<h2>Did the split improve prediction?</h2><p>Annual events during ' +
      (1852 + r.n) +
      '–1961. The change model averages predictions over all ' +
      r.rows.length +
      ' candidate dates.</p>' +
      [
        ['Observed', r.observed],
        ['One change', r.forecast],
        ['Constant rate', r.flat],
      ]
        .map(([k, v]) => bar(k, v, max, v.toFixed(2)))
        .join('') +
      '<p>The ' +
      (r.gain > 0 ? 'one-change' : 'constant-rate') +
      ' model gives the held-out counts a higher joint predictive probability. The difference is ' +
      Math.abs(r.gain).toFixed(2) +
      ' natural log units.</p><h2>Most probable first years of the new regime</h2>' +
      r.rows
        .slice()
        .sort((a, b) => b.mass - a.mass)
        .slice(0, 5)
        .map((x) =>
          bar(x.year, x.mass, r.mode.mass, (100 * x.mass).toFixed(1) + '%'),
        )
        .join('')
  },
)
