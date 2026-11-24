import { formatCOP, STORE } from './catalog.js';

const WINANSI = {
  '\u00A0': ' ',
  '\u202F': ' ',
  á: '\\341',
  é: '\\351',
  í: '\\355',
  ó: '\\363',
  ú: '\\372',
  Á: '\\301',
  É: '\\311',
  Í: '\\315',
  Ó: '\\323',
  Ú: '\\332',
  ñ: '\\361',
  Ñ: '\\321',
  ü: '\\374',
  Ü: '\\334',
  '¿': '\\277',
  '¡': '\\241',
  '°': '\\260',
  '–': '-',
  '—': '-',
  '−': '-',
  '·': '\\267',
};

function esc(value) {
  const safe = String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
  return safe.replace(/[^\x20-\x7E]/g, (ch) => WINANSI[ch] || '');
}

function wrap(text, width = 78) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function money(value) {
  return formatCOP(value).replace(/\u00A0|\u202F/g, ' ');
}

export function buildReceiptPdf(order) {
  const when = new Date(order.createdAt).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
  const blocks = [
    { text: STORE.name, size: 18, bold: true, gap: 24 },
    { text: 'Comprobante de pedido', size: 13, bold: true, gap: 16 },
    { text: 'Este documento no es un cobro. La pasarela de pagos todavía no está conectada.', size: 10, muted: true, gap: 18 },
    { rule: true },
    { text: `Pedido ${order.id}`, size: 12, bold: true, gap: 16 },
    { text: `Fecha: ${when}` },
    { text: order.payment?.brand ? `Tarjeta de prueba: ${order.payment.brand} terminada en ${order.payment.last4}` : 'Pago: pendiente de pasarela' },
    { rule: true },
    { text: 'Entrega', size: 12, bold: true, gap: 16 },
    { text: order.customer.name },
    { text: order.customer.email },
    { text: order.customer.phone },
    { text: `${order.customer.address}, ${order.customer.city}` },
    { text: order.customer.department },
  ];

  if (order.customer.notes) blocks.push({ text: `Nota: ${order.customer.notes}` });

  blocks.push({ rule: true }, { text: 'Productos', size: 12, bold: true, gap: 16 });
  order.items.forEach((item) => {
    blocks.push({ text: `${item.qty} x ${item.name}`, bold: true, gap: 14 });
    blocks.push({ text: item.label, muted: true, gap: 14 });
    blocks.push({ text: money(item.unit * item.qty), gap: 16 });
  });

  blocks.push(
    { rule: true },
    { text: `Subtotal: ${money(order.subtotal)}` },
    { text: `Descuento${order.coupon ? ` (${order.coupon.code})` : ''}: ${order.discount ? `-${money(order.discount)}` : money(0)}` },
    { text: `Envío: ${order.shipping === 0 ? 'Gratis' : money(order.shipping)}` },
    { text: `Total: ${money(order.total)}`, size: 13, bold: true, gap: 20 },
    { rule: true },
    { text: STORE.finca, muted: true },
    { text: STORE.address, muted: true },
    { text: `WhatsApp ${STORE.phoneDisplay}`, muted: true, gap: 16 },
    { text: 'Conserva este recibo. El pedido queda guardado solo en este navegador.', muted: true },
  );

  const pageW = 595;
  const pageH = 842;
  const streams = [];
  let ops = [];
  let y = 790;

  const flush = () => {
    streams.push(ops.join('\n'));
    ops = [];
    y = 790;
  };

  blocks.forEach((block) => {
    if (block.rule) {
      if (y < 70) flush();
      y -= 8;
      ops.push(`0.75 0.72 0.66 RG\n0.6 w\n48 ${y} m ${pageW - 48} ${y} l S`);
      y -= 16;
      return;
    }
    const size = block.size || 11;
    const parts = wrap(block.text, size > 14 ? 52 : 82);
    parts.forEach((part, index) => {
      const gap = index === parts.length - 1 ? (block.gap || size + 6) : size + 3;
      if (y - gap < 48) flush();
      const font = block.bold ? 'F2' : 'F1';
      const color = block.muted ? '0.37 0.35 0.31' : '0.11 0.16 0.13';
      ops.push(`BT ${color} rg /${font} ${size} Tf 1 0 0 1 48 ${y} Tm (${esc(part)}) Tj ET`);
      y -= gap;
    });
  });
  if (ops.length) streams.push(ops.join('\n'));

  const n = streams.length;
  const objects = new Array(4 + n * 2);
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Count ${n} /Kids [${streams.map((_, index) => `${5 + n + index} 0 R`).join(' ')}] >>`;
  objects[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  streams.forEach((stream, index) => {
    objects[4 + index] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects[4 + n + index] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${5 + index} 0 R >>`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

export function downloadReceipt(order) {
  const bytes = buildReceiptPdf(order);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `recibo-${order.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
