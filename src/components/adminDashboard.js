import '../admin.css';
import { api, userState, escapeHTML as e } from '../utils/storage.js';
import { renderProductVisual } from '../utils/productVisuals.js';
import { CATEGORIES } from '../data/products.js';
import {
  createElement,
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  ChartNoAxesCombined,
  UserRound,
  ArrowUpRight,
  LogOut,
  RefreshCw,
  ChevronRight,
  Plus,
  ArrowLeft,
  X,
  Download,
  Search,
  ArrowRight,
  ShieldCheck,
  PackageCheck,
} from 'lucide';

const $ = (s) => document.querySelector(s);
const root = $('#desk'),
  dialog = $('dialog');
const icon = (i) =>
  createElement(i, { width: 19, height: 19, 'stroke-width': 1.7, 'aria-hidden': true }).outerHTML;
const money = (n) => '₹' + n.toLocaleString('en-IN');
const date = (t) =>
  new Date(t).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
const logo = '<a href="/" aria-label="Aracribs store" class="logo"></a>';
const tabs = {
  Overview: LayoutDashboard,
  Orders: ShoppingBag,
  Inventory: Boxes,
  Reports: ChartNoAxesCombined,
  Account: UserRound,
};
const statuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const stock = (p) => (p.stockCount === 0 ? 'Sold out' : p.stockCount <= 5 ? 'Low stock' : 'In stock');
const paid = (o) => o.paymentStatus === 'PAID';
const total = (orders) => orders.reduce((sum, o) => sum + o.totals.total, 0);
const options = (values, current) =>
  values.map((v) => `<option ${current === v ? 'selected' : ''}>${e(v)}</option>`).join('');
const empty = (text, i = PackageCheck) => `<div class="empty">${icon(i)}${text}</div>`;
const field = (label, name, value = '', props = '') =>
  `<label>${label}<input name="${name}" value="${e(value)}" ${props}></label>`;
const failure = '<p class="error" role="alert"></p>';
const password = (label, name = 'password', type = 'current-password') =>
  field(
    label,
    name,
    '',
    `type="password" autocomplete="${type}" required minlength="${type === 'new-password' ? 12 : 8}" maxlength="72"`,
  );
let orders = [],
  products = [],
  stats = {},
  timer,
  busy = false;
