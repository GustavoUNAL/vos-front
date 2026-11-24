import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="container page empty">
      <p className="eyebrow">404</p>
      <h1>Esa página no está en la tienda</h1>
      <Link className="btn" to="/">Volver al inicio</Link>
    </div>
  );
}
