import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Catalog } from './pages/Catalog';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { Checkout } from './pages/Checkout';
import { OrderPage } from './pages/OrderPage';
import { Orders } from './pages/Orders';
import { Origen } from './pages/Origen';
import { Historia } from './pages/Historia';
import { Contacto } from './pages/Contacto';
import { Faq } from './pages/Faq';
import { Privacidad } from './pages/Privacidad';
import { Envios } from './pages/Envios';
import { Terms } from './pages/Terms';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="variedades" element={<Navigate to="/" replace />} />
        <Route path="tienda" element={<Catalog />} />
        <Route path="origen" element={<Origen />} />
        <Route path="historia" element={<Historia />} />
        <Route path="contacto" element={<Contacto />} />
        <Route path="preguntas" element={<Faq />} />
        <Route path="privacidad" element={<Privacidad />} />
        <Route path="envios" element={<Envios />} />
        <Route path="nosotros" element={<Navigate to="/historia" replace />} />
        <Route path="producto/:id" element={<ProductPage />} />
        <Route path="carrito" element={<CartPage />} />
        <Route path="pago" element={<Checkout />} />
        <Route path="pedido/:id" element={<OrderPage />} />
        <Route path="pedidos" element={<Orders />} />
        <Route path="terminos" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
