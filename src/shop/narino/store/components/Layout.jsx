import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { formatCOP, SHOP_CATEGORIES, STORE, vosShopBridge, whatsAppLink } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductArt } from './ProductArt';
import {
  IconCart,
  IconClose,
  IconMenu,
  IconMinus,
  IconPlus,
  IconSearch,
  IconUser,
  IconWhatsApp,
} from './Icons';

const NAV = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/tienda', label: 'Comprar café' },
  { to: '/origen', label: 'Nuestro origen' },
  { to: '/historia', label: 'Nuestra historia' },
  { to: '/contacto', label: 'Contacto' },
];

export function Layout() {
  const {
    lines,
    count,
    subtotal,
    drawerOpen,
    setDrawerOpen,
    setQty,
    removeItem,
    toast,
    setToast,
  } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setDrawerOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname, location.search, setDrawerOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen || drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen, drawerOpen]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDrawerOpen]);

  function onSearch(event) {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/tienda?q=${encodeURIComponent(term)}` : '/tienda');
  }

  return (
    <div className="shell">
      <a className="skip" href="#contenido">Ir al contenido</a>
      <div className="topbar">
        <p className="announce">{STORE.announcement}</p>
        <header className="header">
          <div className="container header__row">
            <button type="button" className="icon-btn menu-toggle" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
              <IconMenu />
            </button>
            <Link to="/" className="logo" aria-label="Mi Nariño Bonito, inicio">
              <span>Café</span>
              <strong>mi Nariño</strong>
              <em>Bonito</em>
            </Link>
            <nav className="nav" aria-label="Principal">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`}>{item.label}</NavLink>
              ))}
            </nav>
            <div className="search-slot">
              <button type="button" className="icon-btn" aria-label="Buscar" aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}>
                <IconSearch />
              </button>
              {searchOpen && (
                <form className="search search--pop" onSubmit={onSearch}>
                  <label className="sr-only" htmlFor="buscar">Buscar</label>
                  <input
                    id="buscar"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar café"
                    autoFocus
                  />
                </form>
              )}
            </div>
            <div className="header__tools">
              <Link to="/pedidos" className="icon-btn" aria-label="Mis pedidos">
                <IconUser />
              </Link>
              <button type="button" className="icon-btn cart-btn" aria-label="Abrir carrito" onClick={() => setDrawerOpen(true)}>
                <IconCart />
                {count > 0 && <span className="count">{count}</span>}
              </button>
            </div>
          </div>
        </header>
      </div>

      <main id="contenido">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer__grid">
          <div>
            <p className="logo logo--footer">
              <span>Café</span>
              <strong>mi Nariño</strong>
              <em>Bonito</em>
            </p>
            <p className="muted">{STORE.slogan}. {STORE.about}</p>
          </div>
          <div>
            <p className="footer__title">Navegación</p>
            {NAV.map((item) => <Link key={item.to} to={item.to}>{item.label}</Link>)}
          </div>
          <div>
            <p className="footer__title">Café</p>
            {SHOP_CATEGORIES.map((item) => (
              <Link key={item.id} to={`/tienda?linea=${item.id}`}>{item.label}</Link>
            ))}
          </div>
          <div>
            <p className="footer__title">Contacto</p>
            <p>{STORE.address}</p>
            <a href={whatsAppLink('Hola, quiero saber de Mi Nariño Bonito')} target="_blank" rel="noreferrer">WhatsApp {STORE.phoneDisplay}</a>
            <p className="footer__title">Casa</p>
            <Link to="/preguntas">Preguntas frecuentes</Link>
            <Link to="/privacidad">Privacidad</Link>
            <Link to="/terminos">Términos</Link>
            <Link to="/envios">Envíos y devoluciones</Link>
          </div>
        </div>
        <div className="container footer__base">
          <p>© {new Date().getFullYear()} {STORE.brand} · Nariño, Colombia</p>
          <p>
            {vosShopBridge()
              ? 'Precios en pesos colombianos. El pedido entra a la tienda y el cobro se confirma al entregar.'
              : 'Precios en pesos colombianos. El cobro en línea todavía no está conectado.'}
          </p>
        </div>
      </footer>

      {menuOpen && (
        <div className="sheet">
          <button type="button" className="sheet__backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
          <div className="sheet__panel" role="dialog" aria-modal="true" aria-label="Menú">
            <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => setMenuOpen(false)}>
              <IconClose />
            </button>
            <form className="search" onSubmit={onSearch}>
              <label className="sr-only" htmlFor="buscar-movil">Buscar</label>
              <input id="buscar-movil" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar" />
            </form>
            {NAV.map((item) => <Link key={item.to} to={item.to}>{item.label}</Link>)}
            {SHOP_CATEGORIES.map((item) => <Link key={item.id} to={`/tienda?linea=${item.id}`}>{item.label}</Link>)}
            <Link to="/pedidos">Mis pedidos</Link>
          </div>
        </div>
      )}

      {drawerOpen && (
        <div className="sheet sheet--right">
          <button type="button" className="sheet__backdrop" aria-label="Cerrar carrito" onClick={() => setDrawerOpen(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Carrito">
            <header className="drawer__head">
              <h2>Carrito</h2>
              <button type="button" className="icon-btn" aria-label="Cerrar carrito" onClick={() => setDrawerOpen(false)}>
                <IconClose />
              </button>
            </header>
            {lines.length === 0 ? (
              <div className="drawer__empty">
                <p>El carrito está vacío.</p>
                <Link className="btn" to="/tienda" onClick={() => setDrawerOpen(false)}>Ver la tienda</Link>
              </div>
            ) : (
              <>
                <ul className="drawer__list">
                  {lines.map((line) => (
                    <li key={`${line.productId}-${line.variantId}`}>
                      <Link to={`/producto/${line.productId}`} className="thumb">
                        <ProductArt product={line.product} alt="" />
                      </Link>
                      <div>
                        <Link to={`/producto/${line.productId}`}>{line.product.name}</Link>
                        <p className="muted">{line.variant.label}</p>
                        <div className="qty">
                          <button type="button" aria-label="Reducir cantidad" onClick={() => setQty(line.productId, line.variantId, line.qty - 1)}>
                            <IconMinus />
                          </button>
                          <span>{line.qty}</span>
                          <button type="button" aria-label="Aumentar cantidad" onClick={() => setQty(line.productId, line.variantId, line.qty + 1)}>
                            <IconPlus />
                          </button>
                        </div>
                        <button type="button" className="text-btn" onClick={() => removeItem(line.productId, line.variantId)}>Quitar</button>
                      </div>
                      <strong>{formatCOP(line.total)}</strong>
                    </li>
                  ))}
                </ul>
                <footer className="drawer__foot">
                  <p><span>Subtotal</span><strong>{formatCOP(subtotal)}</strong></p>
                  <p className="muted drawer__note">
                    {vosShopBridge()
                      ? 'El pedido entra a la tienda. El cobro se confirma al entregar.'
                      : 'El pedido se confirma aquí. El cobro en línea todavía no está conectado.'}
                  </p>
                  <div className="drawer__actions">
                    <Link className="btn btn--ghost" to="/carrito">Ver carrito</Link>
                    <Link className="btn" to="/pago">Continuar pedido</Link>
                  </div>
                </footer>
              </>
            )}
          </aside>
        </div>
      )}

      {toast && (
        <div className={`toast toast--${toast.type}`} role="status">
          <p>{toast.message}</p>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setToast(null)}><IconClose /></button>
        </div>
      )}

      <a
        className="whatsapp"
        href={`https://wa.me/${STORE.phoneWa}?text=${encodeURIComponent('Hola, quiero pedir café mi Nariño Bonito')}`}
        target="_blank"
        rel="noreferrer"
      >
        <IconWhatsApp />
        <span className="sr-only">Escribir por WhatsApp</span>
      </a>
    </div>
  );
}
