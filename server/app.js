import express from 'express';
import bcrypt from 'bcryptjs';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomBytes, createHash, randomUUID } from 'node:crypto';
import { transaction, catalog, save, hosted } from './database.js';
import {
  bundle,
  extras,
  check,
  field,
  phone,
  email,
  address,
  product,
  placeOrder,
  changeStatus,
} from './shop.js';

const app = express();
export default app;
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use('/api', helmet(), express.json({ limit: '32kb' }));
const ttl = 7 * 86400000;
const cookie = {
  path: '/api',
  httpOnly: true,
  sameSite: 'lax',
  secure: !!process.env.VERCEL || process.env.SECURE_COOKIES === 'true',
};
const digest = (token) => createHash('sha256').update(token).digest('hex');
function publicUser(row) {
  const { id, email, name, phone, role, created, address } = row;
  return { id, email, name, phone, role, createdAt: created, address: JSON.parse(address) };
}

app.use('/api', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    check(req.is('application/json') && req.get('Sec-Fetch-Site') !== 'cross-site', 'Invalid request.', 403);
    if (req.get('Origin'))
      check(
        URL.canParse(req.get('Origin')) && new URL(req.get('Origin')).host === req.get('host'),
        'Origin mismatch.',
        403,
      );
    check(req.body && !Array.isArray(req.body));
  }
  const raw = req.get('Cookie')?.match(/(?:^|;\s*)ac_session=([0-9a-f]{64})(?:;|$)/)?.[1];
  if (raw) {
    req.sid = digest(raw);
    const [u] = await transaction((q) =>
      q('SELECT u.* FROM ac_users u JOIN ac_sessions s ON u.id=s.owner WHERE s.digest=? AND s.expires>?', [
        req.sid,
        Date.now(),
      ]),
    );
    if (u) req.user = publicUser(u);
    else res.clearCookie('ac_session', cookie);
  }
  next();
});
const member = (req, res, next) => {
  check(req.user, 'Please sign in.', 401);
  next();
};
const admin = (req, res, next) => {
  check(req.user?.role === 'admin', 'Administrator required.', 403);
  next();
};
const limited = (limit) =>
  rateLimit({
    windowMs: 900000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try later.' },
  });
