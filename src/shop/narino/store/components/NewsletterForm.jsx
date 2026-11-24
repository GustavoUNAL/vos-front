import { useState } from 'react';

const KEY = 'narino-bonito-newsletter';

export function NewsletterForm({ id, compact = false }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  function onSubmit(event) {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Escribe un correo válido.');
      return;
    }
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!list.includes(value)) {
      list.push(value);
      localStorage.setItem(KEY, JSON.stringify(list));
    }
    setDone(true);
    setError('');
  }

  if (done) {
    return (
      <p className="note" role="status">
        Quedó anotado en este navegador. Todavía no enviamos correos. Si quieres un 10% en los productos, usa el cupón <strong>BIENVENIDA10</strong>.
      </p>
    );
  }

  return (
    <form className={compact ? 'news news--compact' : 'news'} onSubmit={onSubmit}>
      <label className="sr-only" htmlFor={id}>Correo electrónico</label>
      <input
        id={id}
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Correo electrónico"
        autoComplete="email"
      />
      <button className="btn" type="submit">Suscribirme</button>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
}
