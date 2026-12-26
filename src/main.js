import { header, feature, enhance } from './storefront.js';
import { api, notifyError, escapeHTML } from './utils/storage.js';
// Aracribs - Main Application Orchestrator
import './style.css';
import './store.css';
import { REVIEWS } from './data/products.js';
import { CARE_GUIDES } from './data/guides.js';
import { cartState, wishlistState, compareState, themeState, userState } from './utils/storage.js';

import { EnclosureVisualizer } from './components/visualizer.js';
import { CribQuiz } from './components/quiz.js';
import { ProductCatalog } from './components/catalog.js';
import { ProductModal } from './components/productModal.js';
import { CartDrawer } from './components/cartDrawer.js';
import { CheckoutModal } from './components/checkoutModal.js';
import { CompareDrawer } from './components/compareDrawer.js';
import { WishlistDrawer } from './components/wishlistDrawer.js';
import { SearchModal } from './components/searchModal.js';
import { GuidesModal } from './components/guidesModal.js';
import { AuthModal } from './components/authModal.js';
import { AdminDashboard } from './components/adminDashboard.js';

class AracribsApp {
  constructor() {
    this.appEl = document.getElementById('app');
    this.initTheme();
    this.renderSkeleton();
    this.initComponents();
    this.bindGlobalEvents();
    this.initToastListener();
    enhance();
    this.initLiveSupport();
  }

  initTheme() {
    const saved = themeState.get();
    document.documentElement.setAttribute('data-theme', saved);
  }

