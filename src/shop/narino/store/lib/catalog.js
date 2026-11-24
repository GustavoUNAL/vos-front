const sku = (id, label, price, stock, compareAt = null, use = '') => ({
  id,
  label,
  price,
  stock,
  compareAt,
  use,
});

export const FREE_SHIPPING_FROM = 250000;
export const SHIPPING_FLAT = 12900;
export const COUPON_CODE = 'BIENVENIDA10';

/** Ids de producto en VOS IA. El envío no sale en el catálogo público. */
export const VOS_PRODUCT_ID = {
  'bourbon-rosado': 'narino-bourbon-rosado',
  caturra: 'narino-caturra',
  castillo: 'narino-castillo',
  tipica: 'narino-tipica',
};

export const VOS_SHIPPING_ID = 'narino-envio';

export function vosShopBridge() {
  if (typeof window === 'undefined') return null;
  const bridge = window.__NARINO_VOS__;
  if (!bridge || typeof bridge.slug !== 'string' || !bridge.slug) return null;
  return bridge;
}

export const STORE = {
  name: 'Mi Nariño Bonito',
  brand: 'Café mi Nariño Bonito',
  slogan: 'Un café con el alma de Nariño',
  announcement: 'Del corazón de Nariño a tu mesa.',
  phoneDisplay: '312 987 56239',
  phoneWa: '5731298756239',
  address: 'Pasto, Calle 21 #22-33',
  finca: 'Finca San Sebastián, vereda La Arboleda, Buesaco, Nariño',
  altitude: '1.630 m s. n. m.',
  about: 'Café de origen de Nariño. Cuatro variedades, tostadas y molidas, en bolsa de 250 g.',
};

export function whatsAppLink(text) {
  return `https://wa.me/${STORE.phoneWa}?text=${encodeURIComponent(text)}`;
}

export const DEPARTMENTS = [
  'Nariño',
  'Putumayo',
  'Cauca',
  'Valle del Cauca',
  'Cundinamarca',
  'Antioquia',
  'Risaralda',
  'Quindío',
  'Caldas',
  'Tolima',
  'Huila',
  'Boyacá',
  'Santander',
  'Atlántico',
  'Bolívar',
  'Magdalena',
  'Otro',
];

export const CATEGORIES = [
  { id: 'cafe', label: 'Café' },
];

export const SHOP_CATEGORIES = [
  {
    id: 'molido',
    label: 'Café molido',
    text: 'Bourbon Rosado, Caturra, Castillo y Típica, en bolsa de 250 g.',
    empty: '',
  },
  {
    id: 'grano',
    label: 'Café en grano',
    text: 'Para moler en casa. Todavía no hay grano a la venta.',
    empty: 'Las cuatro variedades salen tostadas y molidas. El grano entero todavía no está en la tienda.',
  },
  {
    id: 'ediciones',
    label: 'Ediciones especiales',
    text: 'Lotes distintos, cuando la finca los tenga.',
    empty: 'Hoy no hay una edición aparte. Las variedades a la venta son Bourbon Rosado, Caturra, Castillo y Típica.',
  },
  {
    id: 'kits',
    label: 'Kits y regalos',
    text: 'Para compartir. Todavía no armamos sets.',
    empty: 'Todavía no hay kits. Se puede pedir cada bolsa de 250 g, sola o varias.',
  },
];

export const GUIDES = [
  {
    id: 'preparacion',
    title: 'Preparación',
    text: 'La bolsa viene tostada y molida. Se prepara en la cafetera que ya usas en casa, sin un paso extra de moler.',
  },
  {
    id: 'conservacion',
    title: 'Conservación',
    text: 'Cierra la bolsa después de servirte y déjala en un lugar fresco y seco, lejos del sol y de olores fuertes.',
  },
  {
    id: 'caracter',
    title: 'El café',
    text: 'El Bourbon Rosado de Buesaco trae en la bolsa aroma intenso, sabor equilibrado y pureza del 100%, sin aditivos ni conservantes. Caturra, Castillo y Típica se tuestan y muelen igual, cada una en su empaque.',
  },
  {
    id: 'casa',
    title: 'En casa',
    text: 'Una taza en la mañana, o para compartir después de comer. No pide otra receta que la que ya conoces.',
  },
];

