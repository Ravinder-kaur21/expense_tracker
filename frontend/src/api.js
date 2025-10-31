import axios from 'axios'

// Ensure baseURL always targets the backend API path. Users may set VITE_API_URL
// to "http://host:port" or "http://host:port/api" — normalize both cases.
const raw = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const normalizedBase = raw.endsWith('/api') ? raw.replace(/\/$/, '') : raw.replace(/\/$/, '') + '/api'

const API = axios.create({ baseURL: normalizedBase })

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default API
