import React from 'react';
import { useCart } from '../../contexts/CartContext';

function Cart() {
  const { items, total, itemCount } = useCart();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

        {itemCount === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Your cart is empty.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-lg">Items in cart: {itemCount}</p>
            <p className="text-lg font-bold">Total: ${total.toFixed(2)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;