export function inShopCategory(product, linea) {
  if (!linea) return true;
  const has = (id) => product.variants.some((variant) => variant.id === id || variant.id.startsWith(id));
  if (linea === 'molido') return has('molido');
  if (linea === 'grano') return has('grano');
  if (linea === 'ediciones') return product.family === 'edicion';
  if (linea === 'kits') return product.family === 'kits';
  return false;
}

export const FAMILIES = [
  { id: 'firma', label: 'Bourbon Rosado' },
  { id: 'variedad', label: 'Otras variedades' },
];

export const products = [
  {
    id: 'bourbon-rosado',
    name: 'Café Bourbon Rosado',
    shortName: 'Bourbon Rosado',
    category: 'cafe',
    family: 'firma',
    featured: 1,
    badge: 'Tostado y molido',
    art: 'photo',
    photo: '/images/bourbon-rosado.jpg',
    photoWide: true,
    accent: '#8d4a32',
    sizeLabel: '250 g',
    origin: 'Buesaco, Nariño',
    variety: 'Bourbon Rosado',
    profile: 'Café de origen, tostado y molido. Aroma intenso y sabor equilibrado, sin aditivos ni conservantes.',
    description:
      'Sale de la Finca San Sebastián, en la vereda La Arboleda, Buesaco, a una altura aproximada de 1.630 m s. n. m. Granos seleccionados y tostados de forma artesanal por manos campesinas de Nariño. La bolsa trae 250 g, con pureza del 100%.',
    variants: [
      sku(
        'molido',
        'Tostado y molido · 250 g',
        35000,
        28,
        null,
        'Es la presentación de la bolsa: tostada y molida, lista para preparar en casa.',
      ),
    ],
  },
  {
    id: 'caturra',
    name: 'Café Caturra',
    shortName: 'Caturra',
    category: 'cafe',
    family: 'variedad',
    featured: 2,
    badge: 'Tostado y molido',
    art: 'photo',
    photo: '/images/caturra-narino.jpg',
    accent: '#1b3a2f',
    sizeLabel: '250 g',
    origin: 'Nariño, Colombia',
    variety: 'Caturra',
    profile: 'Variedad de las montañas de Nariño, tostada y molida, en su propia bolsa de 250 g.',
    description:
      'Caturra es la segunda bolsa de la casa. Sale tostada y molida, lista para la cafetera de todos los días. El empaque lleva las montañas, la finca y las cerezas, con el nombre de la variedad al frente.',
    variants: [
      sku(
        'molido',
        'Tostado y molido · 250 g',
        35000,
        24,
        null,
        'Bolsa propia de Caturra: tostada y molida, lista para preparar en casa.',
      ),
    ],
  },
  {
    id: 'castillo',
    name: 'Café Castillo',
    shortName: 'Castillo',
    category: 'cafe',
    family: 'variedad',
    featured: 3,
    badge: 'Tostado y molido',
    art: 'photo',
    photo: '/images/castillo-narino.jpg',
    accent: '#c46b45',
    sizeLabel: '250 g',
    origin: 'Nariño, Colombia',
    variety: 'Castillo',
    profile: 'Variedad de la región, tostada y molida, con empaque en terracota y crema.',
    description:
      'Castillo acompaña al Bourbon Rosado en la misma presentación: 250 g, tostado y molido. Su bolsa es más cálida, del color de la tierra y de la teja de la finca.',
    variants: [
      sku(
        'molido',
        'Tostado y molido · 250 g',
        35000,
        22,
        null,
        'Bolsa propia de Castillo: tostada y molida, lista para preparar en casa.',
      ),
    ],
  },
  {
    id: 'tipica',
    name: 'Café Típica',
    shortName: 'Típica',
    category: 'cafe',
    family: 'variedad',
    featured: 4,
    badge: 'Tostado y molido',
    art: 'photo',
    photo: '/images/tipica-narino.jpg',
    accent: '#c6a15b',
    sizeLabel: '250 g',
    origin: 'Nariño, Colombia',
    variety: 'Típica',
    profile: 'Variedad tradicional de Nariño, tostada y molida, en bolsa dorada de 250 g.',
    description:
      'Típica es la variedad más tradicional de la línea. Viene tostada y molida, en una bolsa del color de la cosecha. El paisaje es el mismo: montañas, finca y camino de la vereda.',
    variants: [
      sku(
        'molido',
        'Tostado y molido · 250 g',
        35000,
        20,
        null,
        'Bolsa propia de Típica: tostada y molida, lista para preparar en casa.',
      ),
    ],
  },
];

