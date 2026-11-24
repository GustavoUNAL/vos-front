export async function postShopOrder(bridge, payload) {
  const base = String(bridge.apiBase || '').replace(/\/$/, '');
  const response = await fetch(
    `${base}/public/shop/${encodeURIComponent(bridge.slug)}/checkout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok) {
    let message = 'No se pudo registrar el pedido en la tienda.';
    try {
      const body = await response.json();
      if (Array.isArray(body.message)) message = body.message.join(', ');
      else if (typeof body.message === 'string' && body.message.trim()) message = body.message;
    } catch {
      /* la respuesta no trae JSON */
    }
    throw new Error(message);
  }
  return response.json();
}
