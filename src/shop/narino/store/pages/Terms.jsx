import { useEffect } from 'react';
import { formatCOP, FREE_SHIPPING_FROM, SHIPPING_FLAT, STORE } from '../lib/catalog';

export function Terms() {
  useEffect(() => {
    document.title = 'Términos · Café mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">Compra</p>
      <h1>Términos de esta tienda</h1>
      <p>
        Café mi Nariño Bonito muestra el precio del Bourbon Rosado en pesos colombianos.
        El envío cuesta {formatCOP(SHIPPING_FLAT)} y queda en cero desde {formatCOP(FREE_SHIPPING_FROM)} en café, antes del cupón.
      </p>
      <p>
        El pedido se guarda en este navegador. Todavía no hay pasarela de pagos, así que confirmarlo no cobra ninguna tarjeta.
        Cuando se conecte, podrá ser Wompi, ePayco o Mercado Pago.
      </p>
      <p>
        El cupón BIENVENIDA10 descuenta 10% del valor del café. No aplica sobre el envío.
      </p>
      <p>
        Para un cambio o una pregunta del pedido, escribe al {STORE.phoneDisplay}, en {STORE.address}.
      </p>
    </div>
  );
}
