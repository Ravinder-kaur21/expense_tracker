import React, { useEffect } from 'react'

export default function Toast({ open, type = 'info', message = '', onClose, duration = 3500 }) {
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => onClose && onClose(), duration)
    return () => clearTimeout(t)
  }, [open, duration, onClose])

  if (!open) return null
  const bg = type === 'error' ? 'bg-red-600' : type === 'success' ? 'bg-green-600' : 'bg-indigo-600'
  return (
    <div className={`fixed right-4 bottom-4 z-50 ${bg} text-white px-4 py-2 rounded shadow`}>{message}</div>
  )
}
