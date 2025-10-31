import React, { useState } from 'react'
import API from '../api'

export default function Login(){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = async e => {
    e.preventDefault()
    try{
      const res = await API.post('/auth/login', { email, password })
      localStorage.setItem('token', res.data.token)
      alert('Logged in')
    }catch(err){
      alert(err.response?.data?.msg || 'Login failed')
    }
  }

  return (
    <form onSubmit={submit} className="max-w-md mx-auto">
      <h2 className="text-2xl mb-4">Login</h2>
      <input className="w-full p-2 border mb-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
      <input type="password" className="w-full p-2 border mb-2" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
      <button className="px-4 py-2 bg-blue-600 text-white">Login</button>
    </form>
  )
}