  renderSkeleton() {
    this.appEl.innerHTML = `
      <!-- Toast Notification Container -->
      <div id="toastContainer" class="toast-container" aria-live="polite"></div>


      ${header}
      <main class="site-main">
        ${feature}
        <div id="catalogContainer"></div>
        <!-- Interactive 3D Visualizer Section -->
        <section class="visualizer-section" id="visualizerSection">
          <div id="visualizerContainer"></div>
        </section>

        <!-- "Find Your Crib" Quiz Section -->
        <section class="quiz-section" id="cribQuizSection">
          <div class="quiz-section-header">
            <span class="section-eyebrow">HABITAT FINDER</span>
            <h2 class="section-title">Find your crib</h2>
            <p class="section-desc">Answer 3 quick questions about your animal's lifestyle, size, and burrowing habits to receive an instant compatible habitat recommendation.</p>
          </div>
          <div id="quizContainer"></div>
        </section>

        <!-- Bioactive Ecosystem Showcase Strip -->
        <section class="bioactive-banner-section">
          <div class="bioactive-banner-content">
            <div class="bioactive-badge">PROPRIETARY BIOACTIVE FORMULA</div>
            <h2>Arachnidirt™ substrate</h2>
            <p>Formulated with kaolin structural clay, New Zealand tree fern, and horticultural charcoal. Enables deep multi-level burrowing tunnels that hold their shape indefinitely while actively suppressing mold spores.</p>
            <div class="bioactive-btns">
              <button class="btn btn-accent btn-lg" id="shopArachnidirtBtn">Shop Arachnidirt™ Blends</button>
              <button class="btn btn-outline btn-lg" id="readBioactiveGuideBtn">Read Substrate Guide</button>
            </div>
          </div>
        </section>

        <!-- Customer Reviews Carousel / Grid -->
        <section class="reviews-section">
          <div class="reviews-header">
            <span class="section-eyebrow">COMMUNITY</span>
            <h2 class="section-title">From our keepers</h2>
            <div class="overall-rating-pill">
              <span class="stars">★★★★★</span>
              <strong>4.95 Out of 5 Stars</strong>
              <span>(Over 2,400+ Verified Customer Reviews)</span>
            </div>
          </div>

          <div class="reviews-grid">
            ${REVIEWS.map(
              (r) => `
              <div class="review-card">
                <div class="review-stars">★★★★★</div>
                <h4 class="review-title">"${r.title}"</h4>
                <p class="review-content">${r.content}</p>
                <div class="review-author-row">
                  <div class="author-avatar">${r.author[0]}</div>
                  <div>
                    <div class="author-name">${r.author}</div>
                    <div class="author-badge">${r.badge} • ${r.productName}</div>
                  </div>
                </div>
              </div>
            `,
            ).join('')}
          </div>
        </section>

        <!-- Husbandry & Care Knowledge Base -->
        <section class="guides-section" id="guides">
          <div class="guides-header">
            <span class="section-eyebrow">HUSBANDRY SCIENCE</span>
            <h2 class="section-title">Care guides</h2>
            <p class="section-desc">Free educational guides authored by experienced entomology specialists and long-time breeders.</p>
          </div>

          <div class="guides-grid">
            ${CARE_GUIDES.map(
              (guide) => `
              <div class="guide-card" data-guide-id="${guide.id}">
                <div class="guide-card-top">
                  <span class="guide-cat-badge">${guide.category}</span>
                  <span class="guide-time">⏱️ ${guide.readTime}</span>
                </div>
                <h3 class="guide-title">${guide.title}</h3>
                <p class="guide-summary">${guide.summary}</p>
                <button class="guide-read-btn" data-guide-id="${guide.id}">
                  Read guide →
                </button>
              </div>
            `,
            ).join('')}
          </div>
        </section>

        <!-- Newsletter & Club Section -->
        <section class="newsletter-section">
          <div class="newsletter-card">
            <div class="newsletter-badge">JOIN THE KEEPER COMMUNITY</div>
            <h2>Unlock 10% Off Your Next Habitat</h2>
            <p>Subscribe to receive early access to limited edition crib drops, care guides, and exclusive breeding discounts.</p>
            
            <form id="newsletterForm" class="newsletter-form">
              <input type="email" id="newsletterEmail" required placeholder="Enter your email address..." class="newsletter-input" />
              <button type="submit" class="btn btn-primary newsletter-btn">Get 10% off</button>
            </form>
            <small class="newsletter-terms">No spam. Only high-value arachnid husbandry releases and discount codes.</small>
          </div>
        </section>
      </main>

      <!-- Site Footer -->
      <footer class="site-footer">
        <div class="footer-container">
          <div class="footer-col brand-col">
            <div class="footer-logo">ARACRIBS</div>
            <p class="footer-about">
              Pioneering high-clarity cast acrylic invertebrate enclosures, engineered cross-ventilation, and bioactive substrates. Designed and tested with leading keepers around the globe.
            </p>
            <div class="social-links-row">
              <a href="https://instagram.com/aracribs" target="_blank" rel="noopener" class="social-icon" title="Instagram">📸</a>
                                                      </div>
          </div>

          <div class="footer-col">
            <h4>Enclosure Collections</h4>
            <ul class="footer-links">
              <li><a href="#catalog" class="footer-filter-link" data-category="terrestrial">Terrestrial Enclosures</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="arboreal">Arboreal Treehouses</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="fossorial">Fossorial Deep Bunkers</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="micro">Sling & Micro Cribs</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="cylinder">360 Panoramic Cylinders</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Bioactive & Supplies</h4>
            <ul class="footer-links">
              <li><a href="#catalog" class="footer-filter-link" data-category="substrate">Arachnidirt™ Substrate</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="decor">Virgin Cork Bark</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="accessories">Magnetic Water Dishes</a></li>
              <li><a href="#catalog" class="footer-filter-link" data-category="bundles">Turnkey Habitat Bundles</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Support & Wholesale</h4>
            <ul class="footer-links">
              <li><a href="#" id="footerWholesaleLink">Wholesale B2B Program</a></li>
              <li><a href="#guides">Husbandry Care Guides</a></li>
              <li><a href="#" id="shippingPolicyBtn">Safe Delivery Guarantee</a></li>
              <li><a href="#" id="contactSupportBtn">Customer Support Helpdesk</a></li>
              <li><a href="#" id="orderHistoryBtn">Order history</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom-bar">
          <div class="bottom-container">
            <div class="copyright-text">
              © 2026 Aracribs. All rights reserved. Built for exotic pet welfare.
            </div>
            <div class="payment-badges-row">
              <span class="pay-badge">COD</span>
            </div>
          </div>
        </div>
      </footer>

      <!-- Floating Keeper Live Support Desk (Interactive Chat) -->
      <div class="floating-support-wrap" id="floatingSupportWrap">
        <button class="floating-support-btn" id="liveSupportTrigger" title="Aracribs Keeper Desk">
          <span class="support-avatar-pulse">💬</span>
          <span class="support-btn-text">Keeper Desk <span class="support-online-badge">ONLINE</span></span>
        </button>

        <div class="support-chat-drawer hidden" id="supportChatDrawer">
          <div class="support-drawer-header">
            <div class="drawer-agent-info">
              <span class="agent-avatar">🕷️</span>
              <div>
                <strong>Aracribs Keeper Desk</strong>
                <small><span class="online-indicator"></span> Automated shopping help</small>
              </div>
            </div>
            <button class="drawer-close-btn" id="closeSupportDrawerBtn" aria-label="Close Chat">✕</button>
          </div>
          <div class="support-chat-messages" id="supportChatMessages">
            <div class="chat-msg bot-msg">
              <span class="chat-time">Just now</span>
              <p>Namaste! 🙏 Welcome to Aracribs India. Looking for the best crib size for your tarantula, tracking an order, or need help with acrylic care?</p>
            </div>
          </div>
          <div class="support-quick-replies">
            <button class="quick-reply-pill" data-msg="Which crib is best for an arboreal tarantula?">🌿 Arboreal Crib?</button>
            <button class="quick-reply-pill" data-msg="How does safe courier transit guarantee work?">🛡️ Safe Delivery?</button>
            <button class="quick-reply-pill" data-msg="What payment options do you accept?">Payment options</button>
            <button class="quick-reply-pill" data-msg="How do I access the Store Admin Console?">👑 Admin Portal?</button>
          </div>
          <form class="support-input-bar" id="supportChatForm">
            <input type="text" id="supportChatInput" placeholder="Ask about cribs, humidity, delivery..." autocomplete="off" />
            <button type="submit" class="support-send-btn">Send</button>
          </form>
        </div>
      </div>

      <!-- Modals and Drawers Mounted -->
      <div id="productDetailModal" class="modal-backdrop hidden"></div>
      <div id="cartDrawerContainer" class="cart-drawer-overlay hidden"></div>
      <div id="checkoutModalContainer" class="modal-backdrop hidden"></div>
      <div id="compareDrawerContainer" class="modal-backdrop hidden"></div>
      <div id="wishlistDrawerContainer" class="modal-backdrop hidden"></div>
      <div id="searchModalContainer" class="modal-backdrop hidden"></div>
      <div id="guidesModalContainer" class="modal-backdrop hidden"></div>
      <div id="authModalContainer" class="modal-backdrop hidden"></div>
      <div id="adminDashboardContainer" class="modal-backdrop hidden"></div>
    `;
  }

