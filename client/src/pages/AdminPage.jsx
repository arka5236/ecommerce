import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function AdminPage({ onProductsChanged }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({ name: "", slug: "", description: "", priceCents: 2999, stockQty: 10, imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600" });

  const load = async () => {
    const [p, o] = await Promise.all([api.get("/products?limit=50"), api.get("/orders")]);
    setProducts(p.data.items);
    setOrders(o.data);
  };

  useEffect(() => { load(); }, []);

  const createProduct = async (e) => {
    e.preventDefault();
    await api.post("/products", form);
    setForm({ ...form, name: "", slug: "" });
    await load();
    onProductsChanged();
  };

  const updateStock = async (id, stockQty) => {
    await api.patch(`/products/${id}`, { stockQty: Number(stockQty) });
    await load();
    onProductsChanged();
  };

  const updateOrderStatus = async (id, status) => {
    await api.patch(`/orders/${id}/status`, { status });
    await load();
  };

  return (
    <div className="space-y-8">
      <form onSubmit={createProduct} className="bg-white p-5 rounded-xl border space-y-3">
        <h2 className="text-lg font-bold">Add New Product</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Product Name" className="border p-2 rounded" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} />
          <input required placeholder="Slug" className="border p-2 rounded" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <input required type="number" placeholder="Price (cents)" className="border p-2 rounded" value={form.priceCents} onChange={(e) => setForm({ ...form, priceCents: e.target.value })} />
          <input required type="number" placeholder="Stock Qty" className="border p-2 rounded" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} />
          <input placeholder="Image URL" className="border p-2 rounded md:col-span-2" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
        </div>
        <textarea placeholder="Description" className="w-full border p-2 rounded" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium">Create Product</button>
      </form>

      <div className="bg-white p-5 rounded-xl border">
        <h2 className="text-lg font-bold mb-3">Inventory Management</h2>
        <div className="divide-y">
          {products.map((p) => (
            <div key={p.id} className="py-2 flex justify-between items-center text-sm">
              <span>{p.name} (${(p.price_cents / 100).toFixed(2)})</span>
              <div className="flex items-center gap-2">
                <span>Stock:</span>
                <input type="number" defaultValue={p.stock_qty} onBlur={(e) => updateStock(p.id, e.target.value)} className="w-20 border p-1 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border">
        <h2 className="text-lg font-bold mb-3">Customer Orders</h2>
        <div className="divide-y">
          {orders.map((o) => (
            <div key={o.id} className="py-2 flex justify-between items-center text-sm">
              <div>
                <p className="font-medium">{o.customer_email} — ${(o.total_cents / 100).toFixed(2)}</p>
                <p className="text-xs text-slate-500">{o.id}</p>
              </div>
              <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} className="border p-1 rounded">
                {["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
/*
''@ | Set-Content -Path client\src\App.jsx -Encoding UTF8

@'
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { AuthProvider } from "./context/AuthContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
'@ | Set-Content -Path client\src\main.jsx -Encoding UTF8

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchProducts = async () => {
    const { data } = await api.get("/products", { params: { search: debouncedSearch, category, sort } });
    setProducts(data.items);
  };

  const fetchCart = async () => {
    if (!user) return setCart([]);
    const { data } = await api.get("/cart");
    setCart(data);
  };

  useEffect(() => { api.get("/products/categories").then((r) => setCategories(r.data)); }, []);
  useEffect(() => { fetchProducts(); }, [debouncedSearch, category, sort]);
  useEffect(() => { fetchCart(); }, [user]);

  const handleAddToCart = async (productId) => {
    if (!user) return setView("auth");
    await api.post("/cart", { productId, quantity: 1 });
    await fetchCart();
    setCartOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (authMode === "login") await login(authForm.email, authForm.password);
      else await register(authForm.fullName, authForm.email, authForm.password);
      setView("shop");
    } catch (err) {
      setAuthError(err.response?.data?.error || "Authentication failed");
    }
  };

  const loadMyOrders = async () => {
    const { data } = await api.get("/orders/my");
    setMyOrders(data);
    setView("orders");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button onClick={() => setView("shop")} className="text-xl font-bold text-indigo-600">NovaStore</button>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <button onClick={loadMyOrders} className="text-sm flex items-center gap-1 hover:text-indigo-600"><Package size={16} /> Orders</button>
                {user.role === "ADMIN" && (
                  <button onClick={() => setView("admin")} className="text-sm flex items-center gap-1 text-amber-700 font-medium"><Shield size={16} /> Admin</button>
                )}
                <button onClick={() => setCartOpen(true)} className="relative p-2 hover:bg-slate-100 rounded-lg">
                  <ShoppingCart size={20} />
                  {cart.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {cart.reduce((s, i) => s + i.quantity, 0)}
                    </span>
                  )}
                </button>
                <button onClick={logout} title="Logout" className="p-2 text-slate-500 hover:text-red-600"><LogOut size={18} /></button>
              </>
            ) : (
              <button onClick={() => setView("auth")} className="px-4 py-1.5 bg-indigo-600 text-white text-sm rounded-lg font-medium">Sign In</button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {view === "auth" && (
          <div className="max-w-sm mx-auto bg-white p-6 rounded-xl border shadow-sm">
            <h2 className="text-xl font-bold mb-4">{authMode === "login" ? "Sign In" : "Create Account"}</h2>
            {authError && <p className="text-red-600 text-sm mb-3">{authError}</p>}
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "register" && (
                <input required placeholder="Full Name" className="w-full border p-2 rounded" value={authForm.fullName} onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })} />
              )}
              <input required type="email" placeholder="Email" className="w-full border p-2 rounded" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
              <input required type="password" placeholder="Password (min 8 chars)" className="w-full border p-2 rounded" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
              <button className="w-full py-2 bg-indigo-600 text-white rounded-lg font-medium">{authMode === "login" ? "Login" : "Register"}</button>
            </form>
            <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")} className="mt-3 text-xs text-indigo-600">
              {authMode === "login" ? "Need an account? Register" : "Already have an account? Login"}
            </button>
          </div>
        )}

        {view === "shop" && (
          <>
            <div className="flex flex-wrap gap-3 mb-6">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input placeholder="Search products..." className="w-full pl-10 pr-3 py-2 bg-white border rounded-lg" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-white border rounded-lg px-3 py-2">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-white border rounded-lg px-3 py-2">
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((p) => (
                <div key={p.id} className="bg-white rounded-xl border overflow-hidden flex flex-col">
                  <img loading="lazy" src={p.image_url} alt={p.name} className="h-48 w-full object-cover" />
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-xs text-indigo-600 font-medium">{p.category_name}</span>
                    <h3 className="font-bold mt-1">{p.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 flex-1">{p.description}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="font-bold text-lg">${(p.price_cents / 100).toFixed(2)}</span>
                      <button
                        disabled={p.stock_qty === 0}
                        onClick={() => handleAddToCart(p.id)}
                        className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:bg-slate-300"
                      >
                        {p.stock_qty > 0 ? "Add to Cart" : "Out of Stock"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {view === "orders" && (
          <div className="bg-white p-6 rounded-xl border space-y-3">
            <h2 className="text-xl font-bold">My Orders</h2>
            {myOrders.length === 0 && <p className="text-sm text-slate-500">No orders yet.</p>}
            {myOrders.map((o) => (
              <div key={o.id} className="border p-3 rounded-lg flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium">Order #{o.id.slice(0, 8)}</p>
                  <p className="text-xs text-slate-500">{new Date(o.created_at).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium text-xs">{o.status}</span>
                  <p className="font-bold mt-1">${(o.total_cents / 100).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {view === "admin" && user?.role === "ADMIN" && <AdminPage onProductsChanged={fetchProducts} />}
      </main>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={async (id, q) => { await api.patch(`/cart/${id}`, { quantity: q }); fetchCart(); }}
        onRemove={async (id) => { await api.delete(`/cart/${id}`); fetchCart(); }}
        onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={() => { fetchCart(); fetchProducts(); }}
      />
    </div>
  );
}
'@ | Set-Content -Path client\src\App.jsx -Encoding UTF8

@'
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { AuthProvider } from "./context/AuthContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
'@ | Set-Content -Path client\src\main.jsx -Encoding UTF8
*/