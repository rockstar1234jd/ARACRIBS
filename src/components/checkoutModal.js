import { quote } from '../utils/pricing.js';
import { escapeHTML } from '../utils/storage.js';
import { cartState, discountState, api, userState } from '../utils/storage.js';
import { formatPrice } from '../utils/currency.js';
import { renderProductVisual } from '../utils/productVisuals.js';

export class CheckoutModal {
  constructor() {
    this.modalEl = document.getElementById('checkoutModalContainer');
    if (!this.modalEl) {
      this.createModalDOM();
    } else {
      this.modalEl.className = 'modal-backdrop hidden';
    }
    this.currentStep = 1; // 1: Shipping, 2: Payment, 3: Success Confirmation
    this.shippingMethod = 'standard';
    this.initCustomerData();
    this.completedOrder = null;

    this.bindEvents();
  }

  createModalDOM() {
    const el = document.createElement('div');
    el.id = 'checkoutModalContainer';
    el.className = 'modal-backdrop hidden';
    document.body.appendChild(el);
    this.modalEl = el;
  }

  initCustomerData() {
    const user = userState.get();
    const addr = user?.address || {};

    this.customerData = {
      firstName: user?.name?.split(' ')[0] || '',
      lastName: user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      country: 'India',
    };
  }

  open() {
    const cart = cartState.get();
    if (cart.length === 0) {
      window.dispatchEvent(new CustomEvent('toast:show', { detail: { message: 'Your cart is empty!' } }));
      return;
    }
    this.initCustomerData();
    this.shippingMethod = 'standard';
    this.currentStep = 1;
    this.completedOrder = null;
    this.render();
    this.modalEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  close() {
    if (this.pending) return;
    this.modalEl.classList.add('hidden');
    document.body.style.overflow = '';
  }

  calculateTotals() {
    return quote(cartState.subtotal(), discountState.get()?.code, this.shippingMethod);
  }
  render() {
    const cart = cartState.get();
    const { subtotal, discountAmount, shippingCost, tax, total } = this.calculateTotals();

    if (this.currentStep === 3 && this.completedOrder) {
      this.renderOrderSuccess();
      return;
    }

    this.reviewedTotal = total;
    this.modalEl.innerHTML = `
      <div class="modal-dialog checkout-modal-dialog">
        <button class="modal-close-btn" id="checkoutCloseBtn" aria-label="Close checkout">&times;</button>

        <div class="checkout-grid">
          <!-- Main Checkout Form Steps -->
          <div class="checkout-main-col">
            <div class="checkout-brand-header">
              <div class="checkout-brand-group">
                <span class="checkout-logo">ARACRIBS</span>
                <span class="inr-guarantee-tag">CHECKOUT</span>
              </div>
              <div class="checkout-steps-pill">
                <span class="step-indicator ${this.currentStep === 1 ? 'active' : 'completed'}">1. Address</span>
                <span class="step-separator">›</span>
                <span class="step-indicator ${this.currentStep === 2 ? 'active' : ''}">2. Payment</span>
                <span class="step-separator">›</span>
                <span class="step-indicator ${this.currentStep === 3 ? 'active' : ''}">3. Receipt</span>
              </div>
            </div>

            ${
              this.currentStep === 1
                ? `
              <!-- Step 1: Shipping Address -->
              <div class="checkout-step-content">
                <div class="step-title-row">
                  <div>
                    <h3>1. Delivery address</h3>
                    <p class="step-sub">Ships in double-walled shockproof impact foam packaging.</p>
                  </div>
                </div>

                <form id="shippingForm" class="checkout-form">
                  <div class="form-row two-col">
                    <div class="form-group">
                      <label>First Name</label>
                      <input type="text" id="chkFirstName" required placeholder="Aditya" value="${escapeHTML(this.customerData.firstName)}" />
                    </div>
                    <div class="form-group">
                      <label>Last Name</label>
                      <input type="text" id="chkLastName" required placeholder="Sharma" value="${escapeHTML(this.customerData.lastName)}" />
                    </div>
                  </div>

                  <div class="form-row two-col">
                    <div class="form-group">
                      <label>Email Address</label>
                      <input type="email" id="chkEmail" required placeholder="aditya@example.com" value="${escapeHTML(this.customerData.email)}" />
                    </div>
                    <div class="form-group">
                      <label>WhatsApp / Phone Number</label>
                      <input type="tel" id="chkPhone" required placeholder="+91 98765 43210" value="${escapeHTML(this.customerData.phone)}" />
                    </div>
                  </div>

                  <div class="form-row">
                    <div class="form-group">
                      <label>Street Address / Flat / Floor / Colony</label>
                      <input type="text" id="chkAddress" required placeholder="Flat 402, Lotus Enclave, Bellandur" value="${escapeHTML(this.customerData.address)}" />
                    </div>
                  </div>

                  <div class="form-row three-col">
                    <div class="form-group">
                      <label>City</label>
                      <input type="text" id="chkCity" required placeholder="Bengaluru" value="${escapeHTML(this.customerData.city)}" />
                    </div>
                    <div class="form-group">
                      <label>State</label>
                      <input type="text" id="chkState" required placeholder="Karnataka" value="${escapeHTML(this.customerData.state)}" />
                    </div>
                    <div class="form-group">
                      <label>PIN Code (6 Digits)</label>
                      <input type="text" id="chkZip" required pattern="[0-9]{6}" maxlength="6" placeholder="560103" value="${escapeHTML(this.customerData.pincode)}" />
                    </div>
                  </div>

                  <!-- Delivery Method Selection -->
                  <div class="shipping-method-section">
                    <label class="form-label-header">Select Delivery Speed</label>
                    <label class="shipping-radio-card ${this.shippingMethod === 'standard' ? 'selected' : ''}">
                      <input type="radio" name="shippingMethod" value="standard" ${this.shippingMethod === 'standard' ? 'checked' : ''} />
                      <div class="radio-info">
                        <strong>Standard Surface Express (Cocoon Foam Padded)</strong>
                        <small>3-5 business days via BlueDart / Delhivery Surface</small>
                      </div>
                      <span class="radio-price">${subtotal >= 2500 || discountState.get()?.freeShipping ? 'FREE' : formatPrice(199)}</span>
                    </label>

                    <label class="shipping-radio-card ${this.shippingMethod === 'express' ? 'selected' : ''}">
                      <input type="radio" name="shippingMethod" value="express" ${this.shippingMethod === 'express' ? 'checked' : ''} />
                      <div class="radio-info">
                        <strong>Priority Safe-Transit Air Cargo</strong>
                        <small>1-2 business days with 100% Zero-Crack Cast Acrylic Replacement Guarantee</small>
                      </div>
                      <span class="radio-price">+${formatPrice(299)}</span>
                    </label>
                  </div>

                  <button type="submit" class="btn btn-primary btn-block checkout-next-btn">
                    Review order (${formatPrice(total)}) →
                  </button>
                </form>
              </div>
            `
                : `
              <!-- Step 2: Indian Payment Options -->
              <div class="checkout-step-content">
                <div class="step-title-row">
                  <div>
                    <h3>2. Review your order</h3>
                    <p class="step-sub">Check your details before placing this order.</p>
                  </div>
                  <button class="btn btn-outline btn-xs" id="backToShippingBtn">← Edit Address</button>
                </div>

                <div class="shipping-summary-chip">
                  <span>📍 Deliver to: <strong>${escapeHTML(this.customerData.firstName)} ${escapeHTML(this.customerData.lastName)}</strong> (${escapeHTML(this.customerData.address)}, ${escapeHTML(this.customerData.city)} - ${escapeHTML(this.customerData.pincode)})</span>
                </div>


                <div class="cod-box">
                  <h4>Cash on delivery</h4>
                  <p>Pay ${formatPrice(total)} on delivery, including the ₹99 handling fee.</p>
                </div>
                <p role="alert" id="orderError"></p>
                <button class="btn btn-primary btn-block" id="payNowBtn">Place order · ${formatPrice(total)}</button>
              </div>
            `
            }
          </div>

          <!-- Order Summary Sidebar -->
          <div class="checkout-summary-col">
            <h4 class="summary-col-title">Habitat Cart (${cartState.count()} items)</h4>

            <div class="checkout-items-scroll">
              ${cart
                .map(
                  (item) => `
                <div class="chk-item-row">
                  <div class="chk-item-thumb">
                    ${renderProductVisual(item.type || 'slider', item.id, { height: '50px' })}
                    <span class="chk-item-qty">${item.quantity}</span>
                  </div>
                  <div class="chk-item-info">
                    <div class="chk-item-name">${escapeHTML(item.name)}</div>
                    <small class="chk-item-variant">${escapeHTML(item.variant)}</small>
                  </div>
                  <div class="chk-item-price">${formatPrice(item.price * item.quantity)}</div>
                </div>
              `,
                )
                .join('')}
            </div>

            <div class="chk-totals-table">
              <div class="chk-line">
                <span>Subtotal</span>
                <span>${formatPrice(subtotal)}</span>
              </div>

              ${
                discountAmount > 0
                  ? `
                <div class="chk-line discount-line">
                  <span>Coupon Discount</span>
                  <span class="text-accent">-${formatPrice(discountAmount)}</span>
                </div>
              `
                  : ''
              }

              <div class="chk-line">
                <span>All India Courier</span>
                <span>${shippingCost === 0 ? '<strong class="text-accent">FREE</strong>' : formatPrice(shippingCost)}</span>
              </div>

<div class="chk-line"><span>COD handling</span><span>₹99</span></div>
              <div class="chk-line">
                <span>GST (5% SGST+CGST)</span>
                <span>${formatPrice(tax)}</span>
              </div>

              <div class="chk-line total-line">
                <strong>Grand Total (INR)</strong>
                <strong class="grand-total-val text-accent">${formatPrice(total)}</strong>
              </div>
            </div>

            <div class="checkout-guarantees">
              <div class="guarantee-badge">
                🛡️ <strong>Cast Acrylic Transit Guarantee:</strong> 100% zero-crack policy with immediate free replacements across India.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindStepActions();
  }

  bindEvents() {
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modalEl.classList.contains('hidden')) {
        this.close();
      }
    });
  }

  bindStepActions() {
    const closeBtn = document.getElementById('checkoutCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => this.close());

    const form = document.getElementById('shippingForm');
    form?.addEventListener('input', () => {
      for (const key of ['FirstName', 'LastName', 'Email', 'Phone', 'Address', 'City', 'State', 'Zip']) {
        this.customerData[key === 'Zip' ? 'pincode' : key[0].toLowerCase() + key.slice(1)] =
          document.getElementById('chk' + key).value;
      }
    });
    form?.addEventListener('change', (e) => {
      if (e.target.name === 'shippingMethod') {
        const top = this.modalEl.firstElementChild.scrollTop;
        this.shippingMethod = e.target.value;
        this.render();
        this.modalEl.firstElementChild.scrollTop = top;
      }
    });
    // Step 1: Submit shipping form
    const shipForm = document.getElementById('shippingForm');
    if (shipForm) {
      shipForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.customerData.firstName = document.getElementById('chkFirstName').value.trim();
        this.customerData.lastName = document.getElementById('chkLastName').value.trim();
        this.customerData.email = document.getElementById('chkEmail').value.trim();
        this.customerData.phone = document.getElementById('chkPhone').value.trim();
        this.customerData.address = document.getElementById('chkAddress').value.trim();
        this.customerData.city = document.getElementById('chkCity').value.trim();
        this.customerData.state = document.getElementById('chkState').value.trim();
        this.customerData.pincode = document.getElementById('chkZip').value.trim();

        this.currentStep = 2;
        this.render();
      });
    }

    const back = document.getElementById('backToShippingBtn');
    back?.addEventListener('click', () => {
      this.currentStep = 1;
      this.render();
    });
    const pay = document.getElementById('payNowBtn');
    pay?.addEventListener('click', async () => {
      if (this.pending) return;
      this.pending = pay.disabled = back.disabled = true;
      try {
        if (this.calculateTotals().total !== this.reviewedTotal) {
          this.render();
          document.getElementById('orderError').textContent = 'Cart updated. Please review the new total.';
          return;
        }
        const payload = {
          customer: this.customerData,
          shippingMethod: this.shippingMethod,
          paymentMethod: 'cod',
          items: cartState.get().map(({ id, variant, quantity }) => ({ id, variant, quantity })),
          totals: this.calculateTotals(),
          code: discountState.get()?.code,
        };
        const snapshot = JSON.stringify(payload);
        if (snapshot !== this.snapshot) {
          this.requestId =
            crypto.randomUUID?.() ||
            [...crypto.getRandomValues(new Uint8Array(18))]
              .map((x) => x.toString(16).padStart(2, '0'))
              .join('');
          this.snapshot = snapshot;
        }
        this.completedOrder = await api.createOrder({ ...payload, requestId: this.requestId });
        this.snapshot = null;
        this.currentStep = 3;
        cartState.clear();
        discountState.remove();
        window.dispatchEvent(new Event('catalog:refresh'));
        this.render();
      } catch (err) {
        document.getElementById('orderError').textContent = err.message;
        window.dispatchEvent(new Event('catalog:refresh'));
      } finally {
        this.pending = pay.disabled = back.disabled = false;
      }
    });
  }
  renderOrderSuccess() {
    const o = this.completedOrder;
    if (!o) return;

    this.modalEl.innerHTML = `
      <div class="modal-dialog checkout-success-dialog">
        <button class="modal-close-btn" id="successCloseBtn" aria-label="Close dialog">&times;</button>

        <div class="order-success-content">
          <div class="success-icon-wrap">
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#00e676" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>

          <span class="success-tag">ORDER CONFIRMED</span>
          <h2 class="order-number-title">Order ${o.orderNumber}</h2>
          <p class="order-subtext">Dhanyavaad, ${o.customerName || o.customer?.firstName || 'Keeper'}! Your precision acrylic habitat is booked and scheduled for courier dispatch.</p>

          <div class="order-receipt-card" id="printableReceiptArea">
            <div class="receipt-header-row">
              <div>
                <h4>Aracribs India • Order summary</h4>
              </div>
              <div class="invoice-number-pill">#INV-${o.orderNumber}</div>
            </div>

            <div class="receipt-items-list mt-3">
              ${o.items
                .map(
                  (item) => `
                <div class="receipt-item-row">
                  <span>${item.quantity}x ${item.name} <small class="text-muted">(${item.variant || 'Standard'})</small></span>
                  <strong>${formatPrice(item.price * item.quantity)}</strong>
                </div>
              `,
                )
                .join('')}
            </div>

            <div class="receipt-summary-lines">
              <div class="r-line"><span>Subtotal:</span><span>${formatPrice(o.totals.subtotal)}</span></div>
              ${o.totals.discountAmount > 0 ? `<div class="r-line text-accent"><span>Promo Discount:</span><span>-${formatPrice(o.totals.discountAmount)}</span></div>` : ''}
              <div class="r-line"><span>All-India Delivery:</span><span>${o.totals.shippingCost === 0 ? 'FREE' : formatPrice(o.totals.shippingCost)}</span></div>
<div class="r-line"><span>COD handling</span><span>₹99</span></div>
              <div class="r-line"><span>Tax (5%):</span><span>${formatPrice(o.totals.tax)}</span></div>
              <div class="r-line total"><strong>Due on delivery:</strong><strong class="text-accent">${formatPrice(o.totals.total)}</strong></div>
            </div>

            <div class="receipt-footer-stamp">
              <span>Payment Mode: <strong>${o.paymentMethod}</strong> • Status: <strong>Due on delivery</strong></span>
            </div>
          </div>

          <div class="success-actions-row">
            <button class="btn btn-primary" id="continueShoppingBtn">Continue Shopping</button>
            <button class="btn btn-outline" id="printReceiptBtn">🖨️ Print order summary</button>
          </div>
        </div>
      </div>
    `;

    const closeBtn = document.getElementById('successCloseBtn');
    const contBtn = document.getElementById('continueShoppingBtn');
    const printBtn = document.getElementById('printReceiptBtn');
    if (contBtn) contBtn.onclick = () => this.close();

    if (closeBtn) closeBtn.addEventListener('click', () => this.close());

    if (printBtn) printBtn.onclick = () => window.print();
  }
}