app.get('/api/health', async (req, res) => {
  const [row] = await transaction((q) => q('SELECT id FROM ac_catalog WHERE id=1'));
  check(row, 'Store unavailable.', 503);
  res.json({ status: 'ONLINE', database: hosted ? 'PostgreSQL' : 'SQLite' });
});
app.use(['/api/auth/register', '/api/auth/login'], limited(20));
app.post(['/api/auth/register', '/api/auth/login'], async (req, res) => {
  const register = req.path.endsWith('/register');
  const { password } = req.body,
    mail = email(req.body.email);
  check(
    typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72,
    'Use 8 to 72 bytes for your password.',
  );
  const token = randomBytes(32).toString('hex');
  let user;
  if (register) {
    user = {
      id: randomUUID(),
      name: field(req.body.name),
      email: mail,
      phone: req.body.phone ? phone(req.body.phone) : '',
      role: 'customer',
      created: new Date().toISOString(),
      address: '{}',
      hash: await bcrypt.hash(password, 12),
    };
  } else {
    [user] = await transaction((q) => q('SELECT * FROM ac_users WHERE email=?', [mail]));
    check(user && (await bcrypt.compare(password, user.hash)), 'Invalid email or password.', 401);
  }
  await transaction(async (q) => {
    if (register) {
      const inserted = await q(
        'INSERT INTO ac_users(id,email,name,phone,role,hash,address,created) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id',
        [user.id, user.email, user.name, user.phone, user.role, user.hash, user.address, user.created],
      );
      check(inserted.length, 'Email already registered.', 409);
    }
    if (!register) {
      const [current] = await q('SELECT hash,role FROM ac_users WHERE id=?' + (hosted ? ' FOR UPDATE' : ''), [
        user.id,
      ]);
      check(current?.hash === user.hash && current.role === user.role, 'Please sign in again.', 401);
    }
    await q('DELETE FROM ac_sessions WHERE expires<=? OR digest=?', [Date.now(), req.sid || '']);
    await q('INSERT INTO ac_sessions VALUES(?,?,?)', [digest(token), user.id, Date.now() + ttl]);
  });
  res
    .cookie('ac_session', token, { ...cookie, maxAge: ttl })
    .status(register ? 201 : 200)
    .json({ user: publicUser(user) });
});
app.get('/api/auth/me', (req, res) => res.json(req.user || null));
app.post('/api/auth/logout', async (req, res) => {
  if (req.sid) await transaction((q) => q('DELETE FROM ac_sessions WHERE digest=?', [req.sid]));
  res.clearCookie('ac_session', cookie).json({ ok: true });
});
app.put('/api/admin/password', admin, limited(8), async (req, res) => {
  const { currentPassword, password } = req.body;
  check(typeof currentPassword === 'string' && Buffer.byteLength(currentPassword) <= 72);
  check(
    typeof password === 'string' &&
      password.length >= 12 &&
      Buffer.byteLength(password) <= 72 &&
      password !== currentPassword,
    'Choose a different password with at least 12 characters and at most 72 bytes.',
  );
  const [user] = await transaction((q) => q('SELECT hash FROM ac_users WHERE id=?', [req.user.id]));
  check(user && (await bcrypt.compare(currentPassword, user.hash)), 'Current password is incorrect.', 400);
  const hash = await bcrypt.hash(password, 12);
  await transaction(async (q) => {
    const rows = await q("UPDATE ac_users SET hash=? WHERE id=? AND hash=? AND role='admin' RETURNING id", [
      hash,
      req.user.id,
      user.hash,
    ]);
    check(rows.length, 'Please sign in again.', 401);
    await q('DELETE FROM ac_sessions WHERE owner=?', [req.user.id]);
  });
  res.clearCookie('ac_session', cookie).json({ ok: true });
});
app.put('/api/auth/address', member, async (req, res) => {
  const data = address(req.body);
  await transaction((q) =>
    q('UPDATE ac_users SET address=? WHERE id=?', [JSON.stringify(data), req.user.id]),
  );
  res.json({ ...req.user, address: data });
});
app.post('/api/newsletter', limited(15), async (req, res) => {
  await transaction((q) =>
    q('INSERT INTO ac_news VALUES(?) ON CONFLICT DO NOTHING', [email(req.body.email)]),
  );
  res.json({ ok: true });
});
app.get('/api/products', async (req, res) => {
  const all = await transaction((q) => catalog(q));
  const { category, search = '' } = req.query;
  res.json(
    all.filter(
      (p) =>
        (!category || category === 'all' || category === p.category) &&
        (p.name + ' ' + p.tagline).toLowerCase().includes(String(search).toLowerCase()),
    ),
  );
});
app.get('/api/products/:id', async (req, res) => {
  const item = (await transaction((q) => catalog(q))).find((p) => p.id === req.params.id);
  check(item, 'Product not found', 404);
  res.json(item);
});
async function edit(req, res) {
  const item = await transaction(async (q) => {
    const products = await catalog(q, true);
    let result;
    if (req.method === 'POST') {
      result = product(req.body);
      products.unshift(result);
    } else {
      const idx = products.findIndex((p) => p.id === req.params.id);
      check(idx >= 0, 'Product not found', 404);
      const before = products[idx];
      if (req.body.expectedStock !== undefined)
        check(
          req.body.expectedStock === before.stockCount,
          'Stock changed. Refresh inventory and retry.',
          409,
        );
      if (req.method === 'DELETE') {
        const rows = await q('SELECT data FROM ac_orders');
        check(
          !rows.some((row) => {
            const { order } = JSON.parse(row.data);
            return (
              !['Cancelled', 'Delivered'].includes(order.orderStatus) &&
              order.items.some(
                (line) => line.id === before.id || (line.variant === bundle && extras.includes(before.id)),
              )
            );
          }),
          'This product belongs to an open order. Set stock to zero to pause sales.',
          409,
        );
        [result] = products.splice(idx, 1);
      } else result = products[idx] = product(req.body, products[idx]);
    }
    await save(q, products);
    return result;
  });
  res.status(req.method === 'POST' ? 201 : 200).json(item);
}
app.post('/api/products', admin, edit);
app.put('/api/products/:id', admin, edit);
app.delete('/api/products/:id', admin, edit);

async function listOrders(q, user) {
  const all = user.role === 'admin';
  const rows = await q(
    'SELECT data FROM ac_orders ' + (all ? '' : 'WHERE owner=? ') + 'ORDER BY created DESC',
    all ? [] : [user.id],
  );
  return rows.map((r) => JSON.parse(r.data).order);
}
app.get('/api/orders', member, async (req, res) =>
  res.json(await transaction((q) => listOrders(q, req.user))),
);
app.post('/api/orders', limited(30), async (req, res) => {
  const order = await transaction((q) => placeOrder(q, req.body, req.user));
  res.status(201).json({ order });
});
app.patch('/api/orders/:number/status', admin, async (req, res) => {
  res.json({ order: await transaction((q) => changeStatus(q, req.params.number, req.body)) });
});
app.get('/api/admin/analytics', admin, async (req, res) => {
  res.json(
    await transaction(async (q) => {
      const orders = await listOrders(q, req.user);
      const [{ n }] = await q('SELECT COUNT(*) AS n FROM ac_users');
      const [news] = await q('SELECT COUNT(*) AS n FROM ac_news');
      return {
        subscribers: Number(news.n),
        totalProducts: (await catalog(q)).length,
        totalOrders: orders.length,
        totalUsers: Number(n),
        recentOrders: orders.slice(0, 5),
        totalRevenue: orders.reduce(
          (sum, o) => (o.orderStatus === 'Cancelled' ? sum : sum + o.totals.total),
          0,
        ),
      };
    }),
  );
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));
app.use((err, req, res, next) => {
  const status = err.httpCode || (err.status === 413 ? 413 : err.status === 400 ? 400 : 503);
  if (status === 503) console.error('Service unavailable', err.code || err.name);
  res.status(status).json({
    error: err.httpCode
      ? err.message
      : status === 503
        ? 'Store unavailable. Please try again later.'
        : 'Invalid request.',
  });
});
