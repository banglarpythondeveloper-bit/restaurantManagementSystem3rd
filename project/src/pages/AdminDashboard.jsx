import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Tags, Utensils, Users, ReceiptText, CalendarDays, CircleDollarSign, LogOut, CreditCard, BarChart3, UserRound, ChefHat, Store } from 'lucide-react'
import { API_URL } from '../api'

export default function AdminDashboard() {
  const { access, user, logout } = useAuth()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!access || user?.role !== 'admin') return
    fetch(`${API_URL}/dashboard/`, { headers: { Authorization: `Bearer ${access}` } })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => data && setStats(data))
  }, [access, user])

  if (user?.role !== 'admin') return <main className="dashboard-shell"><header className="dashboard-header"><div><p className="eyebrow">Restaurant Management</p><h1>Dashboard</h1></div><button className="secondary-button" onClick={logout}>Log out</button></header><nav className="role-specific-nav"><Link to="/menu">Browse Menu</Link><Link to="/cart">View Cart</Link><Link to="/orders">My Orders</Link></nav></main>

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Restaurant Management</p><h1>Admin Dashboard</h1></div><button className="secondary-button" onClick={logout}><LogOut size={17} /> Log out</button></header>
      {stats && <section className="dashboard-grid">
        <article><span><Tags size={18} /></span><h3>{stats.total_categories}</h3><p>Total categories</p></article>
        <article><span><Utensils size={18} /></span><h3>{stats.total_food_items}</h3><p>Total food items</p></article>
        <article><span><Users size={18} /></span><h3>{stats.total_customers}</h3><p>Total customers</p></article>
        <article><span><ReceiptText size={18} /></span><h3>{stats.total_orders}</h3><p>Total orders</p></article>
        <article><span><CalendarDays size={18} /></span><h3>{stats.today_orders}</h3><p>Today's orders</p></article>
        <article><span><CircleDollarSign size={18} /></span><h3>${Number(stats.total_sales).toFixed(2)}</h3><p>Total sales</p></article>
      </section>}
      <nav className="role-specific-nav">
        <Link to="/admin/menu"><Utensils size={17} /> Manage Menu</Link><Link to="/payments"><CreditCard size={17} /> Payments</Link><Link to="/reports/sales"><BarChart3 size={17} /> Sales Reports</Link><Link to="/customers"><UserRound size={17} /> Customers</Link><Link to="/kitchen/orders"><ChefHat size={17} /> Kitchen Orders</Link><Link to="/restaurant/setup"><Store size={17} /> Manage Restaurant</Link>
      </nav>
      {stats?.recent_orders?.length > 0 && <section className="order-list"><header><p className="eyebrow">Recent activity</p></header>{stats.recent_orders.map((order) => <article key={order.id}><div><p>{order.order_number}</p><h2>${Number(order.total_amount).toFixed(2)}</h2></div><span className="order-status">{order.status}</span></article>)}</section>}
    </main>
  )
}
