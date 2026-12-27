const STORAGE_KEYS = {
  CART: 'aracribs_cart',
  WISHLIST: 'aracribs_wishlist',
  COMPARE: 'aracribs_compare',
  THEME: 'aracribs_theme',
  DISCOUNT: 'aracribs_discount',
  USER: 'aracribs_user',
  TOKEN: 'aracribs_token',
  ORDERS: 'aracribs_orders',
};

export const getStorageItem = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    // Backward-compatibility check with legacy keys
    const legacyKey = key.replace('aracribs_', 'tc_') + '_v3';
    const legacyRaw = localStorage.getItem(legacyKey);
    return legacyRaw ? JSON.parse(legacyRaw) : fallback;
  } catch (e) {
    console.warn('Storage read error:', e);
    return fallback;
  }
};

export const setStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('Storage write error:', e);
  }
};

// ==========================================
// USER & AUTH STATE
// ==========================================

// Retire browser-persisted credentials and mock order history from the old client.
try {
  for (const key of [STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER, STORAGE_KEYS.ORDERS])
    localStorage.removeItem(key);
} catch {
  /* Storage may be disabled. */
}
let profile = null;
function identify(user) {
  profile = user;
  window.dispatchEvent(new CustomEvent('auth:updated', { detail: user }));
}
export const userState = {
  get: () => profile,
  isLoggedIn: () => !!profile,
  isAdmin: () => profile?.role === 'admin',
  async clear() {
    await request('/auth/logout', 'POST', {});
    identify(null);
  },
  async saveAddress(address) {
    identify(await request('/auth/address', 'PUT', address));
  },
};

export const cartState = {
  get: () => getStorageItem(STORAGE_KEYS.CART, []),
  set: (cart) => setStorageItem(STORAGE_KEYS.CART, cart),
  reprice(products) {
    const cart = cartState.get();
    let changed = false;
    for (const line of cart) {
      const p = products.find((item) => item.id === line.id);
      if (!p) continue;
      const variant = p.lidVariants?.find((v) => v.name === line.variant);
      let price = p.price + (variant?.priceOffset || 0);
      if (line.variant === 'Complete Bioactive 3-Piece Kit (15% Off)') {
        const soil = products.find((item) => item.id === 'arachnidirt-original-4qt');
        const cork = products.find((item) => item.id === 'virgin-cork-bark-round-6in');
        if (!soil || !cork) continue;
        price = Math.round((p.price + soil.price + cork.price) * 0.85);
      }
      if (price !== line.price) {
        line.price = price;
        changed = true;
      }
    }
    if (changed) {
      cartState.set(cart);
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
    }
  },
  add: (item) => {
    const cart = cartState.get();
    const existingIndex = cart.findIndex((i) => i.id === item.id && i.variant === item.variant);
    if (existingIndex > -1) {
      cart[existingIndex].quantity += item.quantity || 1;
    } else {
      cart.push({ ...item, quantity: item.quantity || 1 });
    }
    cartState.set(cart);
    window.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
    return cart;
  },
  updateQuantity: (id, variant, delta) => {
    let cart = cartState.get();
    const item = cart.find((i) => i.id === id && i.variant === variant);
    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart = cart.filter((i) => !(i.id === id && i.variant === variant));
      }
    }
    cartState.set(cart);
    window.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
    return cart;
  },
  remove: (id, variant) => {
    const cart = cartState.get().filter((i) => !(i.id === id && i.variant === variant));
    cartState.set(cart);
    window.dispatchEvent(new CustomEvent('cart:updated', { detail: cart }));
    return cart;
  },
  clear: () => {
    cartState.set([]);
    window.dispatchEvent(new CustomEvent('cart:updated', { detail: [] }));
  },
  count: () => {
    return cartState.get().reduce((sum, item) => sum + (item.quantity || 0), 0);
  },
  subtotal: () => {
    return cartState.get().reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
};

