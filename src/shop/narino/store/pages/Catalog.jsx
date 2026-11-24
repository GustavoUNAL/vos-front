import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { categoryLabel, matchesFilters, products, SHOP_CATEGORIES, sortProducts } from '../lib/catalog';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

export function Catalog() {
  const [params, setParams] = useSearchParams();
  const { stockOf } = useCart();
  const category = params.get('categoria') || '';
  const linea = params.get('linea') || '';
  const family = params.get('familia') || '';
  const query = params.get('q') || '';
  const order = params.get('orden') || 'destacados';

  const list = useMemo(
    () => sortProducts(products.filter((product) => matchesFilters(product, { category, family, query, linea })), order, stockOf),
    [category, family, query, linea, order, stockOf],
  );

  useEffect(() => {
    const title = query ? `Buscar “${query}”` : categoryLabel(linea || category);
    document.title = `${title} · Mi Nariño Bonito`;
  }, [category, linea, query]);

  function setParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  const title = query ? `Resultados para “${query}”` : categoryLabel(linea || category);

  return (
    <div className="container page">
      <header className="page__head">
        <p className="eyebrow">Comprar café</p>
        <h1>{title}</h1>
        <p className="muted">
          {linea
            ? (SHOP_CATEGORIES.find((item) => item.id === linea)?.text)
            : 'Cuatro variedades, tostadas y molidas, en bolsa de 250 g.'}
          {' '}
          {list.length} {list.length === 1 ? 'producto' : 'productos'}.
        </p>
      </header>

      <div className="toolbar">
        <div className="chips" aria-label="Categorías">
          <button type="button" className={!linea && !category ? 'is-on' : ''} onClick={() => { setParam('linea', ''); setParam('categoria', ''); setParam('familia', ''); }}>Todo</button>
          {SHOP_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={linea === item.id ? 'is-on' : ''}
              onClick={() => { setParam('linea', item.id); setParam('categoria', ''); setParam('familia', ''); }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="sort">
          <span className="sr-only">Ordenar</span>
          <select value={order} onChange={(event) => setParam('orden', event.target.value === 'destacados' ? '' : event.target.value)}>
            <option value="destacados">Destacados</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
            <option value="nombre">Nombre</option>
          </select>
        </label>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <h2>{SHOP_CATEGORIES.find((item) => item.id === linea)?.empty || 'No hay café con esa búsqueda'}</h2>
          <button type="button" className="btn" onClick={() => setParams({})}>Ver el Bourbon Rosado</button>
        </div>
      ) : (
        <div className="grid">
          {list.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </div>
  );
}
