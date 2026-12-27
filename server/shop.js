import { randomUUID, createHash } from 'node:crypto';
import { CATEGORIES } from '../src/data/products.js';
import { discounts, quote } from '../src/utils/pricing.js';
import { catalog, save } from './database.js';

export function check(ok, message = 'Check your details and try again.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { httpCode: status });
}
export function field(value, max = 100) {
  check(typeof value === 'string' && value.trim() && value.length <= max && !/[<>"\x00-\x1f]/.test(value));
  return value.trim();
}
export function email(value) {
  const normalized = field(value, 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized), 'Enter a valid email.');
  return normalized;
}
export function phone(value) {
  const tel = field(value, 22);
  check(/^(?:\+?91)?[6-9]\d{9}$/.test(tel.replace(/[\s()-]/g, '')), 'Enter a valid Indian mobile number.');
  return tel;
}
export function address(data) {
  check(/^[1-9][0-9]{5}$/.test(field(data?.pincode, 6)), 'Check your six-digit PIN code.');
  return {
    street: field(data.street, 240),
    city: field(data.city),
    state: field(data.state),
    pincode: data.pincode,
  };
}
export function product(body, previous) {
  const { price, stockCount, category = 'terrestrial' } = { ...previous, ...body };
  check(Number.isInteger(price) && price > 0 && price <= 1000000, 'Enter a whole price in rupees.');
  check(Number.isInteger(stockCount) && stockCount >= 0 && stockCount <= 100000, 'Invalid stock.');
  check(CATEGORIES.some((c) => c.id === category && category !== 'all'));
  const productText = (value, max) =>
    field(typeof value === 'string' ? value.replaceAll('"', '″') : value, max);
  const name = productText(body.name ?? previous?.name, 130);
  const tagline = body.tagline ? productText(body.tagline, 300) : previous?.tagline || name;
  const base = { name, tagline, category, price, stockCount, inStock: stockCount > 0 };
  if (previous) {
    check(category === previous.category, 'Category cannot be changed for an existing product.');
    return {
      ...previous,
      ...base,
      description: previous.description === previous.tagline ? tagline : previous.description,
    };
  }
  check(!body.dimensions?.inches || typeof body.dimensions.inches === 'string');
  const inches = field((body.dimensions?.inches || 'See specs').replaceAll('"', '″'));
  return {
    ...base,
    id: randomUUID(),
    rating: 0,
    reviewCount: 0,
    dimensions: { inches, cm: '—' },
    svgType:
      { terrestrial: 'slider', substrate: 'soil', cylinder: 'hex', bundles: 'bundle' }[category] || category,
    type: ['substrate', 'decor', 'accessories'].includes(category)
      ? 'supply'
      : category === 'bundles'
        ? 'bundle'
        : 'enclosure',
    lidStyle: field(body.lidStyle || 'Standard'),
    description: tagline,
    features: [],
    suitableSpecies: [],
    acrylicThickness: '—',
    volume: '—',
    substrateDepth: '—',
    ventilation: '—',
  };
}
export const bundle = 'Complete Bioactive 3-Piece Kit (15% Off)';
export const extras = ['arachnidirt-original-4qt', 'virgin-cork-bark-round-6in'];

function reserve(products, id, quantity) {
  const p = products.find((p) => p.id === id);
  check(p?.inStock && p.stockCount >= quantity, 'Insufficient stock. Please check your cart.', 409);
  p.stockCount -= quantity;
  p.inStock = p.stockCount > 0;
  return p;
}

function line(products, item) {
  const quantity = item?.quantity;
  check(Number.isInteger(quantity) && quantity >= 1 && quantity <= 100);
  const p = reserve(products, item.id, quantity);
  const entry = { id: p.id, name: p.name, quantity, type: p.svgType };
  if (item.variant === bundle) {
    check(p.type === 'enclosure');
    const sum = extras.reduce((value, id) => value + reserve(products, id, quantity).price, p.price);
    return { ...entry, name: p.name + ' (Quiz Bundle Kit)', price: Math.round(sum * 0.85), variant: bundle };
  }
  const variants = p.lidVariants || [{ name: 'Standard', priceOffset: 0 }];
  const standard =
    !item.variant ||
    ['Standard', 'Standard Quiz Match', 'Quick Add'].includes(item.variant) ||
    (typeof item.variant === 'string' && item.variant.startsWith('Add-on with '));
  const chosen = standard ? variants[0] : variants.find((v) => v.name === item.variant);
  check(chosen, 'Please remove the outdated item and choose a current variant.', 409);
  return { ...entry, price: p.price + chosen.priceOffset, variant: chosen.name };
}

export async function placeOrder(q, data, user) {
  const { items, customer: c, shippingMethod = 'standard', code, requestId } = data;
  check(Array.isArray(items) && items.length && items.length <= 60 && c);
  check(data.paymentMethod === 'cod' && ['standard', 'express'].includes(shippingMethod));
  check(!code || discounts.has(code), 'Invalid coupon.');
  check(typeof requestId === 'string' && /^[a-f0-9-]{36}$/.test(requestId));
  const { street, city, state, pincode } = address({ ...c, street: c.address });
  const customerName = field(c.firstName) + ' ' + field(c.lastName);
  const contact = email(c.email);
  const owner = user?.id ?? null;
  const id = createHash('sha256').update(requestId).digest('hex').slice(0, 16);
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([owner, data]))
    .digest('hex');
  const products = await catalog(q, true);
  const [existing] = await q('SELECT data FROM ac_orders WHERE id=?', [id]);
  if (existing) {
    const record = JSON.parse(existing.data);
    check(record.fingerprint === fingerprint, 'Please start checkout again.', 409);
    return record.order;
  }
  const lines = items.map((item) => line(products, item));
  const subtotal = lines.reduce((sum, x) => sum + x.quantity * x.price, 0);
  const totals = quote(subtotal, code, shippingMethod);
  check(totals.total === data.totals?.total, 'Prices changed. Refresh your cart before ordering.', 409);
  const order = {
    orderNumber: 'AC-' + id.toUpperCase(),
    customerName,
    phone: phone(c.phone),
    email: contact,
    shippingAddress: `${street}, ${city}, ${state} - ${pincode}`,
    createdAt: new Date().toISOString(),
    shippingMethod,
    items: lines,
    totals,
    paymentMethod: 'Cash on delivery',
    paymentStatus: 'PENDING_COD',
    orderStatus: 'Confirmed',
    trackingNumber: '',
  };
  await q('INSERT INTO ac_orders VALUES(?,?,?,?)', [
    id,
    owner,
    order.createdAt,
    JSON.stringify({ order, fingerprint }),
  ]);
  await save(q, products);
  return order;
}

