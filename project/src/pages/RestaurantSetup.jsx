import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { API_URL } from '../api'

export default function RestaurantSetup() {
  const { user, access, logout } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [categories, setCategories] = useState([])
  const [tables, setTables] = useState([])
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
  const [tableForm, setTableForm] = useState({ table_number: '', capacity: 2, status: 'available' })
  const [editingTable, setEditingTable] = useState(null)
  const [error, setError] = useState('')

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${access}`,
        ...options.headers,
      },
    })
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new Error(Object.values(data).flat().join(' ') || 'Request failed')
    }
    return response.status === 204 ? null : response.json()
  }, [access])

  const loadData = useCallback(async () => {
    setError('')
    try {
      const [categoryData, tableData] = await Promise.all([
        request('/categories/'),
        request('/tables/'),
      ])
      setCategories(categoryData)
      setTables(tableData)
    } catch (err) {
      setError(err.message)
    }
  }, [request])

  useEffect(() => {
    if (!access) return

    let active = true
    async function loadInitialData() {
      try {
        const [categoryData, tableData] = await Promise.all([
          request('/categories/'),
          request('/tables/'),
        ])
        if (active) {
          setCategories(categoryData)
          setTables(tableData)
          setError('')
        }
      } catch (err) {
        if (active) setError(err.message)
      }
    }

    loadInitialData()
    return () => { active = false }
  }, [access, request])

  async function createCategory(event) {
    event.preventDefault()
    try {
      await request('/categories/', { method: 'POST', body: JSON.stringify(categoryForm) })
      setCategoryForm({ name: '', description: '' })
      await loadData()
    } catch (err) { setError(err.message) }
  }

  async function deleteCategory(id) {
    try {
      await request(`/categories/${id}/`, { method: 'DELETE' })
      await loadData()
    } catch (err) { setError(err.message) }
  }

  async function saveTable(event) {
    event.preventDefault()
    const payload = { ...tableForm, capacity: Number(tableForm.capacity) }
    try {
      if (editingTable) await request(`/tables/${editingTable}/`, { method: 'PUT', body: JSON.stringify(payload) })
      else await request('/tables/', { method: 'POST', body: JSON.stringify(payload) })
      setTableForm({ table_number: '', capacity: 2, status: 'available' })
      setEditingTable(null)
      await loadData()
    } catch (err) { setError(err.message) }
  }

  function editTable(table) {
    setEditingTable(table.id)
    setTableForm({ table_number: table.table_number, capacity: table.capacity, status: table.status })
  }

  async function deleteTable(id) {
    try {
      await request(`/tables/${id}/`, { method: 'DELETE' })
      await loadData()
    } catch (err) { setError(err.message) }
  }

  return (
    <main className="dashboard-shell setup-shell">
      <header className="dashboard-header">
        <div><p className="eyebrow">Restaurant setup</p><h1>{isAdmin ? 'Resources' : 'Categories'}</h1></div>
        <div className="role-actions"><Link className="secondary-button" to="/dashboard">Dashboard</Link><button className="secondary-button" onClick={logout}>Log out</button></div>
      </header>
      {error && <div className="auth-error">{error}</div>}

      <section className="setup-section">
        <div className="section-heading"><div><p className="eyebrow">Menu groups</p><h2>Categories</h2></div></div>
        {isAdmin && (
          <form className="resource-form" onSubmit={createCategory}>
            <input required placeholder="Category name" value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} />
            <input placeholder="Description" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} />
            <button className="primary-button" type="submit">Add category</button>
          </form>
        )}
        <div className="resource-grid">
          {categories.map((category) => (
            <article className="resource-card" key={category.id}>
              <div><h3>{category.name}</h3><p>{category.description || 'No description'}</p></div>
              {isAdmin && <button className="delete-button" onClick={() => deleteCategory(category.id)}>Delete</button>}
            </article>
          ))}
        </div>
      </section>

      {isAdmin && (
        <section className="setup-section">
          <div className="section-heading"><div><p className="eyebrow">Dining space</p><h2>Tables</h2></div></div>
          <form className="resource-form table-form" onSubmit={saveTable}>
            <input required placeholder="Table number" value={tableForm.table_number} onChange={(e) => setTableForm({ ...tableForm, table_number: e.target.value })} />
            <input required type="number" min="1" placeholder="Capacity" value={tableForm.capacity} onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })} />
            <select value={tableForm.status} onChange={(e) => setTableForm({ ...tableForm, status: e.target.value })}><option value="available">Available</option><option value="reserved">Reserved</option><option value="occupied">Occupied</option></select>
            <button className="primary-button" type="submit">{editingTable ? 'Update table' : 'Add table'}</button>
          </form>
          <div className="table-list">
            {tables.map((table) => (
              <article className="table-row" key={table.id}><strong>Table {table.table_number}</strong><span>{table.capacity} seats</span><span className={`status status-${table.status}`}>{table.status}</span><div><button onClick={() => editTable(table)}>Edit</button><button className="delete-button" onClick={() => deleteTable(table.id)}>Delete</button></div></article>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
