import { useEffect } from 'react';
import { vosShopBridge } from '../lib/catalog';

export function Privacidad() {
  useEffect(() => {
    document.title = 'Privacidad · Mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">Datos</p>
      <h1>Privacidad</h1>
      <p>
        {vosShopBridge()
          ? 'El pedido (nombre, celular, correo, dirección y productos) se registra en la tienda de Café Mi Nariño Bonito para prepararlo y entregarlo. El carrito de este navegador es una copia local.'
          : 'El carrito, los pedidos y el correo de la comunidad se guardan en este navegador. No hay una cuenta ni un servidor que reciba esos datos.'}
      </p>
      <p>
        Si escribes por WhatsApp, la conversación queda en WhatsApp, con el número de la bolsa.
        {vosShopBridge()
          ? ' No pedimos datos de tarjeta: el cobro se confirma al entregar.'
          : ' No pedimos datos de tarjeta: el cobro en línea todavía no está conectado.'}
      </p>
    </div>
  );
}
