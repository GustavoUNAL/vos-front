import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { STORE } from '../lib/catalog';

export function Historia() {
  useEffect(() => {
    document.title = 'Nuestra historia · Mi Nariño Bonito';
  }, []);

  return (
    <div className="container page prose">
      <p className="eyebrow">{STORE.slogan}</p>
      <h1>La montaña, en una bolsa de 250 g</h1>
      <p>
        Mi Nariño Bonito nace para que el café de La Arboleda llegue a la mesa con el nombre de su tierra.
        El café que nombra la finca es el Bourbon Rosado. Con él viajan Caturra, Castillo y Típica, cada una en su bolsa.
      </p>
      <p>
        El empaque reúne lo que queremos que se vea antes de abrir la bolsa: las montañas de Nariño,
        la casa de la finca, el camino de la vereda, las ramas y las cerezas. El vehículo del paisaje
        forma parte de esa escena, la del trabajo que sale del lote.
      </p>
      <p>
        Las cuatro llegan tostadas y molidas, en bolsa de 250 g. El Bourbon Rosado es el que trae escrita
        la finca, la altura y la pureza del empaque. Las otras tres comparten el paisaje y el mismo precio.
      </p>
      <div className="hero__actions">
        <Link className="btn" to="/producto/bourbon-rosado">Ver la bolsa</Link>
        <Link className="btn btn--ghost" to="/contacto">Contacto</Link>
      </div>
    </div>
  );
}
