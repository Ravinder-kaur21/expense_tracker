// Pure functions for aggregations used by Dashboard and tests

export function sumByType(transactions){
  return transactions.reduce((acc, t)=>{
    const amt = Number(t.amount) || 0
    if(t.type === 'income') acc.income += amt
    else acc.expense += amt
    return acc
  }, { income: 0, expense: 0 })
}

export function groupByMonth(transactions, months=6){
  const map = {}
  const now = new Date()
  for(let i=months-1;i>=0;i--){
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1)
    const key = d.toLocaleString(undefined, { month: 'short', year: 'numeric' })
    map[key] = { income:0, expense:0 }
  }
  transactions.forEach(t=>{
    const d = new Date(t.date)
    const key = d.toLocaleString(undefined, { month: 'short', year: 'numeric' })
    if(!map[key]) map[key] = { income:0, expense:0 }
    const amt = Number(t.amount) || 0
    if(t.type === 'income') map[key].income += amt
    else map[key].expense += amt
  })
  const labels = Object.keys(map)
  return { labels, incomes: labels.map(l=>map[l].income), expenses: labels.map(l=>map[l].expense) }
}

export function categoryBreakdown(transactions){
  const map = {}
  transactions.forEach(t=>{
    const k = t.category || 'Uncategorized'
    map[k] = (map[k] || 0) + (Number(t.amount) || 0)
  })
  return { labels: Object.keys(map), data: Object.keys(map).map(k=>map[k]) }
}
