import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Minus, Plus, ShoppingBag, ReceiptText, Trash2, LogOut, UtensilsCrossed } from 'lucide-react'
import { API_URL, mediaUrl } from '../api'

export default function Cart() {
  const { access, logout } = useAuth()
  const navigate = useNavigate()
  const [cart, setCart] = useState({ items: [], total: '0' })
  const [error, setError] = useState('')

  async function loadCart() {
    const response = await fetch(`${API_URL}/cart/`, { headers: { Authorization: `Bearer ${access}` } })
    if (response.ok) setCart(await response.json())
  }

  useEffect(() => { if (access) loadCart() }, [access])

  async function updateQuantity(item, quantity) {
    if (quantity < 1) return
    const response = await fetch(`${API_URL}/cart/items/${item.id}/`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` }, body: JSON.stringify({ quantity }),
    })
    if (response.ok) setCart(await response.json())
  }

  async function removeItem(item) {
    const response = await fetch(`${API_URL}/cart/items/${item.id}/`, { method: 'DELETE', headers: { Authorization: `Bearer ${access}` } })
    if (response.ok) setCart(await response.json())
  }

  async function checkout() {
    setError('')
    const response = await fetch(`${API_URL}/orders/`, { method: 'POST', headers: { Authorization: `Bearer ${access}` } })
    const data = await response.json()
    if (!response.ok) { setError(data.detail || 'Checkout failed'); return }
    navigate(`/orders/${data.id}`)
  }

  return (
    <main className="dashboard-shell cart-shell">
      <header className="dashboard-header"><div><p className="eyebrow">Your basket</p><h1><ShoppingBag size={34} /> Cart</h1></div><div className="role-actions"><Link className="secondary-button" to="/menu"><UtensilsCrossed size={17} /> Menu</Link><Link className="secondary-button" to="/orders"><ReceiptText size={17} /> My orders</Link><button className="secondary-button" onClick={logout}><LogOut size={17} /> Log out</button></div></header>
      {error && <div className="auth-error">{error}</div>}
      <section className="cart-layout">
        <div className="cart-items">
          {cart.items.map((item) => (
            <article key={item.id}>
              <div className="cart-thumb">{item.food.image ? <img src={mediaUrl(item.food.image)} alt="" /> : <span>{item.food.name.charAt(0)}</span>}</div>
              <div><p>{item.food.category_name}</p><h3>{item.food.name}</h3><strong>${Number(item.food.price).toFixed(2)}</strong></div>
              <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => updateQuantity(item, item.quantity - 1)}><Minus size={15} /></button><span>{item.quantity}</span><button aria-label="Increase quantity" onClick={() => updateQuantity(item, item.quantity + 1)}><Plus size={15} /></button></div>
              <button className="delete-button" onClick={() => removeItem(item)}><Trash2 size={15} /> Remove</button>
            </article>
          ))}
          {!cart.items.length && <div className="empty-cart"><h2>Your cart is empty</h2><Link to="/menu">Browse the menu</Link></div>}
        </div>
        <aside className="cart-summary"><p className="eyebrow">Total</p><h2>${Number(cart.total).toFixed(2)}</h2><button className="primary-button" disabled={!cart.items.length} onClick={checkout}>Place order</button></aside>
      </section>
    </main>
  )
}
