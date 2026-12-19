import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Register from './pages/Register'
import RolePage from './pages/RolePage'
import RestaurantSetup from './pages/RestaurantSetup'
import AdminMenu from './pages/AdminMenu'
import FoodDetails from './pages/FoodDetails'
import Home from './pages/Home'
import Menu from './pages/Menu'
import Cart from './pages/Cart'
import OrderDetails from './pages/OrderDetails'
import Orders from './pages/Orders'
import AdminDashboard from './pages/AdminDashboard'
import PaymentManagement from './pages/PaymentManagement'
import SalesReports from './pages/SalesReports'
import CustomerManagement from './pages/CustomerManagement'
import './App.css'
import './design-system.css'
import './theme-garden.css'
import ThemeToggle from './ThemeToggle.jsx'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeToggle />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/role"
            element={
              <ProtectedRoute>
                <RolePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <RolePage role="admin" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer"
            element={
              <ProtectedRoute roles={['customer']}>
                <RolePage role="customer" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/restaurant/setup"
            element={
              <ProtectedRoute roles={['admin']}>
                <RestaurantSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/categories"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <RestaurantSetup />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<ProtectedRoute><Menu /></ProtectedRoute>} />
          <Route path="/menu/:id" element={<ProtectedRoute><FoodDetails /></ProtectedRoute>} />
          <Route path="/admin/menu" element={<ProtectedRoute roles={['admin']}><AdminMenu /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
          <Route path="/kitchen/orders" element={<ProtectedRoute roles={['staff', 'admin']}><Orders staffView /></ProtectedRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute roles={['admin']}><PaymentManagement /></ProtectedRoute>} />
          <Route path="/admin/reports/sales" element={<ProtectedRoute roles={['admin']}><SalesReports /></ProtectedRoute>} />
          <Route path="/admin/customers" element={<ProtectedRoute roles={['admin']}><CustomerManagement /></ProtectedRoute>} />
          <Route path="/payments" element={<ProtectedRoute roles={['admin', 'staff']}><PaymentManagement /></ProtectedRoute>} />
          <Route path="/reports/sales" element={<ProtectedRoute roles={['admin', 'staff']}><SalesReports /></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute roles={['admin', 'staff']}><CustomerManagement /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