  initComponents() {
    // 1. Interactive 3D Visualizer
    this.visualizer = new EnclosureVisualizer('visualizerContainer');

    // 2. Crib Quiz
    this.quiz = new CribQuiz('quizContainer');

    // 3. Modals
    this.productModal = new ProductModal();
    this.checkoutModal = new CheckoutModal();
    this.compareDrawer = new CompareDrawer();
    this.wishlistDrawer = new WishlistDrawer((product) => this.productModal.open(product));
    this.guidesModal = new GuidesModal();

    // 4. Cart Drawer
    this.cartDrawer = new CartDrawer(() => {
      this.checkoutModal.open();
    });

    // 5. Search Modal
    this.searchModal = new SearchModal(
      (product) => this.productModal.open(product),
      (guide) => this.guidesModal.open(guide),
    );

    // 6. Product Catalog
    this.catalog = new ProductCatalog('catalogContainer', (product) => {
      this.productModal.open(product);
    });

    // 7. Auth Modal & Admin Dashboard
    this.adminDashboard = new AdminDashboard();
    this.authModal = new AuthModal(
      () => this.adminDashboard.open(),
      () => this.wishlistDrawer.open(),
    );

    // Update counters and auth status on load
    this.updateCounters();
    this.updateAuthUI();

    // Separate Link Admin Routing (Accessed via #admin, /admin, admin.html)
    api
      .restore()
      .catch(() => {})
      .finally(() => this.initAdminRouting());
  }

