export const PAYMENT_GATEWAY = {
  status: 'pendiente',
  providers: ['Wompi', 'ePayco', 'Mercado Pago'],
  note: 'Todavía no hay una pasarela conectada. El pedido queda guardado en este navegador y se puede consultar por WhatsApp.',
};

export function startPayment(order) {
  return {
    ok: false,
    pending: true,
    provider: null,
    orderId: order?.id || null,
    message: PAYMENT_GATEWAY.note,
  };
}
