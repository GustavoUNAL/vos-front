import { useEffect, useState } from 'react';
import { STORE, whatsAppLink } from '../lib/catalog';

export function Contacto() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('Hola, quiero pedir Bourbon Rosado de 250 g.');

  useEffect(() => {
    document.title = 'Contacto · Mi Nariño Bonito';
  }, []);

  const text = `Hola, soy ${name.trim() || 'alguien interesado en el café'}. ${message.trim()}`;

  return (
    <div className="container page prose">
      <p className="eyebrow">Hablemos</p>
      <h1>Contacto</h1>
      <p>
        La casa está en {STORE.address}. Para pedir el Bourbon Rosado o preguntar por un pedido,
        escribe al {STORE.phoneDisplay}.
      </p>
      <p className="muted">El mensaje se abre en WhatsApp. No llega a un correo.</p>
      <form className="checkout" onSubmit={(event) => event.preventDefault()}>
        <label className="field" htmlFor="contacto-nombre">
          <span>Nombre</span>
          <input id="contacto-nombre" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="field" htmlFor="contacto-mensaje">
          <span>Mensaje</span>
          <textarea id="contacto-mensaje" rows="4" value={message} onChange={(event) => setMessage(event.target.value)} />
        </label>
        <a className="btn" href={whatsAppLink(text)} target="_blank" rel="noreferrer">Abrir WhatsApp</a>
      </form>
    </div>
  );
}
