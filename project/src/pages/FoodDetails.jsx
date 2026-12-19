import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL, mediaUrl } from '../api'

export default function FoodDetails() {
  const { id } = useParams()
  const { access } = useAuth()
  const [food, setFood] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!access) return
    let active = true
    async function load() {
      try {
        const response = await fetch(`${API_URL}/foods/${id}/`, { headers: { Authorization: `Bearer ${access}` } })
        if (!response.ok) throw new Error('Food item not found')
        const data = await response.json()
        if (active) setFood(data)
      } catch (err) {
        if (active) setError(err.message)
      }
    }
    load()
    return () => { active = false }
  }, [access, id])

  if (error) return <main className="detail-shell"><Link to="/menu">← Back to menu</Link><div className="auth-error">{error}</div></main>
  if (!food) return <main className="detail-shell">Loading…</main>

  const image = mediaUrl(food.image)

  async function addToCart() {
    await fetch(`${API_URL}/cart/add/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
      body: JSON.stringify({ food_item: food.id, quantity: 1 }),
    })
  }

  return (
    <main className="detail-shell">
      <nav className="detail-nav"><Link to="/menu">← Menu</Link><Link className="brand" to="/">Savor</Link></nav>
      <section className="detail-card">
        <div className="detail-image">{image ? <img src={image} alt={food.name} /> : <span>{food.name.charAt(0)}</span>}</div>
        <div className="detail-copy"><p className="eyebrow">{food.category_name}</p><h1>{food.name}</h1><p className="detail-description">{food.description || 'A freshly prepared restaurant favorite.'}</p><strong>${Number(food.price).toFixed(2)}</strong><span className="availability">{food.is_available ? 'Available now' : 'Currently unavailable'}</span>{food.is_available && <button className="primary-button" onClick={addToCart}>Add to cart</button>}</div>
      </section>
    </main>
  )
}
