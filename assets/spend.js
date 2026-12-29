function reviewSpend(csv, date, budget, dailyLimit) {
  if (!date || ![budget, dailyLimit].every(n => n > 0 && Number.isFinite(n))) {
    throw Error('Choose a review date and two positive limits.')
  }
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  if (header.trim() !== 'date,project,cost_usd' || !lines.length) {
    throw Error('Use date,project,cost_usd and at least one row.')
  }
  const totals = new Map()
  let today = 0
  let month = 0
  for (const [i, line] of lines.entries()) {
    const [day, project, raw, extra] = line.split(',').map(field => field.trim())
    const cost = Number(raw)
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0,10) !== day || day > date || day.slice(0,7) !== date.slice(0,7) ||
        !project || extra !== undefined || !raw || !/^\d*\.?\d+$/.test(raw) || !Number.isFinite(cost)) {
      throw Error('Check row '+(i+2)+'. Use dates in the selected month through the review date, a project and a non-negative USD cost.')
    }
    totals.set(project, (totals.get(project) || 0) + cost)
    month += cost
    if (day === date) today += cost
  }
  const elapsed = Number(date.slice(-2))
  const days = new Date(Date.UTC(Number(date.slice(0,4)), Number(date.slice(5,7)), 0)).getUTCDate()
  const projected = month / elapsed * days
  if (!Number.isFinite(projected)) throw Error('Amount too large.')
  const used = Math.max(today / dailyLimit, month / budget)
  const pace = days === elapsed ? null : Math.floor(Math.max(0,budget-month)*100/(days-elapsed))/100
  return {date, budget, dailyLimit, today, month, projected, pace,
    status: used >= 1 ? 'Critical' : used >= 0.8 ? 'Warning' : 'Within budget',
    projects: [...totals].sort((a,b) => b[1]-a[1])}
}

if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id)
  const usd = value => '$' + value.toFixed(2)
  const sample = get('usage').value
  let report
  function update() {
    get('split').textContent = ''
    get('report').disabled = true
    get('budget-action').hidden = true
    const output = get('out')
    output.replaceChildren()
    try {
      report = reviewSpend(get('usage').value, get('review').value, get('cap').valueAsNumber, get('threshold').valueAsNumber)
      const grid = document.createElement('div')
      grid.className = 'row'
      for (const [label, value] of [['Spent today', usd(report.today)], ['Month to date', usd(report.month)],
        ['Projected total', usd(report.projected)], ['Per day from tomorrow', report.pace === null ? 'Month end' : usd(report.pace)]]) {
        const card = document.createElement('div')
        const number = document.createElement('b')
        number.textContent = value
        card.append(label,number)
        grid.append(card)
      }
      output.append(grid,report.status + ' · ' + usd(Math.abs(report.budget-report.month)) + (report.month>report.budget?' over budget':' remaining'))
      get('split').textContent = report.projects.map(([name, cost]) => name+'   '+usd(cost)).join('\n')
      if (report.projected > report.budget && report.pace !== null) {
        const gap = usd(report.projected - report.budget)
        get('budget-gap').textContent = 'At this pace you’ll finish ' + gap +
          ' over budget. Budget Guard estimates how much each project would need to cut and exports a plan you can share.'
        get('budget-action').hidden = false
      }
      get('report').disabled = false
    } catch(error) {
      output.textContent = error.message
    }
  }
  get('example').onclick = () => {
    get('usage').value = sample
    get('review').value = '2024-02-15'
    get('cap').value = 100
    get('threshold').value = 5
    update()
  }
  get('fresh').onclick = () => {
    const date = new Date().toISOString().slice(0,10)
    get('review').value = date
    get('usage').value = 'date,project,cost_usd\n'+date+',My project,0'
    update()
    get('usage').focus()
  }
  get('report').onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
    link.download = 'api-budget-'+report.date+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
  }
  for (const key of ['usage','review','cap','threshold']) get(key).oninput = update
  update()
}
// The walkthrough stays fixed so users can compare it with their own report.
if (typeof document !== 'undefined') {
  const reduction = document.getElementById('reduce-search')
  function previewCut() {
    const savings = 56.35 / 15 * 14 * Number(reduction.value) / 100
    const forecast = 68.35 / 15 * 29 - savings
    document.getElementById('reduction').textContent = reduction.value + '%'
    document.getElementById('projection').textContent =
      '$132.14 → $' + forecast.toFixed(2) + ' · $' + Math.abs(100 - forecast).toFixed(2) +
      (forecast > 100 ? ' over budget' : ' left')
  }
  reduction.oninput = previewCut
  previewCut()
}
