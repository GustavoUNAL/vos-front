import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { STORE } from '../lib/catalog';

export function Origen() {
  useEffect(() => {
    document.title = 'Nuestro origen · Mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">Buesaco, Nariño</p>
      <h1>De nuestras montañas nace una historia.</h1>
      <p>
        El café sale de la {STORE.finca}, a una altura aproximada de {STORE.altitude}
        En esa tierra el cultivo forma parte de la vida de las familias que siembran, cuidan y cosechan.
      </p>
      <p>
        La variedad es Bourbon Rosado. En la finca se selecciona el grano y se tuesta de forma artesanal,
        con el conocimiento de quienes trabajan el lote. Mi Nariño Bonito existe para acercar esa taza
        y dejar escrito el nombre del lugar.
      </p>
      <p>
        Lo que la bolsa del Bourbon Rosado cuenta: aroma intenso, sabor equilibrado y pureza del 100%,
        libre de aditivos y conservantes. Caturra, Castillo y Típica tienen su propio empaque
        y la misma presentación, tostadas y molidas, de 250 g. No agregamos puntajes que el empaque no nombra.
      </p>
      <div className="hero__actions">
        <Link className="btn" to="/historia">Conoce nuestra historia</Link>
        <Link className="btn btn--ghost" to="/tienda">Comprar café</Link>
      </div>
    </div>
  );
}
