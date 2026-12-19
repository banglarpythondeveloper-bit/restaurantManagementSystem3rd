import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div><p className="eyebrow">Restaurant Management</p><h1>Dashboard</h1></div>
        <button className="secondary-button" onClick={handleLogout}>Log out</button>
      </header>
      <section className="profile-card">
        <div className="profile-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
        <div><p>Signed in as</p><h2>{user?.name}</h2><span>{user?.email}</span></div>
        <span className="role-badge">{user?.role}</span>
      </section>
      <section className="dashboard-grid">
        <article><span>01</span><h3>Reservations</h3><p>View and manage upcoming dining bookings.</p></article>
        <article><span>02</span><h3>Orders</h3><p>Track active kitchen and service orders.</p></article>
        <article><span>03</span><h3>Menu</h3><p>Keep restaurant offerings up to date.</p></article>
      </section>
      <nav className="role-specific-nav">
        {user?.role === 'admin' && <Link to="/restaurant/setup">Manage Restaurant</Link>}
        {user?.role === 'customer' && <Link to="/categories">View Categories</Link>}
        {user?.role === 'admin' && <Link to="/admin/menu">Manage Menu</Link>}
        {user?.role === 'customer' && <Link to="/menu">Browse Menu</Link>}
        {user?.role === 'customer' && <Link to="/cart">View Cart</Link>}
        {user?.role === 'customer' && <Link to="/orders">My Orders</Link>}
        {(user?.role === 'staff' || user?.role === 'admin') && <Link to="/kitchen/orders">Kitchen Orders</Link>}
      </nav>
    </main>
  )
}
