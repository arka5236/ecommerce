import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { api } from "./api/client";
import "./App.css";

const previewProducts = [
  {
    id: "preview-headphones",
    name: "Studio Wireless Headphones",
    category_name: "Electronics",
    description: "Rich, balanced sound. All-day comfort.",
    price_cents: 8999,
    stock_qty: 25,
    image_url:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
    badge: "Bestseller",
    tone: "sand",
  },
  {
    id: "preview-keyboard",
    name: "The Everyday Keyboard",
    category_name: "Electronics",
    description: "A satisfying click for your best ideas.",
    price_cents: 11999,
    stock_qty: 15,
    image_url:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=85",
    badge: "Staff pick",
    tone: "blue",
  },
  {
    id: "preview-hoodie",
    name: "Weekend Cotton Hoodie",
    category_name: "Apparel",
    description: "Soft, heavyweight cotton. Made to live in.",
    price_cents: 4499,
    stock_qty: 40,
    image_url:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
    badge: "New",
    tone: "rose",
  },
  {
    id: "preview-backpack",
    name: "City Daypack",
    category_name: "Accessories",
    description: "Thoughtful storage for wherever today goes.",
    price_cents: 7499,
    stock_qty: 18,
    image_url:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85",
    badge: "",
    tone: "green",
  },
];

const formatPrice = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);

