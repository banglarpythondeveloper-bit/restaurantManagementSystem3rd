import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL, mediaUrl } from '../api'

export default function AdminMenu() {
  const { access, logout } = useAuth()
  const [foods, setFoods] = useState([])
  const [categories, setCategories] = useState([])
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', description: '', category: '', price: '', is_available: true, image: null })

  useEffect(() => {
    if (!access) return
    let active = true
    async function load() {
      try {
        const headers = { Authorization: `Bearer ${access}` }
        const [foodResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/foods/`, { headers }),
          fetch(`${API_URL}/categories/`, { headers }),
        ])
        if (!foodResponse.ok || !categoryResponse.ok) throw new Error('Could not load menu management')
        const [foodData, categoryData] = await Promise.all([foodResponse.json(), categoryResponse.json()])
        if (active) { setFoods(foodData); setCategories(categoryData) }
      } catch (err) { if (active) setError(err.message) }
    }
    load()
    return () => { active = false }
  }, [access])

  async function reload() {
    const response = await fetch(`${API_URL}/foods/`, { headers: { Authorization: `Bearer ${access}` } })
    if (response.ok) setFoods(await response.json())
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const body = new FormData()
    body.append('name', form.name)
    body.append('description', form.description)
    body.append('category', form.category)
    body.append('price', form.price)
    body.append('is_available', String(form.is_available))
    if (form.image) body.append('image', form.image)

    try {
      const response = await fetch(editing ? `${API_URL}/foods/${editing}/` : `${API_URL}/foods/`, {
        method: editing ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${access}` },
        body,
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(Object.values(data).flat().join(' ') || 'Could not save food')
      }
      setForm({ name: '', description: '', category: '', price: '', is_available: true, image: null })
      setEditing(null)
      await reload()
    } catch (err) { setError(err.message) }
  }

  function editFood(food) {
    setEditing(food.id)
    setForm({ name: food.name, description: food.description, category: String(food.category), price: food.price, is_available: food.is_available, image: null })
  }

  async function removeFood(id) {
    await fetch(`${API_URL}/foods/${id}/`, { method: 'DELETE', headers: { Authorization: `Bearer ${access}` } })
    await reload()
  }

  return (
    <main className="dashboard-shell admin-menu-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Menu management</p><h1>Food items</h1></div><div className="role-actions"><Link className="secondary-button" to="/menu">View menu</Link><button className="secondary-button" onClick={logout}>Log out</button></div></header>
      {error && <div className="auth-error">{error}</div>}
      <form className="food-admin-form" onSubmit={submit}>
        <input required placeholder="Food name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        <input required type="number" min="0" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label className="image-input">Image<input type="file" accept="image/*" onChange={(e) => setForm({ ...form, image: e.target.files[0] || null })} /></label>
        <label className="availability-control"><input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />Available</label>
        <button className="primary-button" type="submit">{editing ? 'Update food' : 'Add food'}</button>
      </form>
      <section className="admin-food-list">
        {foods.map((food) => (
          <article key={food.id}>
            <div className="admin-food-thumb">{food.image ? <img src={mediaUrl(food.image)} alt="" /> : <span>{food.name.charAt(0)}</span>}</div>
            <div><p>{food.category_name}</p><h3>{food.name}</h3><strong>${Number(food.price).toFixed(2)}</strong></div>
            <span className={food.is_available ? 'available-label' : 'unavailable-label'}>{food.is_available ? 'Available' : 'Unavailable'}</span>
            <div className="admin-food-actions"><button onClick={() => editFood(food)}>Edit</button><button className="delete-button" onClick={() => removeFood(food.id)}>Delete</button></div>
          </article>
        ))}
      </section>
    </main>
  )
}
