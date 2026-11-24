import { useEffect } from 'react';
import { formatCOP, FREE_SHIPPING_FROM, SHIPPING_FLAT, STORE, vosShopBridge } from '../lib/catalog';

const items = [
  {
    q: '¿Cuál es el café?',
    a: 'Hay cuatro bolsas de 250 g, tostadas y molidas, a $35.000: Bourbon Rosado, Caturra, Castillo y Típica. El Bourbon Rosado es el de la Finca San Sebastián, en la vereda La Arboleda, Buesaco.',
  },
  {
    q: '¿Qué se puede afirmar del sabor?',
    a: 'Del Bourbon Rosado, lo que está escrito en su bolsa: aroma intenso, sabor equilibrado y pureza del 100%, sin aditivos ni conservantes. De Caturra, Castillo y Típica decimos la variedad, el origen nariñense y que van tostadas y molidas. No publicamos puntajes ni notas de cata.',
  },
  {
    q: '¿El pedido ya cobra la tarjeta?',
    a: 'pago',
  },
  {
    q: '¿Cuánto cuesta el envío?',
    a: `El envío cuesta ${formatCOP(SHIPPING_FLAT)}. Si el café suma ${formatCOP(FREE_SHIPPING_FROM)} o más, antes del cupón, el envío queda en cero. Todavía no hay una transportadora ni un número de guía.`,
  },
  {
    q: '¿Dónde están?',
    a: `El café es de ${STORE.finca}, a una altura aproximada de ${STORE.altitude} La casa está en ${STORE.address}. WhatsApp: ${STORE.phoneDisplay}.`,
  },
];

export function Faq() {
  useEffect(() => {
    document.title = 'Preguntas frecuentes · Mi Nariño Bonito';
  }, []);

  const connected = Boolean(vosShopBridge());

  return (
    <div className="container page prose">
      <p className="eyebrow">Ayuda</p>
      <h1>Preguntas frecuentes</h1>
      {items.map((item) => (
        <section key={item.q}>
          <h2>{item.q}</h2>
          <p>
            {item.a === 'pago'
              ? (connected
                ? 'No se cobra la tarjeta en la página. El pedido queda en la tienda y el cobro se confirma al entregar. También se puede consultar por WhatsApp.'
                : 'No. El pedido queda guardado en este navegador. El cobro en línea se conectará cuando haya una pasarela. Mientras tanto se puede consultar por WhatsApp.')
              : item.a}
          </p>
        </section>
      ))}
    </div>
  );
}