export async function changeStatus(q, number, { status, trackingNumber, collected, expectedStatus }) {
  const products = await catalog(q, true);
  check(/^AC-[A-F0-9]{16}$/.test(number));
  const id = number.slice(3).toLowerCase();
  const [row] = await q('SELECT data FROM ac_orders WHERE id=?', [id]);
  check(row, 'Order not found', 404);
  const record = JSON.parse(row.data),
    { order } = record;
  const statuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  check(statuses.includes(status));
  if (expectedStatus !== undefined)
    check(expectedStatus === order.orderStatus, 'Order changed. Refresh and retry.', 409);
  if (order.orderStatus !== status) {
    check(
      statuses.indexOf(status) > statuses.indexOf(order.orderStatus),
      'Order cannot move backwards.',
      409,
    );
    check(!['Cancelled', 'Delivered'].includes(order.orderStatus), 'Order already closed', 409);
    if (status === 'Cancelled') {
      for (const item of order.items) {
        for (const sku of item.variant === bundle ? [item.id, ...extras] : [item.id]) {
          const p = products.find((p) => p.id === sku);
          if (p) {
            p.stockCount += item.quantity;
            p.inStock = true;
          }
        }
      }
      await save(q, products);
      order.paymentStatus = 'CANCELLED';
    }
    order.orderStatus = status;
  }
  if (trackingNumber !== undefined && status !== 'Cancelled')
    order.trackingNumber = trackingNumber === '' ? '' : field(trackingNumber, 80);
  if (collected === true) {
    check(
      status === 'Delivered' && order.paymentMethod === 'Cash on delivery',
      'Only delivered COD orders can be marked collected.',
      409,
    );
    order.paymentStatus = 'PAID';
    order.collectedAt ??= new Date().toISOString();
  }
  await q('UPDATE ac_orders SET data=? WHERE id=?', [JSON.stringify(record), id]);
  return order;
}
