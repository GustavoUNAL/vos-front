import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatCOP, vosShopBridge } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductArt } from '../components/ProductArt';
import { OrderSummary } from '../components/OrderSummary';
import { CheckoutSteps } from '../components/CheckoutSteps';
import { IconMinus, IconPlus } from '../components/Icons';

export function CartPage() {
  const { lines, setQty, removeItem, clearCart } = useCart();

  useEffect(() => {
    document.title = 'Carrito · Café mi Nariño Bonito';
  }, []);

  if (lines.length === 0) {
    return (
      <div className="container page empty">
        <p className="eyebrow">Carrito</p>
        <h1>El carrito está vacío</h1>
        <p>Elige Bourbon Rosado, Caturra, Castillo o Típica. Cada bolsa es de 250 g.</p>
        <Link className="btn" to="/tienda">Ir a la tienda</Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <CheckoutSteps current={0} />
      <header className="page__head">
        <p className="eyebrow">Paso 1</p>
        <h1>Tu pedido</h1>
        <p className="muted">
          {vosShopBridge()
            ? 'Revisa la cantidad. Después dejas los datos de envío. El cobro se confirma al entregar.'
            : 'Revisa la cantidad. Después dejas los datos de envío. El cobro en línea todavía no está conectado.'}
        </p>
      </header>
      <div className="split">
        <div className="cart-list">
          {lines.map((line) => (
            <article key={`${line.productId}-${line.variantId}`} className="cart-row">
              <Link to={`/producto/${line.productId}`} className="thumb">
                <ProductArt product={line.product} alt="" />
              </Link>
              <div>
                <h2><Link to={`/producto/${line.productId}`}>{line.product.name}</Link></h2>
                <p className="muted">{line.variant.label}</p>
                <p>{formatCOP(line.unit)}</p>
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
              <strong className="cart-row__total">{formatCOP(line.total)}</strong>
            </article>
          ))}
          <button type="button" className="text-btn" onClick={clearCart}>Vaciar carrito</button>
        </div>
        <OrderSummary />
      </div>
    </div>
  );
}
