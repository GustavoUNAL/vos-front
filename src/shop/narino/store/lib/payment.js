export const TEST_CARDS = {
  '4242424242424242': { ok: true, brand: 'Visa' },
  '5555555555554444': { ok: true, brand: 'Mastercard' },
  '4000000000000002': {
    ok: false,
    brand: 'Visa',
    error: 'La tarjeta de prueba fue rechazada.',
  },
  '4000000000009995': {
    ok: false,
    brand: 'Visa',
    error: 'Fondos insuficientes en la tarjeta de prueba.',
  },
  '4000000000000069': {
    ok: false,
    brand: 'Visa',
    error: 'La tarjeta de prueba figura como vencida.',
  },
};

export const TEST_CARD_HINTS = [
  { number: '4242 4242 4242 4242', result: 'Pago aprobado · Visa' },
  { number: '5555 5555 5555 4444', result: 'Pago aprobado · Mastercard' },
  { number: '4000 0000 0000 0002', result: 'Rechazada' },
  { number: '4000 0000 0000 9995', result: 'Fondos insuficientes' },
  { number: '4000 0000 0000 0069', result: 'Vencida' },
];

export function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

export function formatCardNumber(value) {
  return digits(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
    .trim();
}

export function formatExpiry(value) {
  const clean = digits(value).slice(0, 4);
  if (clean.length <= 2) return clean;
  return `${clean.slice(0, 2)}/${clean.slice(2)}`;
}

function expiryError(expiry) {
  const clean = digits(expiry);
  if (clean.length !== 4) return 'Usa el formato MM/AA.';
  const month = Number(clean.slice(0, 2));
  const year = 2000 + Number(clean.slice(2));
  if (month < 1 || month > 12) return 'El mes no es válido.';
  const end = new Date(year, month, 0, 23, 59, 59);
  if (end < new Date()) return 'La fecha de la tarjeta ya pasó.';
  return '';
}

export function chargeTestCard(input) {
  const errors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const phone = digits(input.phone);
  const address = input.address.trim();
  const city = input.city.trim();

  if (name.length < 3) errors.name = 'Escribe el nombre de quien recibe.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Escribe un correo válido.';
  if (phone.length < 10 || phone.length > 13) errors.phone = 'Escribe un celular válido.';
  if (address.length < 5) errors.address = 'Escribe la dirección de entrega.';
  if (city.length < 2) errors.city = 'Escribe la ciudad.';
  if (!input.department) errors.department = 'Elige el departamento.';
  if (!input.acceptTerms) errors.acceptTerms = 'Acepta los términos para continuar.';
  if (!input.cardName.trim()) errors.cardName = 'Escribe el nombre que va en la tarjeta.';

  const expiryMessage = expiryError(input.expiry);
  if (expiryMessage) errors.expiry = expiryMessage;

  const cvc = digits(input.cvc);
  if (cvc.length < 3 || cvc.length > 4) errors.cvc = 'El código debe tener 3 o 4 dígitos.';

  const number = digits(input.cardNumber);
  const card = TEST_CARDS[number];
  if (!number) errors.cardNumber = 'Escribe el número de la tarjeta de prueba.';
  else if (!card) {
    errors.cardNumber = 'Esa tarjeta no está en el modo prueba. Usa 4242 4242 4242 4242 para un pago aprobado.';
  }

  if (Object.keys(errors).length) return { ok: false, errors };

  if (!card.ok) {
    return {
      ok: false,
      errors: { cardNumber: card.error, form: card.error },
    };
  }

  return {
    ok: true,
    errors: {},
    payment: { brand: card.brand, last4: number.slice(-4) },
  };
}