function App() {
  const [products, setProducts] = useState(previewProducts);
  const [usingPreview, setUsingPreview] = useState(true);
  const [catalogNotice, setCatalogNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .get("/products", { params: { limit: 50 } })
      .then(({ data }) => {
        if (!active) return;
        if (!Array.isArray(data.items)) {
          throw new Error("The product service returned an unexpected response.");
        }
        setProducts(data.items);
        setUsingPreview(false);
        setCatalogNotice("");
      })
      .catch((error) => {
        if (!active) return;
        setCatalogNotice(
          error.message === "The product service returned an unexpected response."
            ? error.message
            : "Showing a preview catalog. Start the API and database to load live products.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category_name).filter(Boolean))],
    [products],
  );

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = category === "All" || product.category_name === category;
      const matchesSearch =
        !normalizedSearch ||
        `${product.name} ${product.description ?? ""} ${product.category_name ?? ""}`
          .toLowerCase()
          .includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });

    if (sort === "price-low") {
      return [...filtered].sort((a, b) => a.price_cents - b.price_cents);
    }
    if (sort === "price-high") {
      return [...filtered].sort((a, b) => b.price_cents - a.price_cents);
    }
    return filtered;
  }, [products, search, category, sort]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce(
    (total, item) => total + item.product.price_cents * item.quantity,
    0,
  );

  const addToCart = (product) => {
    setCart((items) => {
      const existing = items.find((item) => item.product.id === product.id);
      if (existing) {
        return items.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...items, { product, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const changeQuantity = (productId, change) => {
    setCart((items) =>
      items
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + change }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const scrollToProducts = () => {
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  return (
    <div className="store">
      <div className="announcement">
        <Sparkles size={14} aria-hidden="true" />
        <span>A little something good, delivered free on orders over $75</span>
      </div>

      <header className="site-header">
        <button
          className="icon-button mobile-menu-button"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <a className="wordmark" href="#top" aria-label="Goodside home">
          goodside<span>.</span>
        </a>
        <nav className={`main-nav${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
          <a href="#shop" onClick={() => setMenuOpen(false)}>Shop all</a>
          <a href="#story" onClick={() => setMenuOpen(false)}>Our story</a>
          <a href="#good-things" onClick={() => setMenuOpen(false)}>The good stuff</a>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button search-shortcut"
            type="button"
            aria-label="Search products"
            onClick={() => {
              scrollToProducts();
              window.setTimeout(() => document.getElementById("product-search")?.focus(), 350);
            }}
          >
            <Search size={20} />
          </button>
          <button
            className="bag-button"
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Shopping bag, ${cartCount} items`}
          >
            <ShoppingBag size={19} />
            <span>Bag</span>
            <span className="bag-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> Good things, thoughtfully found</span>
            <h1>Find your<br />everyday <em>good.</em></h1>
            <p>
              Considered essentials for the way you live, work, and unwind.
              A little better by design.
            </p>
            <button className="primary-button" type="button" onClick={scrollToProducts}>
              Find your new favorite <ArrowRight size={17} />
            </button>
            <div className="hero-note">
              <span className="avatar-stack" aria-hidden="true">
                <span>J</span><span>M</span><span>A</span>
              </span>
              <span>Loved by good people, everywhere.</span>
            </div>
          </div>
          <div className="hero-art" role="img" aria-label="A thoughtfully curated collection of everyday essentials">
            <div className="hero-art-label"><span>THE GOOD EDIT</span><span>NO. 01 — EVERYDAY</span></div>
            <div className="hero-sticker"><span>made for</span><strong>your<br />everyday</strong><Heart size={17} fill="currentColor" /></div>
          </div>
          <div className="hero-bottom">
            <span>GOOD DESIGN. GOOD FEELING.</span>
            <button type="button" onClick={scrollToProducts}>SCROLL TO EXPLORE <ArrowDown size={14} /></button>
          </div>
        </section>

        <section className="benefit-strip" id="good-things" aria-label="Our promises">
          <div><Truck size={20} /><span>Free shipping over $75</span></div>
          <div><Check size={20} /><span>Thoughtfully picked</span></div>
          <div><Heart size={20} /><span>Good things, no fuss</span></div>
        </section>

        <section className="shop-section" id="shop">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A few things we love</span>
              <h2>Meet your new <em>favorites.</em></h2>
            </div>
            <p>Useful, lovely, and ready to make your day.</p>
          </div>

          {catalogNotice && (
            <div className="catalog-notice" role="status">
              <span>{catalogNotice}</span>
              <button
                type="button"
                onClick={() => {
                  api.get("/products", { params: { limit: 50 } }).then(({ data }) => {
                    if (!Array.isArray(data.items)) {
                      throw new Error("The product service returned an unexpected response.");
                    }
                    setProducts(data.items);
                    setUsingPreview(false);
                    setCatalogNotice("");
                  }).catch((error) => {
                    setCatalogNotice(error.message);
                  });
                }}
              >
                Try again
              </button>
            </div>
          )}

          <div className="shop-toolbar">
            <div className="category-list" aria-label="Filter by category">
              {categories.map((item) => (
                <button
                  className={`category-chip${category === item ? " is-active" : ""}`}
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="shop-tools">
              <label className="search-field">
                <Search size={17} />
                <input
                  id="product-search"
                  type="search"
                  placeholder="Find something..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>

          {usingPreview && !catalogNotice && (
            <p className="catalog-caption">Preview collection</p>
          )}

          {visibleProducts.length ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => (
                <article className="product-card" key={product.id}>
                  <div className={`product-image ${product.tone ?? `tone-${index % 4}`}`}>
                    {product.badge && <span className="product-badge">{product.badge}</span>}
                    <button className="favorite-button" type="button" aria-label={`Save ${product.name}`}>
                      <Heart size={18} />
                    </button>
                    <img src={product.image_url} alt={product.name} loading="lazy" />
                    <button
                      className="quick-add"
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock_qty === 0}
                    >
                      {product.stock_qty === 0 ? "Out of stock" : "Add to bag"}
                      {product.stock_qty !== 0 && <Plus size={16} />}
                    </button>
                  </div>
                  <div className="product-details">
                    <div>
                      <span className="product-category">{product.category_name || "Good finds"}</span>
                      <h3>{product.name}</h3>
                    </div>
                    <span className="product-price">{formatPrice(product.price_cents)}</span>
                    <p>{product.description}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <Search size={25} />
              <h3>Nothing found just yet.</h3>
              <p>Try a different search or category.</p>
              <button type="button" onClick={() => { setSearch(""); setCategory("All"); }}>
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="story-section" id="story">
          <div className="story-image" role="img" aria-label="A calm, sunny home interior" />
          <div className="story-copy">
            <span className="eyebrow">A little more intentional</span>
            <h2>Less noise.<br /><em>More good.</em></h2>
            <p>
              We believe the things you use every day should feel a little
              special. So we look for the useful, the lasting, and the
              quietly delightful — and bring them together in one happy place.
            </p>
            <button className="text-button" type="button" onClick={scrollToProducts}>
              Explore the collection <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark footer-wordmark" href="#top">goodside<span>.</span></a>
        <p>Good things for the everyday.</p>
        <span>© 2025 Goodside Supply Co.</span>
      </footer>

      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside
            className="cart-drawer"
            aria-label="Shopping bag"
            aria-modal="true"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-header">
              <div><span className="eyebrow">Your good finds</span><h2>Your bag <span>({cartCount})</span></h2></div>
              <button className="icon-button" type="button" aria-label="Close bag" onClick={() => setCartOpen(false)}><X size={21} /></button>
            </div>
            {cart.length ? (
              <>
                <div className="cart-items">
                  {cart.map(({ product, quantity }) => (
                    <div className="cart-item" key={product.id}>
                      <img src={product.image_url} alt="" />
                      <div className="cart-item-info">
                        <strong>{product.name}</strong>
                        <span>{formatPrice(product.price_cents)}</span>
                        <div className="quantity-control">
                          <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(product.id, -1)}><Minus size={13} /></button>
                          <span>{quantity}</span>
                          <button type="button" aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(product.id, 1)}><Plus size={13} /></button>
                        </div>
                      </div>
                      <span className="cart-item-total">{formatPrice(product.price_cents * quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>Subtotal</span><strong>{formatPrice(cartTotal)}</strong></div>
                  <p>This preview bag is saved in this page only. Checkout is not connected yet.</p>
                  <button type="button" className="primary-button" onClick={() => setCartOpen(false)}>
                    Keep browsing <ArrowRight size={17} />
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={31} />
                <h3>Your bag is taking a little break.</h3>
                <p>Find something good to bring home.</p>
                <button className="primary-button" type="button" onClick={() => { setCartOpen(false); scrollToProducts(); }}>
                  Explore the collection <ArrowRight size={17} />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