// ==========================================
// WISHLIST & COMPARE
// ==========================================
export const wishlistState = {
  get: () => getStorageItem(STORAGE_KEYS.WISHLIST, []),
  toggle: (productId) => {
    let list = wishlistState.get();
    const exists = list.includes(productId);
    if (exists) {
      list = list.filter((id) => id !== productId);
    } else {
      list.push(productId);
    }
    setStorageItem(STORAGE_KEYS.WISHLIST, list);
    window.dispatchEvent(new CustomEvent('wishlist:updated', { detail: list }));
    return !exists;
  },
  has: (productId) => wishlistState.get().includes(productId),
};

export const compareState = {
  get: () => getStorageItem(STORAGE_KEYS.COMPARE, []),
  toggle: (productId) => {
    let list = compareState.get();
    const exists = list.includes(productId);
    if (exists) {
      list = list.filter((id) => id !== productId);
    } else {
      if (list.length >= 3) list.shift();
      list.push(productId);
    }
    setStorageItem(STORAGE_KEYS.COMPARE, list);
    window.dispatchEvent(new CustomEvent('compare:updated', { detail: list }));
    return !exists;
  },
  has: (productId) => compareState.get().includes(productId),
  clear: () => {
    setStorageItem(STORAGE_KEYS.COMPARE, []);
    window.dispatchEvent(new CustomEvent('compare:updated', { detail: [] }));
  },
};

export const discountState = {
  get: () => getStorageItem(STORAGE_KEYS.DISCOUNT, null),
  set: (discount) => {
    setStorageItem(STORAGE_KEYS.DISCOUNT, discount);
    window.dispatchEvent(new CustomEvent('discount:updated', { detail: discount }));
  },
  remove: () => {
    setStorageItem(STORAGE_KEYS.DISCOUNT, null);
    window.dispatchEvent(new CustomEvent('discount:updated', { detail: null }));
  },
};

export const themeState = {
  get: () => getStorageItem(STORAGE_KEYS.THEME, 'dark'),
  set: (theme) => {
    setStorageItem(STORAGE_KEYS.THEME, theme);
    document.documentElement.setAttribute('data-theme', theme);
    window.dispatchEvent(new CustomEvent('theme:updated', { detail: theme }));
  },
};

// Fixed to Indian Rupees (INR)
export const currencyState = {
  get: () => 'INR',
  set: () => {},
};

// ==========================================

async function request(path, method = 'GET', data) {
  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      signal: AbortSignal.timeout(15000),
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error('Could not reach the store. Please check your connection and retry.');
  }
  const result = await response.json().catch(() => {
    throw new Error('Store temporarily unavailable.');
  });
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') identify(null);
    throw Object.assign(new Error(result.error || 'Please try again.'), { status: response.status });
  }
  return result;
}
async function sign(path, body) {
  const result = await request(path, 'POST', body);
  identify(result.user);
  return result;
}
export const api = {
  async restore() {
    identify(await request('/auth/me'));
  },
  register: (name, email, phone, password) => sign('/auth/register', { name, email, phone, password }),
  login: (email, password) => sign('/auth/login', { email, password }),
  getOrders: () => request('/orders'),
  createOrder: async (body) => (await request('/orders', 'POST', body)).order,
  getProducts: () => request('/products'),
  getAnalytics: () => request('/admin/analytics'),
  changePassword: async (data) => {
    await request('/admin/password', 'PUT', data);
    identify(null);
  },
  updateOrderStatus: (number, status, trackingNumber, options = {}) =>
    request('/orders/' + encodeURIComponent(number) + '/status', 'PATCH', {
      status,
      trackingNumber,
      ...options,
    }),
  updateProduct: (id, body) => request('/products/' + id, 'PUT', body),
  createProduct: (body) => request('/products', 'POST', body),
  deleteProduct: (id) => request('/products/' + id, 'DELETE', {}),
  subscribe: (email) => request('/newsletter', 'POST', { email }),
};
export const notifyError = (err) =>
  window.dispatchEvent(new CustomEvent('toast:show', { detail: { message: err.message } }));
export const escapeHTML = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
