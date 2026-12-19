import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function SalesReports() {
  const { access } = useAuth()
  const [period, setPeriod] = useState('daily')
  const [sales, setSales] = useState(null)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    const headers = { Authorization: `Bearer ${access}` }
    Promise.all([
      fetch(`${API_URL}/reports/sales/?period=${period}`, { headers }),
      fetch(`${API_URL}/reports/orders/`, { headers }),
    ]).then(async ([salesRes, ordersRes]) => {
      if (!salesRes.ok || !ordersRes.ok) throw new Error('Could not load reports')
      setSales(await salesRes.json())
      setOrders(await ordersRes.json())
    }).catch((err) => setError(err.message))
  }, [access, period])

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Analytics</p><h1>Sales reports</h1></div><Link className="secondary-button" to="/dashboard">Dashboard</Link></header>
      {error && <div className="auth-error">{error}</div>}
      <div className="menu-tools"><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
      {sales && <section className="dashboard-grid"><article><span>Sales</span><h3>${Number(sales.total).toFixed(2)}</h3><p>{sales.order_count} non-cancelled order(s)</p></article><article><span>Period</span><h3>{sales.period}</h3><p>{sales.start} to {sales.end}</p></article><article><span>Orders</span><h3>{orders?.total || 0}</h3><p>{orders?.cancelled || 0} cancelled</p></article></section>}
      {sales && <section className="profile-card"><div style={{ width: '100%' }}><p>Sales by period</p>{sales.series.map((item) => <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', padding: '8px 0' }}><span>{item.label}</span><strong>${Number(item.sales || 0).toFixed(2)}</strong></div>)}</div></section>}
    </main>
  )
}
