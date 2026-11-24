import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatCOP, STORE, whatsAppLink } from '../lib/catalog';
import { downloadReceipt } from '../lib/receipt';
import { useCart } from '../context/CartContext';
import { CheckoutSteps } from '../components/CheckoutSteps';

export function OrderPage() {
  const { id } = useParams();
  const { orders } = useCart();
  const order = orders.find((item) => item.id === id);

  useEffect(() => {
    document.title = order ? `Recibo ${order.id}` : 'Pedido · Café mi Nariño Bonito';
  }, [order]);

  if (!order) {
    return (
      <div className="container page empty">
        <h1>No está ese pedido en este navegador</h1>
        <Link className="btn" to="/pedidos">Ver mis pedidos</Link>
      </div>
    );
  }

  const when = new Date(order.createdAt).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  const waText = [
    `Hola, soy ${order.customer.name}.`,
    `Quiero consultar el pedido ${order.id}.`,
    ...order.items.map((item) => `${item.qty} x ${item.name} (${item.label})`),
    `Total ${formatCOP(order.total)}.`,
    order.vos ? 'El cobro se confirma al entregar.' : 'El pago sigue pendiente.',
  ].join('\n');

  return (
    <div className="container page">
      <div className="no-print">
        <CheckoutSteps current={2} />
      </div>
      <article className="receipt">
        <p className="eyebrow">Pedido recibido</p>
        <h1>Gracias, {order.customer.name.split(' ')[0]}</h1>
        <p className="lead">
          {order.vos
            ? `El pedido ${order.id} quedó en la tienda de Café Mi Nariño Bonito. El cobro se confirma al entregar.`
            : `El pedido ${order.id} quedó en este navegador. Todavía no hay un cobro: la pasarela no está conectada.`}
        </p>
        <dl className="specs">
          <div><dt>Número</dt><dd>{order.id}</dd></div>
          <div><dt>Fecha</dt><dd>{when}</dd></div>
          <div><dt>Pago</dt><dd>{order.vos ? 'Cobro al entregar' : (order.payment?.brand ? `${order.payment.brand} ···· ${order.payment.last4}` : 'Pendiente de pasarela')}</dd></div>
          <div><dt>Entrega</dt><dd>{order.customer.address}, {order.customer.city}, {order.customer.department}</dd></div>
        </dl>
        <ul className="summary__lines">
          {order.items.map((item) => (
            <li key={`${item.productId}-${item.variantId}`}>
              <span>{item.qty} × {item.name}<small>{item.label}</small></span>
              <strong>{formatCOP(item.unit * item.qty)}</strong>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>Subtotal</dt><dd>{formatCOP(order.subtotal)}</dd></div>
          <div><dt>Descuento</dt><dd>{order.discount ? `−${formatCOP(order.discount)}` : formatCOP(0)}</dd></div>
          <div><dt>Envío</dt><dd>{order.shipping === 0 ? 'Gratis' : formatCOP(order.shipping)}</dd></div>
          <div className="totals__grand"><dt>Total</dt><dd>{formatCOP(order.total)}</dd></div>
        </dl>
        {order.customer.notes && <p className="note">Nota: {order.customer.notes}</p>}
        {order.coupon?.pending && <p className="note">Cupón {order.coupon.code} anotado para la caja.</p>}
        {order.paymentInstructions && <p className="note">{order.paymentInstructions}</p>}
        <p className="muted">
          {order.vos
            ? 'Puedes descargar el comprobante. El pedido también aparece en el punto de venta.'
            : 'Puedes descargar el comprobante. El cobro se activará cuando haya una pasarela conectada.'}
        </p>
      </article>
      <div className="hero__actions no-print">
        <button type="button" className="btn" onClick={() => downloadReceipt(order)}>Descargar comprobante</button>
        <a className="btn btn--ghost" href={whatsAppLink(waText)} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>
        <button type="button" className="btn btn--ghost" onClick={() => window.print()}>Imprimir</button>
        <Link className="btn btn--ghost" to="/tienda">Seguir comprando</Link>
        <Link className="btn btn--ghost" to="/pedidos">Ver todos los pedidos</Link>
      </div>
    </div>
  );
}
