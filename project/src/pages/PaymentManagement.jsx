import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function PaymentManagement() {
  const { access } = useAuth()
  const [payments, setPayments] = useState([])
  const [orders, setOrders] = useState([])
  const [form, setForm] = useState({ order: '', payment_method: 'cash' })
  const [error, setError] = useState('')

  async function load() {
    const headers = { Authorization: `Bearer ${access}` }
    const [paymentRes, orderRes] = await Promise.all([
      fetch(`${API_URL}/payments/`, { headers }),
      fetch(`${API_URL}/orders/`, { headers }),
    ])
    if (!paymentRes.ok || !orderRes.ok) { setError('Could not load payment data'); return }
    setPayments(await paymentRes.json())
    setOrders(await orderRes.json())
  }

  useEffect(() => { if (access) load() }, [access])

  async function createPayment(event) {
    event.preventDefault()
    setError('')
    const response = await fetch(`${API_URL}/payments/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
      body: JSON.stringify(form),
    })
    if (!response.ok) { const data = await response.json(); setError(data.detail || 'Could not create payment'); return }
    setForm({ order: '', payment_method: 'cash' })
    await load()
  }

  async function updatePayment(payment, payment_status) {
    await fetch(`${API_URL}/payments/${payment.id}/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
      body: JSON.stringify({ payment_status }),
    })
    await load()
  }

  const paidIds = new Set(payments.map((payment) => payment.order))

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Billing</p><h1>Payments</h1></div><Link className="secondary-button" to="/dashboard">Dashboard</Link></header>
      {error && <div className="auth-error">{error}</div>}
      <form className="food-admin-form" onSubmit={createPayment}>
        <select required value={form.order} onChange={(event) => setForm({ ...form, order: event.target.value })}><option value="">Select order</option>{orders.filter((order) => !paidIds.has(order.id)).map((order) => <option key={order.id} value={order.id}>{order.order_number} — ${Number(order.total_amount).toFixed(2)}</option>)}</select>
        <select value={form.payment_method} onChange={(event) => setForm({ ...form, payment_method: event.target.value })}><option value="cash">Cash</option><option value="card">Card</option><option value="mobile">Mobile Banking</option></select>
        <button className="primary-button" type="submit">Generate payment</button>
      </form>
      <section className="order-list">{payments.map((payment) => <article key={payment.id}><div><p>{payment.order_number}</p><h2>${Number(payment.amount).toFixed(2)}</h2><span>{payment.payment_method}</span></div><span className="order-status">{payment.payment_status}</span><select value={payment.payment_status} onChange={(event) => updatePayment(payment, event.target.value)}><option value="pending">Pending</option><option value="paid">Paid</option></select></article>)}</section>
    </main>
  )
}
