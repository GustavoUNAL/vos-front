import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  couponAmount,
  defaultStock,
  resolveLine,
  shippingCost,
  VOS_PRODUCT_ID,
  VOS_SHIPPING_ID,
  vosShopBridge,
} from '../lib/catalog';
import { postShopOrder } from '../lib/vosShop';

const CART_KEY = 'narino-bonito-cart';
const STOCK_KEY = 'narino-bonito-stock';
const ORDERS_KEY = 'narino-bonito-orders';
const COUPON_KEY = 'narino-bonito-coupon';

const CartContext = createContext(null);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function loadStock() {
  const base = defaultStock();
  const saved = readJson(STOCK_KEY, null);
  if (!saved || typeof saved !== 'object') return base;
  Object.keys(base).forEach((key) => {
    if (typeof saved[key] === 'number' && saved[key] >= 0) base[key] = saved[key];
  });
  return base;
}

function loadCart(stock) {
  const parsed = readJson(CART_KEY, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => {
      const line = resolveLine(item);
      if (!line || !Number.isInteger(item.qty) || item.qty < 1) return null;
      const available = stock[`${item.productId}::${item.variantId}`] ?? 0;
      const qty = Math.min(item.qty, available);
      if (qty < 1) return null;
      return { productId: item.productId, variantId: item.variantId, qty };
    })
    .filter(Boolean);
}

function createOrderId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let index = 0; index < 4; index += 1) {
    tail += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `NB-${stamp}-${tail}`;
}

