import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { categoryLabel, discountPercent, formatCOP, getProduct, relatedProducts } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductArt } from '../components/ProductArt';
import { ProductCard } from '../components/ProductCard';
import { IconMinus, IconPlus } from '../components/Icons';

export function ProductPage() {
  const { id } = useParams();
  const product = getProduct(id);
  const { addItem, stockOf } = useCart();
  const [variantId, setVariantId] = useState(product?.variants[0]?.id || '');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!product) {
      document.title = 'Producto · Café mi Nariño Bonito';
      return;
    }
    const first = product.variants.find((variant) => stockOf(product.id, variant.id) > 0) || product.variants[0];
    setVariantId(first.id);
    setQty(1);
    document.title = `${product.name} · Café mi Nariño Bonito`;
  }, [id]);

  if (!product) {
    return (
      <div className="container page">
        <h1>No encontramos ese producto</h1>
        <Link className="btn" to="/tienda">Volver a la tienda</Link>
      </div>
    );
  }

  const variant = product.variants.find((item) => item.id === variantId) || product.variants[0];
  const available = stockOf(product.id, variant.id);
  const percent = discountPercent(variant.price, variant.compareAt);
  const related = relatedProducts(product);

  function add() {
    addItem(product.id, variant.id, qty);
  }

  return (
    <div className="container page">
      <p className="crumbs">
        <Link to="/tienda">Tienda</Link>
        <span>/</span>
        <Link to={`/tienda?categoria=${product.category}`}>{categoryLabel(product.category)}</Link>
      </p>
      <div className="pdp">
        <div className="pdp__media">
          <ProductArt product={product} alt={product.name} />
        </div>
        <div className="pdp__info">
          <p className="eyebrow">{product.origin}</p>
          <h1>{product.name}</h1>
          <div className="card__badges card__badges--inline">
            {available === 0 && <span className="badge badge--out">Agotado</span>}
            {available > 0 && percent > 0 && <span className="badge badge--sale">Ahorra {percent}%</span>}
            {available > 0 && product.badge && <span className="badge">{product.badge}</span>}
          </div>
          <p className="price price--lg">
            <strong>{formatCOP(variant.price)}</strong>
            {variant.compareAt && <s>{formatCOP(variant.compareAt)}</s>}
          </p>
          <p className="lead">{product.profile}</p>
          <p>{product.description}</p>
          <div className="options" role="radiogroup" aria-label="Presentación">
            {product.variants.map((item) => {
              const left = stockOf(product.id, item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={item.id === variant.id}
                  className={item.id === variant.id ? 'is-on' : ''}
                  disabled={left === 0}
                  onClick={() => { setVariantId(item.id); setQty(1); }}
                >
                  <span>{item.label}</span>
                  <strong>{formatCOP(item.price)}</strong>
                  {left === 0 && <em>Agotado</em>}
                </button>
              );
            })}
          </div>
          {available > 0 && available <= 5 && <p className="note">Quedan {available} unidades de esta presentación.</p>}
          {variant.use && <p className="note">{variant.use}</p>}
          <div className="buy-row">
            <div className="qty">
              <button type="button" aria-label="Reducir cantidad" onClick={() => setQty((value) => Math.max(1, value - 1))} disabled={available === 0}>
                <IconMinus />
              </button>
              <span>{qty}</span>
              <button type="button" aria-label="Aumentar cantidad" onClick={() => setQty((value) => Math.min(available, value + 1))} disabled={qty >= available}>
                <IconPlus />
              </button>
            </div>
            <button type="button" className="btn btn--full" disabled={available === 0} onClick={add}>
              {available === 0 ? 'Agotado' : 'Añadir al carrito'}
            </button>
          </div>
          <ul className="specs">
            {product.variety && <li><span>Variedad</span><strong>{product.variety}</strong></li>}
            <li><span>Origen</span><strong>{product.origin}</strong></li>
            <li><span>Presentación</span><strong>{variant.label}</strong></li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section section--tight">
          <h2>También puede ir en el pedido</h2>
          <div className="grid">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
