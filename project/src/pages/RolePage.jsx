import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function RolePage({ role }) {
  const { logout } = useAuth()
  const isAdmin = role === 'admin'

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">Protected route</p>
          <h1>{isAdmin ? 'Admin area' : 'Customer area'}</h1>
        </div>
        <div className="role-actions">
          <Link className="secondary-button" to="/dashboard">Dashboard</Link>
          <button className="secondary-button" onClick={logout}>Log out</button>
        </div>
      </header>
      <section className="profile-card">
        <div className="profile-avatar">{isAdmin ? 'A' : 'C'}</div>
        <div>
          <p>Access verified</p>
          <h2>{isAdmin ? 'Administration permissions' : 'Customer permissions'}</h2>
          <span>{isAdmin ? 'User management and restaurant controls' : 'Reservations, orders, and profile access'}</span>
        </div>
        <span className="role-badge">{role}</span>
      </section>
    </main>
  )
}