const byId = new Map(products.map((product) => [product.id, product]));

export function getProduct(id) {
  return byId.get(id) || null;
}

export const VARIETIES = [
  {
    id: 'origen',
    name: 'Origen',
    eyebrow: 'La finca',
    title: 'Café de origen',
    lead: 'Cuatro bolsas de Nariño: Bourbon Rosado, Caturra, Castillo y Típica.',
    ids: ['bourbon-rosado', 'caturra', 'castillo', 'tipica'],
  },
];

export function varietyProducts(id) {
  const variety = VARIETIES.find((item) => item.id === id);
  if (!variety) return [];
  return variety.ids.map((productId) => getProduct(productId)).filter(Boolean);
}

export function formatCOP(value) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

export function discountPercent(price, compareAt) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

export function priceInfo(product, stockOf) {
  const available = stockOf
    ? product.variants.filter((variant) => stockOf(product.id, variant.id) > 0)
    : product.variants;
  const source = available.length ? available : product.variants;
  const low = source.reduce((min, variant) => (variant.price < min.price ? variant : min), source[0]);
  const variable = new Set(source.map((variant) => variant.price)).size > 1;
  const compareAt = !variable && low.compareAt && low.compareAt > low.price ? low.compareAt : null;
  return {
    price: low.price,
    compareAt,
    variable,
    soldOut: Boolean(stockOf) && available.length === 0,
    percent: discountPercent(low.price, compareAt),
  };
}

export function shippingCost(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT;
}

export function couponAmount(code, subtotal) {
  if (String(code || '').trim().toUpperCase() !== COUPON_CODE) return 0;
  return Math.round(subtotal * 0.1);
}

export function categoryLabel(id) {
  return SHOP_CATEGORIES.find((item) => item.id === id)?.label
    || CATEGORIES.find((category) => category.id === id)?.label
    || 'Comprar café';
}

export function familyLabel(id) {
  return FAMILIES.find((family) => family.id === id)?.label || '';
}

export function matchesFilters(product, { category = '', family = '', query = '', linea = '' }) {
  if (category && product.category !== category) return false;
  if (linea && !inShopCategory(product, linea)) return false;
  if (family && product.family !== family) return false;
  if (query) {
    const blob = [product.name, product.profile, product.origin, product.variety, product.description]
      .join(' ')
      .toLowerCase();
    if (!blob.includes(query.toLowerCase())) return false;
  }
  return true;
}

export function sortProducts(list, order, stockOf) {
  const copy = [...list];
  if (order === 'precio-asc') {
    copy.sort((a, b) => priceInfo(a, stockOf).price - priceInfo(b, stockOf).price);
  } else if (order === 'precio-desc') {
    copy.sort((a, b) => priceInfo(b, stockOf).price - priceInfo(a, stockOf).price);
  } else if (order === 'nombre') {
    copy.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  } else {
    copy.sort((a, b) => (a.featured ?? 80) - (b.featured ?? 80) || a.name.localeCompare(b.name, 'es'));
  }
  return copy;
}

export function resolveLine(line) {
  const product = getProduct(line.productId);
  const variant = product?.variants.find((item) => item.id === line.variantId);
  if (!product || !variant) return null;
  return {
    ...line,
    product,
    variant,
    unit: variant.price,
    total: variant.price * line.qty,
  };
}

export function relatedProducts(product, limit = 4) {
  return products
    .filter((item) => item.id !== product.id && item.category === product.category)
    .slice(0, limit);
}

export function defaultStock() {
  const stock = {};
  products.forEach((product) => {
    product.variants.forEach((variant) => {
      stock[`${product.id}::${variant.id}`] = variant.stock;
    });
  });
  return stock;
}