const tab = () => (Object.hasOwn(tabs, location.hash.slice(1)) ? location.hash.slice(1) : 'Overview');
function notify(text) {
  clearTimeout(timer);
  $('#notice').textContent = text;
  timer = setTimeout(() => ($('#notice').textContent = ''), 4500);
}
function gate(message = '') {
  dialog.close();
  orders = [];
  products = [];
  stats = {};
  root.innerHTML = `<main class="signin"><div class="scene"><span>Phidippus regius</span></div>
 <section><div class="gate">${logo}
 <div class="eyebrow">${icon(ShieldCheck)} Store administration</div>
 <h1>Staff sign in</h1>
 <form id="login">
 ${field('Email address', 'email', '', 'type="email" required autocomplete="username" placeholder="you@example.com"')}
 ${password('Password')}
 ${failure}
 <button class="primary">Sign in ${icon(ArrowRight)}</button>
 </form><a href="/" class="back">${icon(ArrowLeft)} Back to store</a></div></section></main>`;
  $('.error').textContent = message;
}
function overview() {
  const low = products.filter((p) => p.stockCount <= 5).sort((a, b) => a.stockCount - b.stockCount);
  return `<div class="stats">${metrics([
    ['COD collected', money(total(orders.filter(paid)))],
    ['Awaiting dispatch', orders.filter((o) => statuses.indexOf(o.orderStatus) < 2).length],
    ['Products', products.length],
    ['Low or sold out', low.length],
  ])}</div>
 <div class="columns"><section><header><h2>Latest orders</h2><a href="#Orders">View all ${icon(ChevronRight)}</a></header>
 ${orders.slice(0, 5).map(orderRow).join('') || empty('New orders will appear here.')}</section>
 <section><header><h2>Stock alerts</h2><a href="#Inventory">Inventory ${icon(ChevronRight)}</a></header>
 ${low.slice(0, 5).map(productRow).join('') || empty('All items have more than 5 units.')}</section></div>`;
}
function metrics(values) {
  return values
    .map(([name, value]) => `<article><span>${name}</span><strong>${value}</strong></article>`)
    .join('');
}
function orderRow(o) {
  return `<button class="row" data-order="${e(o.orderNumber)}"><span class="info">${e(o.customerName)}<small>${e(o.orderNumber)} · ${date(o.createdAt)}</small></span><span class="value">${money(o.totals.total)}<small class="${o.orderStatus}">${o.orderStatus}${paid(o) ? ' · Paid' : ''}</small></span>${icon(ChevronRight)}</button>`;
}
function productRow(p) {
  return `<button class="row" data-product="${e(p.id)}"><span class="thumb">${renderProductVisual(p.svgType, p.id)}</span><span class="info">${e(p.name)}<small>${e(p.category)} · ${money(p.price)}</small></span><span class="value">${p.stockCount}<small class="${p.stockCount === 0 ? 'Cancelled' : p.stockCount <= 5 ? 'Confirmed' : 'Delivered'}">${stock(p)}</small></span>${icon(ChevronRight)}</button>`;
}
function listing() {
  const inventory = tab() === 'Inventory';
  return `<section><div class="tools"><div>${icon(Search)}<input type="search" aria-label="Search ${tab()}" placeholder="${inventory ? 'Product or category' : 'Order, customer or tracking number'}"></div>
 <select aria-label="Filter ${tab()}">${options(inventory ? ['All stock', 'In stock', 'Low stock', 'Sold out'] : ['All orders', ...statuses, 'COD due', 'Paid'])}</select></div>
 <div id="rows"></div></section>`;
}
function filter() {
  if (!$('#rows')) return;
  const query = $('.tools input').value.trim().toLowerCase();
  const f = $('.tools select');
  const matches = (...values) => values.join(' ').toLowerCase().includes(query);
  const inventory = tab() === 'Inventory';
  const rows = inventory
    ? products
        .filter((p) => (!f.selectedIndex || stock(p) === f.value) && matches(p.name, p.category, p.id))
        .map(productRow)
    : orders
        .filter(
          (o) =>
            (!f.selectedIndex ||
              o.orderStatus === f.value ||
              (f.value === 'Paid' && paid(o)) ||
              (f.value === 'COD due' && o.orderStatus === 'Delivered' && !paid(o))) &&
            matches(o.orderNumber, o.customerName, o.email, o.phone, o.trackingNumber),
        )
        .map(orderRow);
  $('#rows').innerHTML = rows.join('') || empty('No ' + tab().toLowerCase() + ' matches.', Search);
}
function reports() {
  const active = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const due = active.filter((o) => o.orderStatus === 'Delivered' && !paid(o));
  return `<div class="stats">${metrics([
    ['Order value¹', money(total(active))],
    ['Collected', money(total(active.filter(paid)))],
    ['Delivered COD due', money(total(due))],
    ['Store accounts', stats.totalUsers],
  ])}</div>
 <div class="columns"><section><header><h2>Order breakdown</h2><span>${orders.length} total</span></header>
 ${statuses
   .map((s) => {
     const count = orders.filter((o) => o.orderStatus === s).length;
     return `<div class="line">${s}<progress max="${orders.length || 1}" value="${count}"></progress><b>${count}</b></div>`;
   })
   .join('')}</section>
 <section><h2>All-time totals</h2>
 <div class="line">Units ordered¹<b>${active.flatMap((o) => o.items).reduce((n, i) => n + i.quantity, 0)}</b></div>
 <div class="line">Average order¹<b>${money(Math.round(total(active) / (active.length || 1)))}</b></div>
 <div class="line">Newsletter subscribers<b>${stats.subscribers}</b></div>
 <p>¹ Excludes cancelled orders.</p></section></div>
 <section><h2>Export store data</h2><p>The JSON download includes products, reports and customer order details. Keep it private.</p><button id="export">${icon(Download)} Download JSON</button></section>`;
}
function account() {
  return `<section class="account"><h2>${e(userState.get().name)}</h2><p>${e(userState.get().email)} · Administrator</p>
 <form id="password">${password('Current password', 'currentPassword')}${password('New password · 12 characters minimum', 'password', 'new-password')}${password('Confirm new password', 'confirm', 'new-password')}
 ${failure}<button class="primary">Update password</button></form><p>Changing your password signs you out on every device.</p><button data-exit>${icon(LogOut)} Sign out</button></section>`;
}
function render() {
  if (!userState.isAdmin()) return gate();
  const page = tab();
  const content = {
    Overview: overview,
    Orders: listing,
    Inventory: listing,
    Reports: reports,
    Account: account,
  }[page]();
  root.innerHTML = `<aside>${logo}<nav>${Object.entries(tabs)
    .map(([key, i]) => `<a href="#${key}" ${page === key ? 'aria-current="page"' : ''}>${icon(i)}${key}</a>`)
    .join('')}</nav>
 <footer><a href="/">${icon(ArrowUpRight)} Visit store</a><button data-exit>${icon(LogOut)} Sign out</button></footer></aside>
 <main class="workspace"><header class="top"><div><div class="eyebrow">Aracribs / Admin</div><h1>${page}</h1></div>
 <div class="actions">${page === 'Inventory' ? `<button class="primary" id="new">${icon(Plus)} Add product</button>` : ''}<button id="refresh" aria-label="Refresh data" title="Refresh data">${icon(RefreshCw)}</button><a href="/" aria-label="Visit store">${icon(ArrowUpRight)}</a></div></header>${content}</main>`;
  filter();
}
async function refresh() {
  const [data, items, summary] = await Promise.all([api.getOrders(), api.getProducts(), api.getAnalytics()]);
  orders = data;
  products = items;
  stats = summary;
  render();
}
function open(title, body) {
  dialog.innerHTML = `<header><h2 id="detailTitle">${title}</h2><button id="close" aria-label="Close">${icon(X)}</button></header>${body}`;
  dialog.showModal();
}
function product(p) {
  const adding = !p;
  open(
    adding ? 'Add product' : 'Edit product',
    `<form id="product" data-id="${e(p?.id)}">
 ${field('Product name', 'name', p?.name, 'required maxlength="130"')}
 ${field('Short description', 'tagline', p?.tagline, 'maxlength="300"')}
 <label>Category<select name="category" ${adding ? '' : 'disabled'}>${CATEGORIES.slice(1)
   .map((c) => `<option value="${c.id}" ${p?.category === c.id ? 'selected' : ''}>${e(c.name)}</option>`)
   .join('')}</select></label>
 ${adding ? field('Dimensions (inches)', 'size', '', 'maxlength="100"') + field('Lid style', 'lidStyle', '', 'maxlength="100"') : ''}
 <div class="pair">${field('Base price (₹)', 'price', p?.price, 'type="number" min="1" max="1000000" required')}${field('Units in stock', 'stockCount', p?.stockCount, 'type="number" min="0" max="100000" required')}</div>
 ${failure}<button class="primary">${adding ? 'Create product' : 'Save changes'}</button>
 ${adding ? '' : '<button id="remove" type="button">Delete product</button>'}</form>`,
  );
}
function order(o) {
  const s = o.orderStatus;
  const closed = s === 'Cancelled' || s === 'Delivered';
  const t = o.totals;
  open(
    e(o.orderNumber),
    `<h2>${e(o.customerName)}</h2><p>${e(o.phone)} · ${e(o.email)}<br>${e(o.shippingAddress)}</p><p>${date(o.createdAt)} · ${e(o.shippingMethod)} shipping</p>
 ${o.items.map((i) => `<div class="line"><span>${i.quantity} × ${e(i.name)}<small>${e(i.variant)}</small></span><b>${money(i.price * i.quantity)}</b></div>`).join('')}
 <p>Shipping ${money(t.shippingCost)} · COD ${money(t.codFee)} · Tax ${money(t.tax)} · Discount ${money(t.discountAmount)}</p>
 <div class="line"><strong>${paid(o) ? 'Collected' : s === 'Cancelled' ? 'Cancelled' : 'Cash on delivery'}</strong><b>${money(t.total)}</b></div>
 ${
   s === 'Cancelled'
     ? '<p>Cancelled · stock restored</p>'
     : `<form id="order" data-id="${o.orderNumber}">
 <label>Order status<select name="status">${options(closed ? [s] : statuses.slice(statuses.indexOf(s)), s)}</select></label>
 ${field('Courier tracking number', 'trackingNumber', o.trackingNumber, 'maxlength="80"')}
 ${paid(o) ? '' : `<label class="check" ${s === 'Delivered' ? '' : 'hidden'}><input type="checkbox" name="collected"> I received ${money(t.total)} in full</label>`}
 ${failure}<button class="primary">Save order</button></form>`
 }`,
  );
}
async function run(action, form) {
  if (busy) return;
  busy = true;
  const error = form?.querySelector('.error');
  if (error) error.textContent = '';
  const button = form?.querySelector('button.primary');
  if (button) button.disabled = true;
  try {
    await action();
  } catch (err) {
    if (err.status === 403 || (err.status === 401 && form?.id !== 'login'))
      gate('Please sign in with a staff account.');
    else if (error?.isConnected) error.textContent = err.message;
    else if (!$('.workspace')) gate(err.message);
    else notify(err.message);
  } finally {
    busy = false;
    if (button) button.disabled = false;
  }
}
document.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  const id = form.dataset.id;
  run(async () => {
    switch (form.id) {
      case 'login':
        await api.login(data.email, data.password);
        if (!userState.isAdmin()) return gate('This account has no staff access.');
        return refresh();
      case 'password':
        if (data.password !== data.confirm) throw Error('Passwords do not match.');
        await api.changePassword({ currentPassword: data.currentPassword, password: data.password });
        history.replaceState(null, '', '/admin');
        gate();
        return notify('Password updated. Sign in again.');
      case 'order': {
        if (data.status === 'Cancelled' && !confirm('Cancel this order and return the items to stock?'))
          return;
        const item = orders.find((o) => o.orderNumber === id);
        if (
          data.status === 'Delivered' &&
          item.orderStatus !== 'Delivered' &&
          !confirm('Confirm delivery? This closes the order.')
        )
          return;
        const result = await api.updateOrderStatus(id, data.status, data.trackingNumber.trim(), {
          expectedStatus: item.orderStatus,
          collected: data.collected === 'on',
        });
        Object.assign(item, result.order);
        break;
      }
      case 'product': {
        const { size, ...body } = data;
        body.price = Number(data.price);
        body.stockCount = Number(data.stockCount);
        if (id) {
          const p = products.find((p) => p.id === id);
          Object.assign(p, await api.updateProduct(id, { ...body, expectedStock: p.stockCount }));
        } else products.unshift(await api.createProduct({ ...body, dimensions: { inches: size } }));
        break;
      }
    }
    dialog.close();
    notify('Changes saved');
    if (tab() === 'Overview' || data.status === 'Cancelled') await refresh();
    else filter();
  }, form);
});
document.addEventListener('input', (event) => {
  if (event.target.closest('.tools')) filter();
  if (event.target.name === 'status' && $('.check')) {
    $('.check').hidden = event.target.value !== 'Delivered';
    if ($('.check').hidden) $('.check input').checked = false;
  }
});
document.addEventListener('click', (event) => {
  const action = event.target.closest('button');
  if (!action || busy) return;
  const { order: number, product: id } = action.dataset;
  if (number) order(orders.find((o) => o.orderNumber === number));
  if (id) product(products.find((p) => p.id === id));
  if (action.hasAttribute('data-exit'))
    run(async () => {
      await userState.clear();
      history.replaceState(null, '', '/admin');
      gate();
    });
  switch (action.id) {
    case 'new':
      product();
      break;
    case 'close':
      dialog.close();
      break;
    case 'refresh':
      run(async () => {
        await refresh();
        notify('Up to date');
      });
      break;
    case 'remove':
      run(async () => {
        const id = $('#product').dataset.id;
        if (!confirm('Permanently delete this product? Set stock to zero instead to pause sales.')) return;
        await api.deleteProduct(id);
        dialog.close();
        products = products.filter((p) => p.id !== id);
        filter();
        notify('Product deleted');
      }, $('#product'));
      break;
    case 'export':
      run(async () => {
        await refresh();
        const a = document.createElement('a');
        a.download = 'aracribs-' + new Date().toISOString().slice(0, 10) + '.json';
        a.href = URL.createObjectURL(
          new Blob(
            [JSON.stringify({ exportDate: new Date(), orders, products, analytics: stats }, null, 2)],
            { type: 'application/json' },
          ),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      });
      break;
  }
});
window.addEventListener('hashchange', () => {
  dialog.close();
  if (userState.isAdmin() && stats.totalUsers) {
    render();
    window.scrollTo(0, 0);
  }
});
window.addEventListener('pageshow', (ev) => {
  if (ev.persisted) location.reload();
});
run(async () => {
  await api.restore();
  if (userState.isAdmin()) await refresh();
  else gate(userState.get() ? 'Sign in with your staff account.' : '');
});
