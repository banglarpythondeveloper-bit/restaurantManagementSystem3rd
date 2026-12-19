import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { LayoutDashboard, Search, Settings2, UtensilsCrossed } from 'lucide-react'
import { API_URL, mediaUrl } from '../api'

export default function Menu() {
  const { access, user } = useAuth()
  const [foods, setFoods] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    let active = true
    async function load() {
      try {
        const query = new URLSearchParams()
        if (search) query.set('search', search)
        if (category) query.set('category', category)
        const [foodResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/foods/?${query}`, { headers: { Authorization: `Bearer ${access}` } }),
          fetch(`${API_URL}/categories/`, { headers: { Authorization: `Bearer ${access}` } }),
        ])
        if (!foodResponse.ok || !categoryResponse.ok) throw new Error('Could not load menu')
        const [foodData, categoryData] = await Promise.all([foodResponse.json(), categoryResponse.json()])
        if (active) {
          setFoods(foodData)
          setCategories(categoryData)
        }
      } catch (err) {
        if (active) setError(err.message)
      }
    }
    load()
    return () => { active = false }
  }, [access, search, category])

  return (
    <main className="menu-shell">
      <nav className="menu-nav"><Link className="brand" to="/"><UtensilsCrossed size={24} /> Savor</Link><div>{user?.role === 'admin' && <Link to="/admin/menu"><Settings2 size={17} /> Manage menu</Link>}<Link to="/dashboard"><LayoutDashboard size={17} /> Dashboard</Link></div></nav>
      <header className="menu-header"><div><p className="eyebrow">Our selection</p><h1>Today’s menu</h1></div></header>
      <div className="menu-tools">
        <input type="search" placeholder="Search dishes…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </div>
      {error && <div className="auth-error">{error}</div>}
      <section className="food-grid">
        {foods.map((food) => (
          <Link className="food-card" to={`/menu/${food.id}`} key={food.id}>
            <div className="food-image">{food.image ? <img src={mediaUrl(food.image)} alt={food.name} /> : <span>{food.name.charAt(0)}</span>}</div>
            <div className="food-card-body"><p>{food.category_name}</p><h2>{food.name}</h2><strong>${Number(food.price).toFixed(2)}</strong></div>
          </Link>
        ))}
      </section>
      {!foods.length && !error && <p className="empty-state">No dishes match your selection.</p>}
    </main>
  )
}
