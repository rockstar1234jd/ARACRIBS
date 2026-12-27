import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { quote } from '../src/utils/pricing.js';

// Never connect the automated test suite to the production database.
Object.assign(process.env, {
  SQLITE_PATH: ':memory:',
  DATABASE_URL: '',
  POSTGRES_URL: '',
  VERCEL: '',
  DOTENV_CONFIG_PATH: '.env.test',
});
const { default: app } = await import('../server/app.js');
const { transaction, closeDB } = await import('../server/database.js');
let base, server, customer, admin;
const buyer = { email: 'shop@example.test', name: 'Test Buyer', password: randomUUID() };
const address = { street: 'Test Lane', city: 'Pune', state: 'Maharashtra', pincode: '411001' };
const order = () => ({
  requestId: randomUUID(),
  items: [{ id: 'treehouse-switch-446', quantity: 1 }],
  customer: {
    ...address,
    address: address.street,
    firstName: 'Test',
    lastName: 'Buyer',
    phone: '9876543210',
    email: buyer.email,
  },
  paymentMethod: 'cod',
  code: 'CRIB10',
  totals: quote(3299, 'CRIB10'),
});
async function call(path, method = 'GET', body, cookie = '', status = 200) {
  const res = await fetch(base + path, {
    method,
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  assert.equal(res.status, status, path + ' ' + JSON.stringify(json?.error));
  return { json, cookie: res.headers.get('set-cookie')?.split(';')[0], headers: res.headers };
}
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const created = await call('auth/register', 'POST', buyer, '', 201);
  assert.match(created.headers.get('set-cookie'), /HttpOnly/);
  customer = created.cookie;
  const staff = { ...buyer, email: 'ops@example.test' };
  await call('auth/register', 'POST', staff, '', 201);
  await transaction((q) => q("UPDATE ac_users SET role='admin' WHERE email=?", [staff.email]));
  admin = (await call('auth/login', 'POST', staff)).cookie;
});
after(async () => {
  server.close();
  await closeDB();
});

test('customer profile, saved address, staff permissions and logout', async () => {
  assert.deepEqual((await call('health')).json, {
    status: 'ONLINE',
    database: process.env.DATABASE_URL ? 'PostgreSQL' : 'SQLite',
  });
  const { json: u } = await call('auth/me', 'GET', undefined, customer);
  assert.equal(u.role, 'customer');
  assert.equal(u.hash, undefined);
  await call('admin/analytics', 'GET', undefined, customer, 403);
  await call('orders', 'GET', undefined, '', 401);
  await call('auth/address', 'PUT', address, customer);
  assert.deepEqual((await call('auth/me', 'GET', undefined, customer)).json.address, address);
  const other = (await call('auth/login', 'POST', buyer)).cookie;
  await call('auth/logout', 'POST', {}, other);
  assert.equal((await call('auth/me', 'GET', undefined, other)).json, null);
});
test('checkout validates shipping, price, variants and payment, rolls back on errors', async () => {
  const data = order();
  await call('orders', 'POST', { ...data, paymentMethod: 'card' }, customer, 400);
  await call('orders', 'POST', { ...data, totals: { total: 0 } }, customer, 409);
  await call(
    'orders',
    'POST',
    { ...data, items: [...data.items, { id: 'missing', quantity: 1 }] },
    customer,
    409,
  );
  const { json: p } = await call('products/treehouse-switch-446');
  assert.equal(p.stockCount, 14);
  assert.equal(data.totals.total, 3216);
  data.items[0].variant = p.lidVariants[1].name;
  data.shippingMethod = 'express';
  data.totals = quote(3699, data.code, 'express');
  const send = () => call('orders', 'POST', data, customer, 201);
  const [a, b] = await Promise.all([send(), send()]);
  assert.equal(a.json.order.orderNumber, b.json.order.orderNumber);
  assert.equal(a.json.order.paymentStatus, 'PENDING_COD');
  assert.equal((await call('products/' + p.id)).json.stockCount, 13);
  assert.equal((await call('orders', 'GET', undefined, customer)).json.length, 1);
  const route = 'orders/' + a.json.order.orderNumber + '/status';
  await call(route, 'PATCH', { status: 'Shipped', trackingNumber: 'TEST123' }, admin);
  for (let i = 0; i < 2; i++) await call(route, 'PATCH', { status: 'Cancelled' }, admin);
  assert.equal((await call('products/' + p.id)).json.stockCount, 14);
});
test('guest checkout stays separate from customer with same email, concurrent orders respect stock', async () => {
  const { json: p } = await call('products', 'POST', { name: 'Test', price: 600, stockCount: 1 }, admin, 201);
  const send = async () =>
    fetch(base + 'orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...order(), items: [{ id: p.id, quantity: 1 }], totals: quote(600, 'CRIB10') }),
    });
  assert.deepEqual((await Promise.all([send(), send()])).map((r) => r.status).sort(), [201, 409]);
  assert.equal((await call('orders', 'GET', undefined, customer)).json.length, 1);
  assert.equal((await call('admin/analytics', 'GET', undefined, admin)).json.totalOrders, 2);
  assert.equal((await call('products/' + p.id)).json.inStock, false);
  await call('products/' + p.id, 'PUT', { price: 500, stockCount: 3 }, admin);
  await call('products/' + p.id, 'DELETE', {}, admin, 409);
  const active = (await call('orders', 'GET', undefined, admin)).json.find((o) => o.items[0].id === p.id);
  const route = 'orders/' + active.orderNumber + '/status';
  await call(route, 'PATCH', { status: 'Processing', collected: true }, admin, 409);
  await call(route, 'PATCH', { status: 'Shipped', trackingNumber: 'REAL123' }, admin);
  await call(route, 'PATCH', { status: 'Confirmed' }, admin, 409);
  const paid = await call(route, 'PATCH', { status: 'Delivered', collected: true }, admin);
  assert.equal(paid.json.order.paymentStatus, 'PAID');
  assert.equal(paid.json.order.trackingNumber, 'REAL123');
  await call('products/' + p.id, 'PUT', { expectedStock: 1, stockCount: 6 }, admin, 409);
  await call('products/' + p.id, 'DELETE', {}, admin);
  await call('products/' + p.id, 'GET', undefined, '', 404);
});
test('quiz bundle reserves all components, newsletter is idempotent', async () => {
  const data = order();
  data.items[0].variant = 'Complete Bioactive 3-Piece Kit (15% Off)';
  data.totals = quote(Math.round((3299 + 899 + 1199) * 0.85), 'CRIB10');
  await call('orders', 'POST', data, customer, 201);
  assert.equal((await call('products/arachnidirt-original-4qt')).json.stockCount, 87);
  assert.equal((await call('products/virgin-cork-bark-round-6in')).json.stockCount, 36);
  for (let i = 0; i < 2; i++) await call('newsletter', 'POST', { email: buyer.email });
});

test('administrator password change retires old sessions and requires current password', async () => {
  const password = randomUUID();
  const body = { currentPassword: buyer.password, password };
  await call('admin/password', 'PUT', body, customer, 403);
  await call('admin/password', 'PUT', { ...body, currentPassword: 'invalid' }, admin, 400);
  await call('admin/password', 'PUT', body, admin);
  await call('admin/analytics', 'GET', undefined, admin, 403);
  const email = 'ops@example.test';
  await call('auth/login', 'POST', { email, password: buyer.password }, '', 401);
  assert.equal((await call('auth/login', 'POST', { email, password })).json.user.role, 'admin');
});
