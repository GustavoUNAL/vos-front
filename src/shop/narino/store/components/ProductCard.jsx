import { Link } from 'react-router-dom';
import { formatCOP, priceInfo } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductArt } from './ProductArt';

export function ProductCard({ product }) {
  const { addItem, stockOf } = useCart();
  const info = priceInfo(product, stockOf);
  const stocked = product.variants.filter((variant) => stockOf(product.id, variant.id) > 0);

  function quickAdd(event) {
    event.preventDefault();
    event.stopPropagation();
    addItem(product.id, stocked[0].id, 1);
  }

  return (
    <article className={`card ${info.soldOut ? 'is-out' : ''}`}>
      <div className="card__media">
        <Link to={`/producto/${product.id}`}>
          <ProductArt product={product} alt="" />
          <div className="card__badges">
            {info.soldOut && <span className="badge badge--out">Agotado</span>}
            {!info.soldOut && info.percent > 0 && <span className="badge badge--sale">Ahorra {info.percent}%</span>}
            {!info.soldOut && product.badge && <span className="badge">{product.badge}</span>}
          </div>
        </Link>
      </div>
      <div className="card__body">
        <Link to={`/producto/${product.id}`} className="card__name">{product.name}</Link>
        {product.variety && <p className="card__meta">{product.variety}</p>}
        <p className="card__meta">{product.sizeLabel}</p>
        <p className="price">
          {info.variable && <span>Desde </span>}
          <strong>{formatCOP(info.price)}</strong>
          {info.compareAt && <s>{formatCOP(info.compareAt)}</s>}
        </p>
        <div className="card__actions">
          {info.soldOut ? (
            <span className="btn btn--ghost">Agotado</span>
          ) : stocked.length === 1 ? (
            <button type="button" className="btn" onClick={quickAdd}>Comprar</button>
          ) : (
            <Link className="btn" to={`/producto/${product.id}`}>Comprar</Link>
          )}
          <Link className="text-btn" to={`/producto/${product.id}`}>Ver detalle</Link>
        </div>
      </div>
    </article>
  );
}
