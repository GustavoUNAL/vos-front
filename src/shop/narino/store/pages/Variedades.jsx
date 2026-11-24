import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatCOP, getProduct, STORE, varietyProducts } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

export function Variedades() {
  const hero = getProduct('bourbon-rosado');
  const origen = varietyProducts('origen').slice(0, 4);
  const finca = varietyProducts('finca');
  const { addItem } = useCart();

  useEffect(() => {
    document.title = 'Bourbon Rosado · Café mi Nariño Bonito';
  }, []);

  return (
    <article className="landing">
      <section className="landing-top">
        <div className="container landing-top__grid">
          <div>
            <p className="eyebrow">Café de La Arboleda</p>
            <h1>Bourbon Rosado, de la finca a la taza</h1>
            <p className="lead">
              Un solo café de Buesaco. Lo pides por origen o por una entrada de la Finca San Sebastián.
              El pago es de prueba y el recibo se descarga al terminar.
            </p>
            <p className="price price--lg">
              <strong>{formatCOP(hero.variants[0].price)}</strong>
              <span> bolsa de 250 g</span>
            </p>
            <div className="hero__actions">
              <button type="button" className="btn" onClick={() => addItem(hero.id, 'molido', 1)}>
                Quiero esta bolsa
              </button>
              <a className="btn btn--ghost" href="#finca">Ver las entradas</a>
            </div>
          </div>
          <div className="hero__media">
            <img src={hero.photo} alt="Bolsa de Café mi Nariño Bonito, Bourbon Rosado, 250 gramos" width="1024" height="682" />
          </div>
        </div>
      </section>

      <section className="facts">
        <div className="container facts__grid">
          <p><strong>Buesaco</strong><span>Origen del café</span></p>
          <p><strong>{STORE.altitude}</strong><span>Finca San Sebastián</span></p>
          <p><strong>Pureza 100%</strong><span>Sin aditivos ni conservantes</span></p>
          <p><strong>4 entradas</strong><span>El mismo Bourbon Rosado</span></p>
        </div>
      </section>

      <section className="section" id="origen">
        <div className="container">
          <div className="section__head section__head--left">
            <p className="eyebrow">Origen</p>
            <h2>Un municipio, una bolsa</h2>
            <p className="lead">La línea de origen empieza en Buesaco y sigue por otros pueblos de Nariño.</p>
          </div>
          <div className="grid">
            {origen.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
          <p className="center">
            <Link className="btn btn--ghost" to="/tienda?categoria=cafe">Ver todo el café de origen</Link>
          </p>
        </div>
      </section>

      <section className="section" id="finca">
        <div className="container">
          <div className="section__head section__head--left">
            <p className="eyebrow">Finca</p>
            <h2>Cuatro entradas de La Arboleda</h2>
            <p className="lead">El mismo Bourbon Rosado, en lotes distintos de la Finca San Sebastián.</p>
          </div>
          <div className="grid">
            {finca.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container landing-close">
          <div>
            <p className="eyebrow">Así se pide</p>
            <h2>Bolsa, tarjeta de prueba y recibo</h2>
            <ol className="landing-steps">
              <li><strong>1. Elige el café</strong><span>Origen o una entrada de la finca. La bolsa de la casa es la entrada 01.</span></li>
              <li><strong>2. Paga en prueba</strong><span>4242 4242 4242 4242 aprueba el pedido. No sale dinero de ninguna cuenta.</span></li>
              <li><strong>3. Descarga el recibo</strong><span>El PDF guarda el café, el total y los últimos cuatro de la tarjeta.</span></li>
            </ol>
          </div>
          <div className="landing-close__cta">
            <p className="price price--lg">
              <strong>{formatCOP(hero.variants[0].price)}</strong>
              <span> entrada 01 · 250 g</span>
            </p>
            <button type="button" className="btn btn--full" onClick={() => addItem(hero.id, 'molido', 1)}>
              Añadir la entrada 01
            </button>
            <Link className="btn btn--ghost btn--full" to="/carrito">Ir al carrito</Link>
            <p className="muted">{STORE.finca}. {STORE.address}.</p>
          </div>
        </div>
      </section>
    </article>
  );
}
