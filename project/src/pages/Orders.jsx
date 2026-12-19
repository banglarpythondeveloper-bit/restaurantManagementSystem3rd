import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function Orders({ staffView = false }) {
  const { access, logout, user } = useAuth()
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    let active = true
    async function load() {
      const response = await fetch(`${API_URL}/orders/`, { headers: { Authorization: `Bearer ${access}` } })
      if (!response.ok) { if (active) setError('Could not load orders'); return }
      if (active) setOrders(await response.json())
    }
    load()
    return () => { active = false }
  }, [access])

  async function updateStatus(order, status) {
    const response = await fetch(`${API_URL}/orders/${order.id}/status/`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` }, body: JSON.stringify({ status }),
    })
    if (response.ok) setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item))
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">{staffView ? 'Kitchen workflow' : 'Order history'}</p><h1>{staffView ? 'Incoming orders' : 'My orders'}</h1></div><div className="role-actions"><Link className="secondary-button" to="/dashboard">Dashboard</Link><button className="secondary-button" onClick={logout}>Log out</button></div></header>
      {error && <div className="auth-error">{error}</div>}
      <section className="order-list">
        {orders.map((order) => (
          <article key={order.id}>
            <div><p>{order.order_number}</p><h2>${Number(order.total_amount).toFixed(2)}</h2><span>{order.items.length} item(s)</span></div>
            <span className={`order-status status-${order.status}`}>{order.status}</span>
            <div className="order-actions">
              <Link to={`/orders/${order.id}`}>View details</Link>
              {(staffView || user?.role === 'admin') && <select value={order.status} onChange={(e) => updateStatus(order, e.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="preparing">Preparing</option><option value="ready">Ready</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>}
            </div>
          </article>
        ))}
        {!orders.length && !error && <p className="empty-state">No orders yet.</p>}
      </section>
    </main>
  )
}
