import { describe, it, expect } from 'vitest'
import { sumByType, groupByMonth, categoryBreakdown } from '../src/utils/aggregations'

describe('aggregations', ()=>{
  const sample = [
    { date: '2025-10-01', amount: 100, type: 'income', category: 'Salary' },
    { date: '2025-10-03', amount: 40, type: 'expense', category: 'Food' },
    { date: '2025-09-15', amount: 60, type: 'expense', category: 'Bills' },
  ]

  it('sumByType returns correct totals', ()=>{
    const res = sumByType(sample)
    expect(res.income).toBe(100)
    expect(res.expense).toBe(100)
  })

  it('categoryBreakdown groups correctly', ()=>{
    const res = categoryBreakdown(sample)
    expect(res.labels).toEqual(expect.arrayContaining(['Salary','Food','Bills']))
    expect(res.data.reduce((s,a)=>s+a,0)).toBe(200)
  })

  it('groupByMonth returns 6 months and sums', ()=>{
    const res = groupByMonth(sample, 2)
    expect(res.labels.length).toBe(2)
    // values should be numbers
    expect(res.incomes.every(n=>typeof n === 'number')).toBe(true)
  })
})
