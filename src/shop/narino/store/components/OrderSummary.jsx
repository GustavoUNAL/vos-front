import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { COUPON_CODE, formatCOP, FREE_SHIPPING_FROM } from '../lib/catalog';
import { useCart } from '../context/CartContext';

export function OrderSummary() {
  const { lines, subtotal, discount, shipping, total, coupon, applyCoupon } = useCart();
  const onCheckout = useLocation().pathname === '/pago';
  const [draft, setDraft] = useState(coupon || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const remaining = Math.max(0, FREE_SHIPPING_FROM - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_FROM) * 100));

  function onApply(event) {
    event.preventDefault();
    const result = applyCoupon(draft);
    setError(result.ok ? '' : result.message);
    setMessage(result.ok && draft.trim() ? result.message : '');
  }

  return (
    <aside className="summary">
      <h2>Resumen</h2>
      {subtotal > 0 && (
        <div className="ship-meter">
          <div className="ship-meter__bar" style={{ '--progress': `${progress}%` }} />
          <p>
            {remaining === 0
              ? 'Este pedido tiene envío gratis.'
              : `Te faltan ${formatCOP(remaining)} para el envío gratis.`}
          </p>
        </div>
      )}
      <ul className="summary__lines">
        {lines.map((line) => (
          <li key={`${line.productId}-${line.variantId}`}>
            <span>{line.qty} × {line.product.name}</span>
            <strong>{formatCOP(line.total)}</strong>
          </li>
        ))}
      </ul>
      <form className="coupon" onSubmit={onApply}>
        <label htmlFor="cupon">Cupón</label>
        <div>
          <input id="cupon" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={COUPON_CODE} />
          <button className="btn btn--ghost" type="submit">Aplicar</button>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        {message && <p className="note" role="status">{message}</p>}
      </form>
      <dl className="totals">
        <div><dt>Subtotal</dt><dd>{formatCOP(subtotal)}</dd></div>
        <div><dt>Descuento</dt><dd>{discount ? `−${formatCOP(discount)}` : formatCOP(0)}</dd></div>
        <div><dt>Envío</dt><dd>{shipping === 0 ? 'Gratis' : formatCOP(shipping)}</dd></div>
        <div className="totals__grand"><dt>Total</dt><dd>{formatCOP(total)}</dd></div>
      </dl>
      {coupon && (
        <button type="button" className="text-btn" onClick={() => { applyCoupon(''); setDraft(''); setMessage(''); }}>
          Quitar cupón {coupon}
        </button>
      )}
      {!onCheckout && <Link className="btn btn--full" to="/pago">Continuar el pedido</Link>}
    </aside>
  );
}
