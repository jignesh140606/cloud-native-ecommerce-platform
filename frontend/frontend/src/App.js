import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Context Providers
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';

// Layout Components
import Layout from './components/Layout/Layout';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/auth/Profile';
import Products from './pages/products/Products';
import ProductDetail from './pages/products/ProductDetail';
import Cart from './pages/cart/Cart';
import Checkout from './pages/checkout/Checkout';
import Orders from './pages/orders/Orders';
import OrderDetail from './pages/orders/OrderDetail';

// Protected Route Component
import ProtectedRoute from './components/common/ProtectedRoute';

// 404 Page
import NotFound from './pages/NotFound';

function App() {
  return (
    <div className="App">
      <Router>
        <AuthProvider>
          <CartProvider>
            {/* Toast Notifications */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  style: {
                    background: '#10B981',
                  },
                },
                error: {
                  style: {
                    background: '#EF4444',
                  },
                },
              }}
            />

            {/* Application Routes */}
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Layout />}>
                {/* Home Page */}
                <Route index element={<Home />} />

                {/* Authentication Routes */}
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />

                {/* Product Routes */}
                <Route path="products" element={<Products />} />
                <Route path="products/:id" element={<ProductDetail />} />

                {/* Shopping Cart */}
                <Route path="cart" element={<Cart />} />

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />}>
                  <Route path="profile" element={<Profile />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="orders" element={<Orders />} />
                  <Route path="orders/:id" element={<OrderDetail />} />
                </Route>

                {/* Redirect legacy routes */}
                <Route path="shop" element={<Navigate to="/products" replace />} />
                <Route path="my-orders" element={<Navigate to="/orders" replace />} />

                {/* 404 Page */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </Router>
    </div>
  );
}

export default App;