import React, { useEffect, useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import API from '../api'
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js'
import { Bar, Pie } from 'react-chartjs-2'
import { formatCurrency } from '../utils/format'
import { groupByMonth, categoryBreakdown, sumByType } from '../utils/aggregations'

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement)

export default function Dashboard() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const barRef = useRef(null)

  useEffect(() => {
    let mounted = true
    API.get('/transactions')
      .then(res => {
        if (!mounted) return
        setTransactions(res.data || [])
      })
      .catch(() => {
        if (!mounted) return
        setTransactions([])
      })
      .finally(() => mounted && setLoading(false))
    return () => {
      mounted = false
    }
  }, [])

  const { income: totalIncome, expense: totalExpense } = useMemo(() => sumByType(transactions), [transactions])
  const balance = totalIncome - totalExpense

  const filteredTransactions = useMemo(() => {
    if (!startDate && !endDate) return transactions
    const start = startDate ? new Date(startDate) : new Date('1970-01-01')
    const end = endDate ? new Date(endDate) : new Date()
    return transactions.filter(t => {
      const d = new Date(t.date)
      return d >= start && d <= end
    })
  }, [transactions, startDate, endDate])

  const monthly = useMemo(() => groupByMonth(filteredTransactions, 6), [filteredTransactions])
  const category = useMemo(() => categoryBreakdown(filteredTransactions), [filteredTransactions])
  const [txLimit, setTxLimit] = useState(8)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilterSel, setCategoryFilterSel] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [sortDir, setSortDir] = useState('desc')

  const categoryColors = {
    Food: 'bg-yellow-100 text-yellow-800',
    Rent: 'bg-blue-100 text-blue-800',
    Salary: 'bg-green-100 text-green-800',
    Utilities: 'bg-purple-100 text-purple-800',
    Misc: 'bg-gray-100 text-gray-800'
  }

  const formatDateShort = (d) => {
    try {
      const dt = new Date(d)
      return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(dt)
    } catch (e) { return d }
  }

  const categoryIcons = {
    Food: (
      <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 21h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    ),
    Rent: (
      <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 11l9-7 9 7v7a1 1 0 0 1-1 1h-4v-6H8v6H4a1 1 0 0 1-1-1v-7z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    ),
    Salary: (
      <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 8v8m-4-4h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    ),
    Utilities: (
      <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 21h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    ),
    Misc: (
      <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-semibold mb-4">Dashboard</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Total Income</div>
          {loading ? <div className="h-6 bg-gray-200 animate-pulse rounded w-28"/> : <div className="text-xl font-semibold text-green-700">{formatCurrency(totalIncome)}</div>}
        </div>

        <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Total Expense</div>
          {loading ? <div className="h-6 bg-gray-200 animate-pulse rounded w-28"/> : <div className="text-xl font-semibold text-red-700">{formatCurrency(totalExpense)}</div>}
        </div>

        <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Balance</div>
          {loading ? <div className="h-6 bg-gray-200 animate-pulse rounded w-28"/> : <div className="text-xl font-semibold text-blue-700">{formatCurrency(balance)}</div>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 gap-y-4 mb-4 bg-white p-3 rounded-lg border border-gray-100">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">From</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-2 py-1 border rounded text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">To</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-2 py-1 border rounded text-sm" />
        </div>
        <button onClick={() => { setStartDate(''); setEndDate('') }} className="px-3 py-1 bg-gray-100 rounded text-sm">Reset</button>
        <div className="ml-2 inline-flex gap-2">
          <button onClick={() => { const d = new Date(); d.setDate(d.getDate() - 7); setStartDate(d.toISOString().slice(0,10)); setEndDate('') }} className="px-2 py-1 bg-white border rounded text-sm hover:bg-gray-50">7d</button>
          <button onClick={() => { const d = new Date(); d.setDate(d.getDate() - 30); setStartDate(d.toISOString().slice(0,10)); setEndDate('') }} className="px-2 py-1 bg-white border rounded text-sm hover:bg-gray-50">30d</button>
          <button onClick={() => { const d = new Date(); d.setDate(d.getDate() - 90); setStartDate(d.toISOString().slice(0,10)); setEndDate('') }} className="px-2 py-1 bg-white border rounded text-sm hover:bg-gray-50">90d</button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button disabled={!filteredTransactions.length} onClick={() => {
            const rows = [['date', 'type', 'category', 'amount', 'description']]
            filteredTransactions.forEach(t => rows.push([t.date || '', t.type, t.category, t.amount, (t.description || '').replace(/\r?\n/g, ' ')]))
            const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
            const blob = new Blob([csv], { type: 'text/csv' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'dashboard-transactions.csv'
            a.click()
            URL.revokeObjectURL(url)
          }} className={`px-3 py-1 rounded text-sm ${filteredTransactions.length ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-200 text-gray-500'}`}>Export CSV</button>

          <button onClick={() => {
            navigator.clipboard && navigator.clipboard.writeText(`Income: ${formatCurrency(totalIncome)}, Expense: ${formatCurrency(totalExpense)}, Balance: ${formatCurrency(balance)}`)
          }} className="px-3 py-1 border rounded text-sm hover:bg-gray-50">Copy Summary</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="mb-3 font-semibold">Monthly (last 6 months)</h3>
            <div className="text-sm text-gray-500">{monthly.labels.length} months</div>
          </div>
          <div className="w-full h-56">
          {loading ? (
            <div className="h-full bg-gray-100 rounded animate-pulse" />
          ) : (
            <>
              <Bar
                ref={barRef}
                data={{
                  labels: monthly.labels,
                  datasets: [
                    { label: 'Income', data: monthly.incomes, backgroundColor: '#10B981' },
                    { label: 'Expense', data: monthly.expenses, backgroundColor: '#EF4444' }
                  ]
                }}
                options={{ plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }}
              />
              <div className="mt-2 flex gap-2">
                <button disabled={!filteredTransactions.length} onClick={() => {
                  if(!barRef.current) return
                  const img = barRef.current.toBase64Image ? barRef.current.toBase64Image() : (barRef.current.chartInstance && barRef.current.chartInstance.toBase64Image && barRef.current.chartInstance.toBase64Image())
                  if(!img) return
                  const a = document.createElement('a')
                  a.href = img
                  a.download = 'monthly-chart.png'
                  a.click()
                }} className={`px-3 py-1 ${filteredTransactions.length ? 'bg-white border hover:bg-gray-50' : 'bg-gray-200 text-gray-500'} rounded text-sm`}>Download PNG</button>
              </div>
            </>
          )}
          </div>
        </div>

        <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-100">
          <h3 className="mb-3 font-semibold">By Category</h3>
          {category.labels.length ? (
            <Pie
              data={{ labels: category.labels, datasets: [{ data: category.data, backgroundColor: ['#34D399', '#F87171', '#60A5FA', '#FBBF24', '#A78BFA', '#60A5FA', '#7C3AED'] }] }}
              options={{ plugins: { legend: { position: 'right' }, tooltip: { callbacks: { label: (context) => {
                const total = context.dataset.data.reduce((s, v) => s + v, 0)
                const value = context.parsed || 0
                const pct = total ? ((value / total) * 100).toFixed(1) : '0.0'
                return `${context.label}: ${value} (${pct}%)`
              } } } } }}
            />
          ) : (
            <div className="text-sm text-gray-500">No category data</div>
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-white rounded-lg shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Recent Transactions</h3>
          <div className="text-sm text-gray-500">{filteredTransactions.length} total</div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
          <div className="flex items-center gap-2 flex-1">
            <input placeholder="Search description or category" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="flex-1 px-3 py-2 border rounded-md text-sm" />
            <select value={categoryFilterSel} onChange={e => setCategoryFilterSel(e.target.value)} className="px-3 py-2 border rounded-md text-sm">
              <option value="">All categories</option>
              {Array.from(new Set(transactions.map(t => t.category).filter(Boolean))).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-sm text-gray-500">Sort:</div>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-2 py-1 border rounded-md text-sm">
              <option value="date">Date</option>
              <option value="amount">Amount</option>
              <option value="category">Category</option>
              <option value="description">Description</option>
            </select>
            <button onClick={() => setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')} className="px-2 py-1 border rounded-md bg-white text-sm">
              {sortDir === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>

        {loading ? (
          <div>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse p-3 border-b last:border-b-0">
                <div className="h-4 bg-gray-200 rounded w-48 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-32" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {filteredTransactions.filter(t => (
              (!categoryFilterSel || t.category === categoryFilterSel) &&
              (!searchQuery || `${t.description || ''} ${t.category || ''}`.toLowerCase().includes(searchQuery.toLowerCase()))
            )).length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-500">No transactions found.</div>
                <div className="mt-3">
                  <Link to="/transactions" className="px-4 py-2 bg-indigo-600 text-white rounded-md">Add your first transaction</Link>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm table-auto">
                  <thead>
                    <tr className="text-left text-gray-600 border-b">
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Description</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                      <th className="px-3 py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions
                      .filter(t => (!categoryFilterSel || t.category === categoryFilterSel) && (!searchQuery || `${t.description || ''} ${t.category || ''}`.toLowerCase().includes(searchQuery.toLowerCase())))
                      .sort((a, b) => {
                        let rv = 0
                        if (sortBy === 'date') rv = new Date(a.date) - new Date(b.date)
                        else if (sortBy === 'amount') rv = Number(a.amount) - Number(b.amount)
                        else if (sortBy === 'category') rv = (a.category || '').localeCompare(b.category || '')
                        else rv = (a.description || '').localeCompare(b.description || '')
                        return sortDir === 'asc' ? rv : -rv
                      })
                      .slice(0, txLimit)
                      .map(tx => (
                        <tr key={tx._id} className="border-b hover:bg-gray-50">
                          <td className="px-3 py-3 align-top w-32">{formatDateShort(tx.date)}</td>
                          <td className="px-3 py-3 align-top">
                            <div className="font-medium">{tx.description || <em className="text-gray-500">(no description)</em>}</div>
                            <div className="text-xs text-gray-400">{tx.notes || ''}</div>
                          </td>
                          <td className="px-3 py-3 align-top w-40">
                            <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${categoryColors[tx.category] || 'bg-gray-100 text-gray-800'}`}>
                              {categoryIcons[tx.category]}
                              <span>{tx.category || '—'}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3 align-top w-24"><span className="capitalize text-sm">{tx.type}</span></td>
                          <td className={`px-3 py-3 align-top text-right w-32 font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount)}</td>
                          <td className="px-3 py-3 align-top w-36">
                            <div className="flex items-center gap-2">
                              <button onClick={() => alert('Edit not implemented yet')} className="px-2 py-1 border rounded text-xs bg-white">Edit</button>
                              <button onClick={() => {
                                if (!confirm('Delete this transaction?')) return
                                API.delete(`/transactions/${tx._id}`).then(() => {
                                  setTransactions(prev => prev.filter(p => p._id !== tx._id))
                                }).catch(() => alert('Failed to delete'))
                              }} className="px-2 py-1 border rounded text-xs bg-white text-red-600">Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm text-gray-500">Showing {Math.min(txLimit, filteredTransactions.length)} of {filteredTransactions.length}</div>
              <div className="flex gap-2">
                {txLimit < filteredTransactions.length && (
                  <button onClick={() => setTxLimit(prev => prev + 12)} className="px-3 py-1 bg-white border rounded text-sm hover:bg-gray-50">Load more</button>
                )}
                <Link to="/transactions" className="px-3 py-1 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700">View all</Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