  initAdminRouting() {
    const handleAdminRoute = () => {
      const isRouteAdmin =
        window.location.hash === '#admin' ||
        window.location.pathname.replace(/\/$/, '') === '/admin' ||
        window.location.pathname.endsWith('/admin.html') ||
        new URLSearchParams(window.location.search).get('panel') === 'admin';

      if (isRouteAdmin) {
        if (userState.isAdmin()) {
          this.adminDashboard.open();
        } else {
          this.authModal.open('login', { adminOnly: true, autoOpenAdminOnSuccess: true });
        }
      }
    };

    // Check on initial page load
    setTimeout(handleAdminRoute, 120);

    // Listen for URL hash changes (#admin)
    window.addEventListener('hashchange', handleAdminRoute);
  }

  bindGlobalEvents() {
    // Theme toggle
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const cur = themeState.get();
        const next = cur === 'dark' ? 'light' : 'dark';
        themeState.set(next);
      });
    }

    // Header Cart trigger
    const headerCartBtn = document.getElementById('headerCartBtn');
    if (headerCartBtn) {
      headerCartBtn.addEventListener('click', () => {
        this.cartDrawer.open();
      });
    }

    // Header Wishlist trigger
    const headerWishBtn = document.getElementById('headerWishlistBtn');
    if (headerWishBtn) {
      headerWishBtn.addEventListener('click', () => {
        this.wishlistDrawer.open();
      });
    }

    // Header Compare trigger
    const headerCompBtn = document.getElementById('headerCompareBtn');
    if (headerCompBtn) {
      headerCompBtn.addEventListener('click', () => {
        this.compareDrawer.open();
      });
    }

    // Header Search trigger
    const searchBtn = document.getElementById('headerSearchBtn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        this.searchModal.open();
      });
    }

    // Ctrl+K keyboard shortcut for search
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.searchModal.open();
      }
    });

    // Category links in nav
    document.querySelectorAll('a[data-category]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.dataset.category;
        this.catalog.setCategory(cat);
        const catalogEl = document.getElementById('catalog');
        if (catalogEl) catalogEl.scrollIntoView({ behavior: 'auto' });
      });
    });

    // Bioactive banner buttons
    const shopArachnidirtBtn = document.getElementById('shopArachnidirtBtn');
    if (shopArachnidirtBtn) {
      shopArachnidirtBtn.addEventListener('click', () => {
        this.catalog.setCategory('substrate');
        const catalogEl = document.getElementById('catalog');
        if (catalogEl) catalogEl.scrollIntoView({ behavior: 'auto' });
      });
    }

    const readBioactiveGuideBtn = document.getElementById('readBioactiveGuideBtn');
    if (readBioactiveGuideBtn) {
      readBioactiveGuideBtn.addEventListener('click', () => {
        const guide = CARE_GUIDES.find((g) => g.id === 'bioactive-setup-guide');
        if (guide) this.guidesModal.open(guide);
      });
    }

    // Husbandry guide cards click
    document.querySelectorAll('.guide-card').forEach((el) => {
      el.addEventListener('click', (e) => {
        const guideId = el.dataset.guideId;
        const guide = CARE_GUIDES.find((g) => g.id === guideId);
        if (guide) this.guidesModal.open(guide);
      });
    });

    // Newsletter form
    const newsForm = document.getElementById('newsletterForm');
    if (newsForm) {
      newsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('newsletterEmail');
        if (input && input.value) {
          try {
            await api.subscribe(input.value);
          } catch (err) {
            return notifyError(err);
          }
          this.triggerToast(`Welcome to the Crib Club! Use code CRIB10 for 10% off.`);
          input.value = '';
        }
      });
    }

    // Wholesale B2B button
    const wholesaleBtns = [
      document.getElementById('wholesaleTriggerBtn'),
      document.getElementById('footerWholesaleLink'),
    ];
    wholesaleBtns.forEach((btn) => {
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.triggerToast('Wholesale Portal: Contact wholesale@aracribs.com for tiered carton pricing!');
        });
      }
    });

    // Reactive counter updates
    window.addEventListener('cart:updated', () => this.updateCounters());
    window.addEventListener('wishlist:updated', () => this.updateCounters());
    window.addEventListener('compare:updated', () => this.updateCounters());

    // Customer Auth trigger
    const headerAuthBtn = document.getElementById('headerAuthBtn');
    if (headerAuthBtn) {
      headerAuthBtn.addEventListener('click', () => {
        this.authModal.open();
      });
    }

    const orderHistoryBtn = document.getElementById('orderHistoryBtn');
    if (orderHistoryBtn) {
      orderHistoryBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.authModal.open(userState.isLoggedIn() ? 'profile' : 'login');
      });
    }

    // Auth state changed listener
    window.addEventListener('auth:updated', () => {
      this.updateAuthUI();
    });

    // Catalog refreshed by Admin (when adding or modifying products)
    window.addEventListener('catalog:refresh', () => {
      if (this.catalog) {
        this.catalog.updateProductList();
      }
    });
  }

  updateAuthUI() {
    const user = userState.get();
    const authLabel = document.getElementById('headerAuthLabel');
    const authGreeting = document.getElementById('headerAuthGreeting');
    const authAvatar = document.getElementById('headerAuthAvatar');
    const topAuthLabel = document.getElementById('topAuthLabel');

    if (user) {
      const firstName = user.name ? user.name.split(' ')[0] : 'Member';
      if (authLabel) authLabel.textContent = firstName;
      if (authGreeting) authGreeting.textContent = user.role === 'admin' ? '👑 Admin' : '👋 Welcome';
      if (authAvatar)
        authAvatar.textContent = user.role === 'admin' ? '👑' : user.name ? user.name[0].toUpperCase() : '👤';
      if (topAuthLabel)
        topAuthLabel.textContent = `Hi, ${firstName} (${user.role === 'admin' ? 'Admin' : 'Account'})`;
    } else {
      if (authLabel) authLabel.textContent = 'Login / Sign Up';
      if (authGreeting) authGreeting.textContent = 'Hello, Sign In';
      if (authAvatar) authAvatar.textContent = '👤';
      if (topAuthLabel) topAuthLabel.textContent = 'Login / Sign Up';
    }
  }

  initLiveSupport() {
    const trigger = document.getElementById('liveSupportTrigger');
    const drawer = document.getElementById('supportChatDrawer');
    const closeBtn = document.getElementById('closeSupportDrawerBtn');
    const form = document.getElementById('supportChatForm');
    const input = document.getElementById('supportChatInput');
    const msgContainer = document.getElementById('supportChatMessages');

    if (!trigger || !drawer) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      drawer.classList.toggle('hidden');
      if (!drawer.classList.contains('hidden') && input) {
        input.focus();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        drawer.classList.add('hidden');
      });
    }

    // Close on click outside the floating support widget
    document.addEventListener('click', (e) => {
      if (!drawer.classList.contains('hidden')) {
        const wrap = document.getElementById('floatingSupportWrap');
        if (wrap && !wrap.contains(e.target)) {
          drawer.classList.add('hidden');
        }
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
        drawer.classList.add('hidden');
      }
    });

    document.querySelectorAll('.quick-reply-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const query = btn.dataset.msg;
        this.handleSupportUserQuery(query, msgContainer);
      });
    });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input ? input.value.trim() : '';
        if (!text) return;
        if (input) input.value = '';
        this.handleSupportUserQuery(text, msgContainer);
      });
    }
  }

  handleSupportUserQuery(text, msgContainer) {
    if (!msgContainer) return;

    const userDiv = document.createElement('div');
    userDiv.className = 'chat-msg user-msg';
    userDiv.innerHTML = `
      <span class="chat-time">Just now</span>
      <p>${escapeHTML(text)}</p>
    `;
    msgContainer.appendChild(userDiv);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-msg bot-msg typing-msg';
    typingDiv.innerHTML = `<span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>`;
    msgContainer.appendChild(typingDiv);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    setTimeout(() => {
      typingDiv.remove();

      let reply =
        'Our expert keepers are here to assist! You can explore our precision acrylic habitats above, test our 3D Studio, or email us at support@aracribs.com.';
      const lower = text.toLowerCase();

      if (
        lower.includes('arboreal') ||
        lower.includes('tree') ||
        lower.includes('avicularia') ||
        lower.includes('poecilotheria')
      ) {
        reply = 'Explore our arboreal Treehouse collection or use the crib finder to compare sizes.';
      } else if (
        lower.includes('terrestrial') ||
        lower.includes('sling') ||
        lower.includes('small') ||
        lower.includes('baby')
      ) {
        reply =
          'Check out our Micro and Terrestrial collections. The crib finder can help you narrow down sizes.';
      } else if (
        lower.includes('transit') ||
        lower.includes('delivery') ||
        lower.includes('safe') ||
        lower.includes('break') ||
        lower.includes('courier')
      ) {
        reply =
          'We provide a **100% Break-Free Safe Transit Guarantee** across all Indian pin codes! Every acrylic enclosure is wrapped in precision PE foam and heavy-duty double-walled cartons. In the rare event of transit damage, we ship an immediate zero-cost replacement within 24 hours.';
      } else if (
        lower.includes('upi') ||
        lower.includes('payment') ||
        lower.includes('cod') ||
        lower.includes('card')
      ) {
        reply = 'Cash on delivery is available with a ₹99 handling fee.';
      } else if (lower.includes('admin') || lower.includes('login') || lower.includes('console')) {
        reply = 'Use the account icon above to sign in and view your orders.';
      }

      const botDiv = document.createElement('div');
      botDiv.className = 'chat-msg bot-msg';
      botDiv.innerHTML = `
        <span class="chat-time">Just now</span>
        <p>${reply}</p>
      `;
      msgContainer.appendChild(botDiv);
      msgContainer.scrollTop = msgContainer.scrollHeight;
    }, 600);
  }

  updateCounters() {
    const cartCount = cartState.count();
    const wishCount = wishlistState.get().length;
    const compCount = compareState.get().length;

    const cartPill = document.getElementById('cartPillCount');
    const wishPill = document.getElementById('wishlistBadgeCount');
    const compPill = document.getElementById('compareBadgeCount');

    if (cartPill) cartPill.textContent = cartCount;
    if (wishPill) {
      wishPill.textContent = wishCount;
      wishPill.style.display = wishCount > 0 ? 'inline-flex' : 'none';
    }
    if (compPill) {
      compPill.textContent = compCount;
      compPill.style.display = compCount > 0 ? 'inline-flex' : 'none';
    }
  }

  initToastListener() {
    window.addEventListener('toast:show', (e) => {
      if (e.detail && e.detail.message) {
        this.triggerToast(e.detail.message);
      }
    });
  }

  triggerToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast-bubble';
    toast.innerHTML = `
      <div class="toast-dot"></div>
      <span class="toast-msg">${escapeHTML(message)}</span>
    `;

    container.replaceChildren(toast);
    setTimeout(() => toast.classList.add('visible'), 20);

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
}

// Start Application on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new AracribsApp();
  });
} else {
  new AracribsApp();
}
