import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ArrowRight, LayoutDashboard, LogIn, UtensilsCrossed } from 'lucide-react'

export default function Home() {
  const { user } = useAuth()

  return (
    <main className="home-shell">
      <nav className="home-nav">
        <Link className="brand" to="/"><UtensilsCrossed size={24} /> Savor</Link>
        <div>
          <Link to="/menu"><UtensilsCrossed size={17} /> Menu</Link>
          {user ? <Link to="/dashboard"><LayoutDashboard size={17} /> Dashboard</Link> : <Link to="/login"><LogIn size={17} /> Sign in</Link>}
        </div>
      </nav>
      <section className="hero-section">
        <div>
          <p className="eyebrow">Made fresh every day</p>
          <h1>Food worth<br />gathering for.</h1>
          <p>Explore comforting favorites and vibrant dishes, prepared with care.</p>
          <Link className="primary-button hero-button" to="/menu">Browse menu <ArrowRight size={18} /></Link>
        </div>
        <div className="hero-art"><span>Fresh</span><strong>SAVOR</strong><small>Restaurant</small></div>
      </section>
    </main>
  )
}
