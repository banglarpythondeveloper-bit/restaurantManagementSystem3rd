import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function CustomerManagement() {
  const { access } = useAuth()
  const [customers, setCustomers] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    fetch(`${API_URL}/customers/`, { headers: { Authorization: `Bearer ${access}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load customers')
        setCustomers(await response.json())
      })
      .catch((err) => setError(err.message))
  }, [access])

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Users</p><h1>Customers</h1></div><Link className="secondary-button" to="/dashboard">Dashboard</Link></header>
      {error && <div className="auth-error">{error}</div>}
      <section className="order-list">{customers.map((customer) => <article key={customer.id}><div><p>{customer.email}</p><h2>{customer.name}</h2><span>{customer.phone || 'No phone'}</span></div><span>{customer.order_count} order(s)</span></article>)}</section>
    </main>
  )
}
