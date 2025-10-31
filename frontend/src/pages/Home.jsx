import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'
import { Pie } from 'react-chartjs-2'
import { Chart, ArcElement, Tooltip, Legend } from 'chart.js'
import { formatCurrency, formatDate } from '../utils/format'

Chart.register(ArcElement, Tooltip, Legend)

export default function Home(){
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const res = await API.get('/transactions')
        if (!mounted) return
        setTransactions(res.data || [])
      } catch (err) {
        // fail silently — user may not be authenticated
        setTransactions([])
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  const totalIncome = transactions.filter(t=>t.type==='income').reduce((s,t)=>s + (t.amount||0), 0)
  const totalExpense = transactions.filter(t=>t.type==='expense').reduce((s,t)=>s + (t.amount||0), 0)
  const balance = totalIncome - totalExpense

  // category breakdown for chart
  const categoryData = useMemo(()=>{
    const map = {}
    transactions.forEach(t=>{
      map[t.category] = (map[t.category] || 0) + (t.amount||0)
    })
    const labels = Object.keys(map)
    const data = labels.map(l=>map[l])
    return { labels, data }
  }, [transactions])

  const [query, setQuery] = useState('')
  const filtered = useMemo(()=>{
    if(!query) return transactions
    const q = query.toLowerCase()
    return transactions.filter(t=> (t.category||'').toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q))
  }, [transactions, query])

  const exportCSV = () =>{
    const rows = [['date','type','category','amount','description']]
    transactions.forEach(t=> rows.push([t.date||'', t.type, t.category, t.amount, (t.description||'').replace(/\r?\n/g,' ')]))
    const csv = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'transactions.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-5xl mx-auto mt-10 px-4">
      <div className="grid gap-8 md:grid-cols-2 items-center">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">Welcome to Smart Expense Tracker 💰</h1>
          <p className="text-gray-600 mb-6">Track and manage your expenses easily. See where your money goes, categorize transactions, and make smarter financial decisions.</p>

          <div className="flex flex-wrap gap-3">
            <button onClick={()=>navigate('/login')} className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Login</button>
            <button onClick={()=>navigate('/register')} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">Register</button>
            <button onClick={()=>navigate('/dashboard')} className="px-6 py-2 border rounded hover:bg-gray-100">Go to Dashboard</button>
          </div>
        </div>

        <div className="bg-white p-4 rounded shadow">
          <h3 className="text-lg font-semibold mb-3">Quick Summary</h3>
          {loading ? (
            <div className="text-sm text-gray-500">Loading...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-green-50 rounded text-center">
                  <div className="text-sm text-gray-500">Income</div>
                  <div className="text-xl font-bold text-green-700">{formatCurrency(totalIncome)}</div>
                </div>
                <div className="p-3 bg-red-50 rounded text-center">
                  <div className="text-sm text-gray-500">Expense</div>
                  <div className="text-xl font-bold text-red-700">{formatCurrency(totalExpense)}</div>
                </div>
                <div className="p-3 bg-blue-50 rounded text-center">
                  <div className="text-sm text-gray-500">Balance</div>
                  <div className="text-xl font-bold text-blue-700">{formatCurrency(balance)}</div>
                </div>
              </div>

              <div>
                {categoryData.labels.length ? (
                  <Pie data={{ labels: categoryData.labels, datasets:[{ data: categoryData.data, backgroundColor: ['#34D399','#F87171','#60A5FA','#FBBF24','#A78BFA'] }] }} />
                ) : (
                  <div className="text-sm text-gray-500">No category data yet</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <h2 className="text-xl font-semibold">Recent Transactions</h2>
          <div className="flex items-center gap-2">
            <input
              aria-label="Search transactions"
              className="px-3 py-2 border rounded w-48"
              placeholder="Search category or description"
              value={query}
              onChange={e=>setQuery(e.target.value)}
            />
            <button onClick={exportCSV} className="px-3 py-2 bg-gray-100 rounded hover:bg-gray-200 text-sm">Export CSV</button>
            <button onClick={()=>navigate('/transactions')} className="text-sm text-blue-600">View all</button>
          </div>
        </div>

        <div className="bg-white rounded shadow overflow-hidden">
          <ul>
            {loading ? (
              <li className="p-4 text-gray-500">Loading recent transactions...</li>
            ) : filtered && filtered.length > 0 ? (
              filtered.slice(0,5).map(tx => (
                <li key={tx._id} className="flex flex-col sm:flex-row sm:justify-between p-4 border-b last:border-b-0">
                  <div>
                    <div className="font-medium">{tx.category} • {tx.type}</div>
                    <div className="text-sm text-gray-500">{tx.description || ''}</div>
                    <div className="text-xs text-gray-400 mt-1">{formatDate(tx.date)}</div>
                  </div>
                  <div className="mt-2 sm:mt-0 flex items-center gap-3">
                    <div className={`font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount)}</div>
                    <button onClick={()=>navigate(`/transactions`)} className="text-sm text-gray-500">Edit</button>
                  </div>
                </li>
              ))
            ) : (
              <li className="p-6 text-center text-gray-500">
                No transactions found. {" "}
                <button onClick={()=>navigate('/transactions')} className="text-blue-600">Add your first transaction</button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
