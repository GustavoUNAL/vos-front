import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEPARTMENTS, formatCOP, vosShopBridge } from '../lib/catalog';
import { PAYMENT_GATEWAY } from '../lib/payments';
import { useCart } from '../context/CartContext';
import { OrderSummary } from '../components/OrderSummary';
import { CheckoutSteps } from '../components/CheckoutSteps';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  department: 'Nariño',
  notes: '',
  acceptTerms: false,
};

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 3) errors.name = 'Escribe el nombre de quien recibe.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Escribe un correo válido.';
  const phone = form.phone.replace(/\D/g, '');
  if (phone.length < 10 || phone.length > 13) errors.phone = 'Escribe un celular de 10 dígitos.';
  if (form.address.trim().length < 5) errors.address = 'Escribe la dirección de envío.';
  if (form.city.trim().length < 2) errors.city = 'Escribe la ciudad.';
  if (!form.department) errors.department = 'Elige el departamento.';
  if (!form.acceptTerms) errors.acceptTerms = 'Acepta los términos para dejar el pedido.';
  return errors;
}

export function Checkout() {
  const { lines, total, placeOrder } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const connected = Boolean(vosShopBridge());

  useEffect(() => {
    document.title = 'Datos del pedido · Mi Nariño Bonito';
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function fillExample() {
    setForm({
      name: 'Ana Pérez',
      email: 'ana@ejemplo.com',
      phone: '3129875623',
      address: 'Calle 21 #22-33',
      city: 'Pasto',
      department: 'Nariño',
      notes: 'Ejemplo para recorrer la tienda',
      acceptTerms: true,
    });
    setErrors({});
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (lines.length === 0 || submitting) return;
    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    const orderResult = await placeOrder(
      {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        department: form.department,
        notes: form.notes.trim(),
      },
      { provider: 'pendiente', status: 'sin_pasarela' },
    );
    setSubmitting(false);
    if (!orderResult.ok) {
      setErrors({ form: orderResult.message });
      return;
    }
    navigate(`/pedido/${orderResult.order.id}`);
  }

  if (lines.length === 0) {
    return (
      <div className="container page empty">
        <h1>No hay café en el pedido</h1>
        <Link className="btn" to="/tienda">Comprar café</Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <CheckoutSteps current={1} />
      <header className="page__head">
        <p className="eyebrow">Datos</p>
        <h1>Quién recibe el café</h1>
        <p className="muted">
          {connected
            ? 'Revisa el resumen y deja tus datos. El pedido entra a la tienda y el cobro se confirma al entregar.'
            : 'Revisa el resumen y deja tus datos. El cobro todavía no está conectado.'}
        </p>
      </header>
      <div className="split">
        <form className="checkout" onSubmit={onSubmit} noValidate>
          <div className="sandbox">
            <p className="eyebrow">{connected ? 'Pedido en la tienda' : 'Pago pendiente'}</p>
            <p>
              {connected
                ? 'El pedido queda en Café Mi Nariño Bonito. El cobro se confirma al entregar, en efectivo, Nequi o Bre-B.'
                : PAYMENT_GATEWAY.note}
            </p>
            {!connected && <p>Cuando se conecte, podrá ser {PAYMENT_GATEWAY.providers.join(', ')}.</p>}
            <button type="button" className="btn btn--ghost" onClick={fillExample}>Rellenar un ejemplo</button>
          </div>

          {errors.form && <p className="banner" role="alert">{errors.form}</p>}

          <fieldset>
            <legend>Quién compra</legend>
            <Field label="Nombre completo" id="nombre" error={errors.name}>
              <input id="nombre" value={form.name} autoComplete="name" onChange={(event) => update('name', event.target.value)} />
            </Field>
            <div className="fields">
              <Field label="Correo" id="correo" error={errors.email}>
                <input id="correo" type="email" value={form.email} autoComplete="email" onChange={(event) => update('email', event.target.value)} />
              </Field>
              <Field label="Celular" id="celular" error={errors.phone}>
                <input id="celular" value={form.phone} autoComplete="tel" onChange={(event) => update('phone', event.target.value)} />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>A dónde llega</legend>
            <Field label="Dirección" id="direccion" error={errors.address}>
              <input id="direccion" value={form.address} autoComplete="street-address" onChange={(event) => update('address', event.target.value)} />
            </Field>
            <div className="fields">
              <Field label="Ciudad" id="ciudad" error={errors.city}>
                <input id="ciudad" value={form.city} autoComplete="address-level2" onChange={(event) => update('city', event.target.value)} />
              </Field>
              <Field label="Departamento" id="departamento" error={errors.department}>
                <select id="departamento" value={form.department} onChange={(event) => update('department', event.target.value)}>
                  {DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Nota para el pedido" id="nota" error="">
              <textarea id="nota" rows="3" value={form.notes} onChange={(event) => update('notes', event.target.value)} />
            </Field>
          </fieldset>

          <label className={`check ${errors.acceptTerms ? 'has-error' : ''}`}>
            <input type="checkbox" checked={form.acceptTerms} onChange={(event) => update('acceptTerms', event.target.checked)} />
            <span>
              Acepto los <Link to="/terminos">términos</Link>
              {connected
                ? ' y entiendo que el cobro se confirma al entregar.'
                : ' y entiendo que este pedido no cobra la tarjeta.'}
            </span>
          </label>
          {errors.acceptTerms && <p className="field-error">{errors.acceptTerms}</p>}

          <button className="btn btn--full" type="submit" disabled={submitting}>
            {submitting ? 'Registrando pedido…' : `Dejar pedido por ${formatCOP(total)}`}
          </button>
        </form>
        <OrderSummary />
      </div>
    </div>
  );
}

function Field({ label, id, error, children }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`} htmlFor={id}>
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
