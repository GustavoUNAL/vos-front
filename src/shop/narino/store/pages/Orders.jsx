import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatCOP, vosShopBridge } from '../lib/catalog';
import { downloadReceipt } from '../lib/receipt';
import { useCart } from '../context/CartContext';

export function Orders() {
  const { orders } = useCart();

  useEffect(() => {
    document.title = 'Pedidos · Café mi Nariño Bonito';
  }, []);

  return (
    <div className="container page">
      <header className="page__head">
        <p className="eyebrow">Mis pedidos</p>
        <h1>{vosShopBridge() ? 'Pedidos de este navegador' : 'Pedidos en este navegador'}</h1>
        <p className="muted">
          {vosShopBridge()
            ? 'La copia de este equipo sirve para volver a ver el recibo. El pedido también quedó en la tienda. El cobro se confirma al entregar.'
            : 'Se guardan en este equipo. No hay una cuenta ni un cobro en línea.'}
        </p>
      </header>
      {orders.length === 0 ? (
        <div className="empty">
          <p>Todavía no hay pedidos guardados aquí.</p>
          <Link className="btn" to="/tienda">Armar un pedido</Link>
        </div>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id}>
              <div>
                <strong>{order.id}</strong>
                <p className="muted">
                  {new Date(order.createdAt).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}
                  {' · '}
                  {order.items.reduce((sum, item) => sum + item.qty, 0)} productos
                </p>
              </div>
              <strong>{formatCOP(order.total)}</strong>
              <div className="order-list__actions">
                <button type="button" className="btn btn--ghost" onClick={() => downloadReceipt(order)}>Descargar recibo</button>
                <Link className="btn btn--ghost" to={`/pedido/${order.id}`}>Ver</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
