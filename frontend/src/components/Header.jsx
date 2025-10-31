import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function Header(){
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <header className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <div className="text-2xl font-bold text-indigo-600">SmartExpense</div>
            <nav className="hidden md:flex gap-4 text-sm text-gray-600">
              <Link to="/" className="hover:text-indigo-600">Home</Link>
              <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
              <Link to="/transactions" className="hover:text-indigo-600">Transactions</Link>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <button onClick={()=>navigate('/login')} className="px-3 py-1 border rounded text-sm">Login</button>
            <button onClick={()=>navigate('/register')} className="px-3 py-1 bg-indigo-600 text-white rounded text-sm">Register</button>
          </div>

          <div className="md:hidden">
            <button onClick={()=>setOpen(o=>!o)} className="p-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t">
          <div className="px-4 py-2 flex flex-col gap-2">
            <Link to="/" onClick={()=>setOpen(false)} className="py-2">Home</Link>
            <Link to="/dashboard" onClick={()=>setOpen(false)} className="py-2">Dashboard</Link>
            <Link to="/transactions" onClick={()=>setOpen(false)} className="py-2">Transactions</Link>
            <div className="flex gap-2">
              <button onClick={()=>{ setOpen(false); navigate('/login')}} className="px-3 py-1 border rounded">Login</button>
              <button onClick={()=>{ setOpen(false); navigate('/register')}} className="px-3 py-1 bg-indigo-600 text-white rounded">Register</button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