export function CartProvider({ children }) {
  const [stock, setStock] = useState(loadStock);
  const [cart, setCart] = useState(() => loadCart(loadStock()));
  const [orders, setOrders] = useState(() => {
    const saved = readJson(ORDERS_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [coupon, setCoupon] = useState(() => readJson(COUPON_KEY, ''));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const cartRef = useRef(cart);
  const stockRef = useRef(stock);
  cartRef.current = cart;
  stockRef.current = stock;

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STOCK_KEY, JSON.stringify(stock));
  }, [stock]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
  }, [coupon]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const stockOf = useCallback(
    (productId, variantId) => stock[`${productId}::${variantId}`] ?? 0,
    [stock],
  );

  const lines = useMemo(() => cart.map(resolveLine).filter(Boolean), [cart]);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const connected = Boolean(vosShopBridge());
  const discount = connected ? 0 : couponAmount(coupon, subtotal);
  const shipping = shippingCost(subtotal);
  const total = subtotal - discount + shipping;

  const addItem = useCallback((productId, variantId, qty = 1) => {
    const amount = Math.max(1, Math.floor(Number(qty)) || 1);
    const line = resolveLine({ productId, variantId, qty: amount });
    if (!line) return { ok: false, message: 'No encontramos ese producto.' };

    const available = stockRef.current[`${productId}::${variantId}`] ?? 0;
    const existing = cartRef.current.find((item) => item.productId === productId && item.variantId === variantId);
    const nextQty = (existing?.qty || 0) + amount;
    if (available <= 0) {
      const message = `${line.product.name} está agotado.`;
      setToast({ type: 'error', message });
      return { ok: false, message };
    }
    if (nextQty > available) {
      const message = `Solo quedan ${available} de ${line.variant.label}.`;
      setToast({ type: 'error', message });
      return { ok: false, message };
    }

    setCart((current) => {
      const found = current.find((item) => item.productId === productId && item.variantId === variantId);
      if (!found) return [...current, { productId, variantId, qty: amount }];
      return current.map((item) => (
        item === found ? { ...item, qty: Math.min(available, found.qty + amount) } : item
      ));
    });
    setDrawerOpen(true);
    return { ok: true, message: 'Listo, quedó en el carrito.' };
  }, []);

  const setQty = useCallback((productId, variantId, qty) => {
    const available = stock[`${productId}::${variantId}`] ?? 0;
    const next = Math.max(0, Math.min(available, Math.floor(Number(qty)) || 0));
    if ((Math.floor(Number(qty)) || 0) > available) {
      setToast({ type: 'error', message: `Solo quedan ${available} unidades.` });
    }
    setCart((current) => {
      if (next <= 0) {
        return current.filter((item) => !(item.productId === productId && item.variantId === variantId));
      }
      return current.map((item) => (
        item.productId === productId && item.variantId === variantId ? { ...item, qty: next } : item
      ));
    });
  }, [stock]);

  const removeItem = useCallback((productId, variantId) => {
    setCart((current) => current.filter((item) => !(item.productId === productId && item.variantId === variantId)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const applyCoupon = useCallback((code) => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) {
      setCoupon('');
      return { ok: true, message: 'Quitamos el cupón.' };
    }
    if (couponAmount(normalized, 1000) === 0) {
      return { ok: false, message: 'Ese cupón no está activo.' };
    }
    setCoupon(normalized);
    if (vosShopBridge()) {
      return { ok: true, message: 'Quedó anotado para la caja. El total no cambia hasta que lo confirmen.' };
    }
    return { ok: true, message: 'Cupón aplicado: 10% en los productos.' };
  }, []);

  const placeOrder = useCallback(async (customer, payment) => {
    const currentLines = cart.map(resolveLine).filter(Boolean);
    if (!currentLines.length) return { ok: false, message: 'El carrito está vacío.' };

    for (const line of currentLines) {
      const available = stock[`${line.productId}::${line.variantId}`] ?? 0;
      if (line.qty > available) {
        return { ok: false, message: `Ya no hay suficientes unidades de ${line.product.name}.` };
      }
    }

    const bridge = vosShopBridge();
    const orderSubtotal = currentLines.reduce((sum, line) => sum + line.total, 0);
    const orderDiscount = bridge ? 0 : couponAmount(coupon, orderSubtotal);
    const orderShipping = shippingCost(orderSubtotal);
    const items = currentLines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      name: line.product.name,
      label: line.variant.label,
      unit: line.unit,
      qty: line.qty,
    }));

    let remote = null;
    if (bridge) {
      const vosItems = [];
      for (const line of currentLines) {
        const productId = VOS_PRODUCT_ID[line.productId];
        if (!productId) {
          return { ok: false, message: `${line.product.name} todavía no está en la tienda.` };
        }
        vosItems.push({
          productId,
          productName: line.product.name,
          quantity: line.qty,
          unitPrice: line.unit,
        });
      }
      if (orderShipping > 0) {
        vosItems.push({
          productId: VOS_SHIPPING_ID,
          productName: 'Envío',
          quantity: 1,
          unitPrice: orderShipping,
        });
      }
      const notes = [
        `Entrega: ${customer.address}, ${customer.city}, ${customer.department}.`,
        customer.email ? `Correo: ${customer.email}` : '',
        customer.notes || '',
        coupon ? `Cupón ${coupon} anotado para la caja.` : '',
      ].filter(Boolean).join('\n');
      try {
        remote = await postShopOrder(bridge, {
          items: vosItems,
          customerPhone: customer.phone,
          customerName: customer.name,
          customerNotes: notes,
          paymentMethod: 'CASH',
        });
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'No se pudo registrar el pedido.',
        };
      }
    }

    const order = {
      id: remote?.orderCode || createOrderId(),
      createdAt: remote?.createdAt || new Date().toISOString(),
      status: 'recibido',
      mode: 'pedido',
      vos: Boolean(remote),
      paymentInstructions: remote?.paymentInstructions || null,
      customer,
      payment: remote ? { provider: 'caja', status: 'pendiente' } : payment,
      coupon: coupon
        ? { code: coupon, amount: orderDiscount, pending: Boolean(bridge) }
        : null,
      items,
      subtotal: orderSubtotal,
      discount: orderDiscount,
      shipping: orderShipping,
      total: typeof remote?.total === 'number'
        ? remote.total
        : orderSubtotal - orderDiscount + orderShipping,
    };

    setStock((current) => {
      const next = { ...current };
      currentLines.forEach((line) => {
        const key = `${line.productId}::${line.variantId}`;
        next[key] = Math.max(0, (next[key] ?? 0) - line.qty);
      });
      return next;
    });
    setCart([]);
    setCoupon('');
    setOrders((current) => [order, ...current]);
    setDrawerOpen(false);
    return { ok: true, order };
  }, [cart, coupon, stock]);

  const value = {
    lines,
    count,
    subtotal,
    discount,
    shipping,
    total,
    coupon,
    stockOf,
    addItem,
    setQty,
    removeItem,
    clearCart,
    applyCoupon,
    placeOrder,
    drawerOpen,
    setDrawerOpen,
    toast,
    setToast,
    orders,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart debe usarse dentro de CartProvider');
  return context;
}
