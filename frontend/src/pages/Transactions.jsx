import React, { useEffect, useMemo, useState } from 'react'
import API from '../api'
import { formatCurrency } from '../utils/format'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'

export default function Transactions() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  // Add form
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('expense')
  const [category, setCategory] = useState('Other')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState(null)

  // UI controls
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [sortDir, setSortDir] = useState('desc')

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ amount: '', type: 'expense', category: '', description: '' })

  // pagination & bulk
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [selectedIds, setSelectedIds] = useState([])
  const [selectAllPage, setSelectAllPage] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [toast, setToast] = useState({ open: false, type: 'success', message: '' })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmPayload, setConfirmPayload] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await API.get('/transactions')
      setItems(res.data || [])
    } catch (err) {
      console.error(err)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const categories = useMemo(() => Array.from(new Set(items.map(i => i.category).filter(Boolean))), [items])

  const add = async e => {
    e.preventDefault()
    setFormError(null)
    const parsed = parseFloat(String(amount).replace(/,/g, ''))
    if (!isFinite(parsed) || isNaN(parsed)) {
      setFormError('Enter a valid numeric amount')
      return
    }
    try {
      const res = await API.post('/transactions', { amount: parsed, type, category, description, date: new Date().toISOString() })
      const created = res.data
      // prepend created transaction for immediate feedback
      setItems(prev => [created, ...prev])
      setAmount('')
      setDescription('')
      setCategory('Other')
      // reset pagination to first page so user sees the new item
      setPage(1)
      setToast({ open: true, type: 'success', message: 'Transaction added successfully' })
    } catch (err) {
      console.error(err)
      setFormError(err?.response?.data?.msg || 'Failed to add transaction')
      setToast({ open: true, type: 'error', message: 'Failed to add transaction' })
    }
  }

  const startEdit = (tx) => {
    setEditingId(tx._id)
    setEditForm({ amount: tx.amount, type: tx.type, category: tx.category || '', description: tx.description || '' })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ amount: '', type: 'expense', category: '', description: '' })
  }

  const saveEdit = async (id) => {
    try {
      await API.put(`/transactions/${id}`, { amount: Number(editForm.amount), type: editForm.type, category: editForm.category, description: editForm.description })
      cancelEdit()
      load()
    } catch (err) { console.error(err); alert('Failed to save') }
  }

  // perform a single delete (no confirm) and show toasts
  const performDelete = async (id) => {
    setDeleteError(null)
    const token = localStorage.getItem('token')
    if (!token) {
      setDeleteError('You must be signed in to delete transactions.')
      setToast({ open: true, type: 'error', message: 'Sign in to delete transactions' })
      return null
    }
    const before = items
    setItems(prev => prev.filter(p => p._id !== id))
    try {
      const res = await API.delete(`/transactions/${id}`)
      await load()
      setSelectedIds(prev => prev.filter(x => x !== id))
      setSelectAllPage(false)
      setToast({ open: true, type: 'success', message: 'Transaction deleted' })
      return res
    } catch (err) {
      console.error(err)
      setItems(before)
      const msg = err?.response?.data?.msg || err?.response?.statusText || (err?.message ? err.message : 'Delete failed')
      if (err?.response?.status === 403) {
        setDeleteError(msg + ' — you may not have permission or your session expired. Please sign in again.')
      } else {
        setDeleteError(msg)
      }
      setToast({ open: true, type: 'error', message: 'Delete failed: ' + (msg || 'Unknown error') })
      return null
    }
  }

  const promptConfirm = (payload) => {
    // payload: { type: 'single', id } or { type: 'bulk' }
    setConfirmPayload(payload)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    setConfirmOpen(false)
    if (!confirmPayload) return
    if (confirmPayload.type === 'single') {
      await performDelete(confirmPayload.id)
    } else if (confirmPayload.type === 'bulk') {
      await performBulkDelete()
    }
    setConfirmPayload(null)
  }

  const filtered = useMemo(() => {
    return items.filter(i => {
      if (categoryFilter && i.category !== categoryFilter) return false
      if (search) {
        const hay = `${i.description || ''} ${i.category || ''}`.toLowerCase()
        if (!hay.includes(search.toLowerCase())) return false
      }
      return true
    }).sort((a, b) => {
      let rv = 0
      if (sortBy === 'date') rv = new Date(a.date) - new Date(b.date)
      else if (sortBy === 'amount') rv = Number(a.amount) - Number(b.amount)
      else rv = (String(a[sortBy] || '')).localeCompare(String(b[sortBy] || ''))
      return sortDir === 'asc' ? rv : -rv
    })
  }, [items, categoryFilter, search, sortBy, sortDir])

  const formatDateShort = (d) => {
    try { return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(d)) } catch (e) { return d }
  }

  const categoryColors = {
    Food: 'bg-yellow-100 text-yellow-800',
    Rent: 'bg-blue-100 text-blue-800',
    Salary: 'bg-green-100 text-green-800',
    Utilities: 'bg-purple-100 text-purple-800',
    Other: 'bg-gray-100 text-gray-800'
  }

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const toggleSelectAllOnPage = (visibleIds) => {
    if (selectAllPage) {
      setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)))
      setSelectAllPage(false)
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...visibleIds])))
      setSelectAllPage(true)
    }
  }

  const performBulkDelete = async () => {
    if (selectedIds.length === 0) return
    const token = localStorage.getItem('token')
    if (!token) {
      setDeleteError('You must be signed in to delete transactions.')
      setToast({ open: true, type: 'error', message: 'Sign in to delete transactions' })
      return
    }
    const before = items
    setItems(prev => prev.filter(p => !selectedIds.includes(p._id)))
    try {
      for (const id of selectedIds) {
        try { await API.delete(`/transactions/${id}`) } catch (innerErr) { console.error('Failed to delete', id, innerErr) }
      }
      await load()
      setSelectedIds([])
      setSelectAllPage(false)
      setDeleteError(null)
      setToast({ open: true, type: 'success', message: 'Selected transactions deleted' })
    } catch (err) {
      console.error(err)
      setItems(before)
      const msg = err?.response?.data?.msg || err?.response?.statusText || 'Bulk delete failed'
      setDeleteError(msg)
      setToast({ open: true, type: 'error', message: 'Bulk delete failed: ' + msg })
    }
  }

  const exportCSV = (useSelected = false) => {
    const rows = [['date', 'type', 'category', 'amount', 'description']]
    const source = useSelected ? items.filter(i => selectedIds.includes(i._id)) : filtered
    source.forEach(t => rows.push([t.date || '', t.type, t.category, t.amount, (t.description || '').replace(/\r?\n/g, ' ')]))
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = useSelected ? 'transactions-selected.csv' : 'transactions.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // pagination helpers
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize)
  const visibleIds = visible.map(v => v._id)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [totalPages, page])

  return (
    <div className="max-w-6xl mx-auto px-4">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Transactions</h2>
        <div className="text-sm text-gray-500">{items.length} total</div>
      </div>
      {deleteError && (
        <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700">
          {deleteError}
        </div>
      )}

      <form onSubmit={add} className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-4">
        <input type="number" step="0.01" className="p-2 border rounded-md" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} />
        <select className="p-2 border rounded-md" value={type} onChange={e => setType(e.target.value)}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input className="p-2 border rounded-md" placeholder="Category" value={category} onChange={e => setCategory(e.target.value)} />
        <input className="p-2 border rounded-md" placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-md">Add</button>
          <button type="button" onClick={load} className="px-4 py-2 border rounded-md">Refresh</button>
        </div>
      </form>
      {formError && <div className="text-sm text-red-600 mb-4">{formError}</div>}

      <div className="mb-4 flex flex-col md:flex-row md:items-center gap-3">
        <input placeholder="Search description or category" value={search} onChange={e => setSearch(e.target.value)} className="px-3 py-2 border rounded-md flex-1" />
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="px-3 py-2 border rounded-md">
          <option value="">All categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex items-center gap-2 ml-auto">
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-2 py-1 border rounded-md text-sm">
            <option value="date">Date</option>
            <option value="amount">Amount</option>
            <option value="category">Category</option>
            <option value="description">Description</option>
          </select>
          <button onClick={() => setSortDir(s => s === 'asc' ? 'desc' : 'asc')} className="px-2 py-1 border rounded-md">{sortDir === 'asc' ? '↑' : '↓'}</button>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">Page size</label>
          <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }} className="px-2 py-1 border rounded-md">
            <option value={6}>6</option>
            <option value={12}>12</option>
            <option value={24}>24</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button disabled={selectedIds.length === 0} onClick={() => exportCSV(true)} className="px-3 py-1 border rounded-md text-sm">Export selected</button>
          <button onClick={() => exportCSV(false)} className="px-3 py-1 border rounded-md text-sm">Export all</button>
          <button disabled={selectedIds.length === 0} onClick={() => promptConfirm({ type: 'bulk' })} className="px-3 py-1 bg-red-600 text-white rounded-md text-sm">Delete selected</button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-x-auto">
        {loading ? (
          <div className="p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse h-12 bg-gray-100 mb-3 rounded" />
            ))}
          </div>
        ) : (
          <>
            {filtered.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-600 mb-3">No transactions to show.</div>
                <div>
                  <button onClick={() => { document.querySelector('input[placeholder="Amount"]').focus() }} className="px-4 py-2 bg-indigo-600 text-white rounded-md">Add your first transaction</button>
                </div>
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-600 border-b">
                    <th className="px-4 py-3"><input type="checkbox" checked={selectAllPage} onChange={() => toggleSelectAllOnPage(visibleIds)} /></th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(tx => (
                    <tr key={tx._id} className="border-b hover:bg-gray-50 align-top">
                      <td className="px-4 py-3 align-top w-12"><input type="checkbox" checked={selectedIds.includes(tx._id)} onChange={() => toggleSelect(tx._id)} /></td>
                      <td className="px-4 py-3 w-36 align-top">{formatDateShort(tx.date)}</td>
                      <td className="px-4 py-3 align-top">
                        {editingId === tx._id ? (
                          <input className="w-full p-2 border rounded-md" value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                        ) : (
                          <div className="font-medium">{tx.description || <em className="text-gray-500">(no description)</em>}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top w-40">
                        {editingId === tx._id ? (
                          <input className="p-2 border rounded-md w-full" value={editForm.category} onChange={e => setEditForm({ ...editForm, category: e.target.value })} />
                        ) : (
                          <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${categoryColors[tx.category] || 'bg-gray-100 text-gray-800'}`}>
                            <span>{tx.category || '—'}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top w-28">
                        {editingId === tx._id ? (
                          <select className="p-2 border rounded-md" value={editForm.type} onChange={e => setEditForm({ ...editForm, type: e.target.value })}>
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                          </select>
                        ) : (
                          <span className="capitalize">{tx.type}</span>
                        )}
                      </td>
                      <td className={`px-4 py-3 text-right align-top w-36 font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(tx.amount)}</td>
                      <td className="px-4 py-3 align-top w-44">
                        {editingId === tx._id ? (
                          <div className="flex gap-2">
                            <button onClick={() => saveEdit(tx._id)} className="px-3 py-1 bg-green-600 text-white rounded-md text-sm">Save</button>
                            <button onClick={cancelEdit} className="px-3 py-1 border rounded-md text-sm">Cancel</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button onClick={() => startEdit(tx)} className="px-3 py-1 border rounded-md text-sm">Edit</button>
                            <button onClick={() => promptConfirm({ type: 'single', id: tx._id })} className="px-3 py-1 border rounded-md text-sm text-red-600">Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="px-3 py-1 border rounded-md">Prev</button>
                <div className="text-sm text-gray-600">Page {page} / {totalPages}</div>
                <button disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="px-3 py-1 border rounded-md">Next</button>
              </div>
              <div className="flex gap-2">
                <div className="text-sm text-gray-500">Showing {visible.length} of {filtered.length}</div>
                <button onClick={() => { setPage(1); setPageSize(12); setSelectedIds([]); setSelectAllPage(false) }} className="px-3 py-1 border rounded-md">Reset</button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm Delete"
        message={
          confirmPayload?.type === 'single' 
            ? 'Are you sure you want to delete this transaction?' 
            : `Delete ${selectedIds.length} selected transactions?`
        }
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />

      <Toast
        open={toast.open}
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ ...toast, open: false })}
      />
    </div>
  )
}
