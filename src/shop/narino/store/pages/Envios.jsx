import { useEffect } from 'react';
import { formatCOP, FREE_SHIPPING_FROM, SHIPPING_FLAT, STORE, whatsAppLink } from '../lib/catalog';

export function Envios() {
  useEffect(() => {
    document.title = 'Envíos y devoluciones · Mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">Pedido</p>
      <h1>Envíos y devoluciones</h1>
      <p>
        El envío cuesta {formatCOP(SHIPPING_FLAT)}. Si el café suma {formatCOP(FREE_SHIPPING_FROM)} o más,
        antes del cupón, el envío queda en cero. El carrito usa esa misma regla.
      </p>
      <p>
        La dirección queda en el pedido. Todavía no hay una transportadora conectada ni un número de guía.
      </p>
      <p>
        Si el café llega mal o quieres cambiar el pedido, escribe al {STORE.phoneDisplay}, en {STORE.address}.
      </p>
      <a className="btn" href={whatsAppLink('Hola, tengo una pregunta sobre un envío o un cambio.')} target="_blank" rel="noreferrer">
        Escribir por WhatsApp
      </a>
    </div>
  );
}
