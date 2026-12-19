import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function OrderDetails() {
  const { id } = useParams()
  const { access } = useAuth()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    let active = true
    async function load() {
      const response = await fetch(`${API_URL}/orders/${id}/`, { headers: { Authorization: `Bearer ${access}` } })
      if (!response.ok) { if (active) setError('Could not load order'); return }
      if (active) setOrder(await response.json())
    }
    load()
    return () => { active = false }
  }, [access, id])

  if (error) return <main className="dashboard-shell"><div className="auth-error">{error}</div></main>
  if (!order) return <main className="dashboard-shell">Loading…</main>

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Order details</p><h1>{order.order_number}</h1></div><Link className="secondary-button" to="/orders">All orders</Link></header>
      <section className="order-detail-layout">
        <div className="order-detail-items">{order.items.map((item) => <article key={item.id}><div><p>{item.quantity} × {item.food_name}</p><strong>${Number(item.subtotal).toFixed(2)}</strong></div><span>${Number(item.unit_price).toFixed(2)} each</span></article>)}</div>
        <aside className="cart-summary"><p className="eyebrow">Status</p><h2 className={`order-status status-${order.status}`}>{order.status}</h2><p className="eyebrow">Total</p><h2>${Number(order.total_amount).toFixed(2)}</h2></aside>
      </section>
    </main>
  )
}
