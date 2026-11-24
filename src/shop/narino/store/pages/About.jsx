import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { STORE } from '../lib/catalog';

export function About() {
  useEffect(() => {
    document.title = 'Nosotros · Café mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">Nosotros</p>
      <h1>Café mi Nariño Bonito</h1>
      <p className="lead">
        Café de origen, elaborado con granos seleccionados y tostados de forma artesanal por manos campesinas de Nariño.
      </p>
      <div className="story">
        <div>
          <h2>La finca</h2>
          <p>
            El Bourbon Rosado sale de la {STORE.finca}, a {STORE.altitude}. Es un café de aroma intenso y sabor equilibrado,
            libre de aditivos y conservantes, con pureza del 100%.
          </p>
          <p>
            La tienda vende esa bolsa: 250 g, tostada y molida.
          </p>
          <Link className="btn" to="/producto/bourbon-rosado">Probar el Bourbon Rosado</Link>
        </div>
        <img src="/images/bourbon-rosado.jpg" alt="Empaque frontal y posterior de Café mi Nariño Bonito" width="1024" height="682" />
      </div>
      <h2>Dónde estamos</h2>
      <ul className="specs">
        <li><span>Finca</span><strong>{STORE.finca}</strong></li>
        <li><span>Tienda</span><strong>{STORE.address}</strong></li>
        <li><span>WhatsApp</span><strong>{STORE.phoneDisplay}</strong></li>
      </ul>
      <p>
        <a href={`https://wa.me/${STORE.phoneWa}`} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
        {' · '}
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Calle 21 #22-33 Pasto Nariño')}`}
          target="_blank"
          rel="noreferrer"
        >
          Ver la dirección en el mapa
        </a>
      </p>
    </div>
  );
}
