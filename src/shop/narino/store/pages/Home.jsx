import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatCOP, getProduct, GUIDES, products, STORE } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';
import { NewsletterForm } from '../components/NewsletterForm';

export function Home() {
  const hero = getProduct('bourbon-rosado');
  const { addItem } = useCart();
  const price = hero.variants[0].price;

  useEffect(() => {
    document.title = 'Mi Nariño Bonito · Un café con el alma de Nariño';
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">Mi Nariño Bonito</p>
            <h1>Una tierra bonita. Un café con historia.</h1>
            <p className="lead">
              Desde las montañas de Nariño, llevamos hasta tu taza el sabor de una tierra trabajada con dedicación.
            </p>
            <p>
              El café de la casa es Bourbon Rosado, de la {STORE.finca}, a una altura aproximada de {STORE.altitude}{' '}
              Viene tostado y molido, en bolsa de 250 g. En el empaque se lee aroma intenso, sabor equilibrado
              y pureza del 100%, sin aditivos ni conservantes.
            </p>
            <p className="price price--lg">
              <strong>{formatCOP(price)}</strong>
              <span> Bourbon Rosado · 250 g</span>
            </p>
            <div className="hero__actions">
              <button type="button" className="btn" onClick={() => addItem(hero.id, 'molido', 1)}>Comprar esta bolsa</button>
              <Link className="btn btn--ghost" to="/origen">Conocer nuestro origen</Link>
            </div>
          </div>
          <div className="hero__media">
            <img src={hero.photo} alt="Empaque de Café Bourbon Rosado: montañas, finca, cerezas y un Toyota Land Cruiser FJ40" width="1024" height="682" />
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="home-facts">
            <article>
              <span>Variedad</span>
              <strong>Bourbon Rosado</strong>
            </article>
            <article>
              <span>Origen</span>
              <strong>Buesaco, Nariño</strong>
            </article>
            <article>
              <span>Presentación</span>
              <strong>Tostado y molido · 250 g</strong>
            </article>
            <article>
              <span>Precio</span>
              <strong>{formatCOP(price)}</strong>
            </article>
          </div>
          <p className="muted">
            La bolsa cuenta el territorio: las montañas, la casa de la finca, el camino de la vereda y las cerezas.
            El café se prepara en la cafetera que ya tienes en casa.
          </p>
        </div>
      </section>

      <section className="section" id="destacados">
        <div className="container">
          <div className="section__head section__head--left">
            <p className="eyebrow">{STORE.slogan}</p>
            <h2>Los cafés de la casa</h2>
            <p className="lead">
              Cuatro variedades, cada una con su empaque. Todas tostadas y molidas, en bolsa de 250 g, a {formatCOP(price)}.
            </p>
          </div>
          <div className="grid">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      <section className="section" id="origen">
        <div className="container story">
          <div className="hero__media">
            <img src="/images/caturra-narino.jpg" alt="Empaque de Café Caturra, con las montañas y la finca de Nariño" width="768" height="1024" />
          </div>
          <div>
            <p className="eyebrow">Origen</p>
            <h2>De nuestras montañas nace una historia.</h2>
            <p>
              En las montañas de Nariño, el café forma parte de la vida de las familias que cultivan y trabajan la tierra.
              Mi Nariño Bonito nace para compartir esa riqueza, reconocer el trabajo campesino y acercar a más personas al sabor de nuestro territorio.
            </p>
            <p>
              El Bourbon Rosado nombra la finca. Caturra, Castillo y Típica son las otras tres bolsas de la línea,
              cada una con su ilustración y el mismo cuidado de tostar y moler.
            </p>
            <p className="muted">{STORE.finca}. {STORE.altitude}</p>
            <Link className="btn" to="/historia">Conoce nuestra historia</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <p className="eyebrow">Lo que nos importa</p>
            <h2>Cerca de la tierra y de la taza</h2>
          </div>
          <div className="variety-grid">
            <article className="variety-card">
              <span>Cercanía</span>
              <strong>Personas</strong>
              <p>Detrás de cada taza hay personas, familias e historias que merecen ser conocidas.</p>
            </article>
            <article className="variety-card">
              <span>Pureza</span>
              <strong>Café auténtico</strong>
              <p>Queremos compartir un café auténtico, respetando su origen y lo que la bolsa sí cuenta de él.</p>
            </article>
            <article className="variety-card">
              <span>Trabajo campesino</span>
              <strong>La cosecha</strong>
              <p>Reconocemos la dedicación de quienes cultivan, cosechan y hacen posible que el café llegue a nuestra mesa.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="preparacion">
        <div className="container">
          <div className="section__head section__head--left">
            <p className="eyebrow">En casa</p>
            <h2>Cómo disfrutarlo</h2>
          </div>
          <div className="guide-grid">
            {GUIDES.map((guide) => (
              <article key={guide.id}>
                <h3>{guide.title}</h3>
                <p>{guide.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band" id="comunidad">
        <div className="container band__inner">
          <div>
            <p className="eyebrow">Comunidad</p>
            <h2>Una historia que también puedes compartir.</h2>
            <p>Recibe novedades, historias de nuestra tierra y noticias de nuestras próximas cosechas.</p>
          </div>
          <NewsletterForm id="home-news" />
        </div>
      </section>
    </>
  );
}
