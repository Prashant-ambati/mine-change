import { view, settings, headers } from './research.mjs'
const control = document.querySelector('#scenario')
const [caption, min, max, step, initial] = settings
Object.assign(control, { min, max, step, value: initial })
const saved = new URLSearchParams(location.search).get('scenario')
if (
  saved !== null &&
  Number.isInteger(+saved) &&
  +saved >= min &&
  +saved <= max
)
  control.value = saved
document.querySelector('#caption').textContent = caption
control.onchange = () => {
  const url = new URL(location.href)
  url.searchParams.set('scenario', control.value)
  history.replaceState(null, '', url)
}
export function analyze(context) {
  function draw() {
    const result = view(context, +control.value)
    const { title, summary, chart, legend, columns, table, rows } = result
    document.querySelector('#choice').value = control.value
    document.querySelector('#result').textContent = title
    document.querySelector('#explanation').textContent = summary
    const peak = Math.max(1e-12, ...chart.flatMap((r) => r.slice(1)))
    document.querySelector('#compare').innerHTML = chart
      .map(
        ([name, ...values]) =>
          '<div class="series"><b>' +
          name +
          '</b>' +
          values
            .map(
              (v, j) =>
                '<div class="line"><span>' +
                legend[j] +
                '</span><div><i style="width:' +
                (100 * v) / peak +
                '%"></i></div><samp>' +
                v.toFixed(3) +
                '</samp></div>',
            )
            .join('') +
          '</div>',
      )
      .join('')
    document.querySelector('#evidence').innerHTML =
      '<thead><tr>' +
      columns.map((c) => '<th scope="col">' + c + '</th>').join('') +
      '</tr></thead><tbody>' +
      table
        .map(
          (line) =>
            '<tr>' + line.map((x) => '<td>' + x + '</td>').join('') + '</tr>',
        )
        .join('') +
      '</tbody>'
    const button = document.querySelector('#extract')
    button.disabled = !rows.length
    button.onclick = () => {
      const anchor = document.createElement('a')
      const file = [headers, ...rows].map((r) => r.join(',')).join('\n') + '\n'
      anchor.href = URL.createObjectURL(new Blob([file], { type: 'text/csv' }))
      anchor.download = 'analysis-' + control.value + '.csv'
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(anchor.href), 2000)
    }
  }
  control.oninput = draw
  draw()
}
