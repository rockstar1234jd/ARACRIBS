import {
  createElement,
  Menu,
  X,
  ShoppingBag,
  Search,
  UserRound,
  Heart,
  Scale,
  Sun,
  Truck,
  Box,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Magnet,
  Wind,
  Layers,
  ShieldCheck,
  Scan,
  MessagesSquare,
} from 'lucide';
import { animate } from 'motion';

const icons = {
  Menu,
  X,
  ShoppingBag,
  Search,
  UserRound,
  Heart,
  Scale,
  Sun,
  Truck,
  Box,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Magnet,
  Wind,
  Layers,
  ShieldCheck,
  Scan,
  MessagesSquare,
};
const icon = (name) =>
  createElement(icons[name], { width: 21, height: 21, 'stroke-width': 1.7, 'aria-hidden': true }).outerHTML;
const slides = [
  ['jumper', 'Regal jumping spider', 'Phidippus regius'],
  ['tarantula', 'Mexican red-knee', 'Brachypelma hamorii'],
  ['mantis', 'Asian mantis', 'Hierodula sp.'],
];
const tools = [
  ['headerSearchBtn', 'Search', 'Search'],
  ['headerWishlistBtn', 'Wishlist', 'Heart', 'wishlistBadgeCount'],
  ['headerAuthBtn', 'My account', 'UserRound'],
  ['headerCartBtn', 'Cart', 'ShoppingBag', 'cartPillCount'],
];
export const header = `
<div class="dispatch">${icon('Truck')} Free shipping across India on orders over ₹2,500 <span>•</span> <span>10% off with <b>CRIB10</b></span></div>
<header id="siteHeader" class="mast">
  <div class="frame mast-row">
    <a href="#" class="mark" aria-label="Aracribs home"><span class="emblem"></span><span class="wordmark"></span></a>
    <button id="mobileMenuBtn" aria-expanded="false" aria-controls="mainNav" aria-label="Menu">${icon('Menu')}${icon('X')}</button>
    <nav id="mainNav" aria-label="Main">
      <details><summary>Shop ${icon('ChevronDown')}</summary>
        <div class="collections">${[
          ['all', 'All products'],
          ['arboreal', 'Arboreal'],
          ['terrestrial', 'Terrestrial'],
          ['fossorial', 'Fossorial'],
          ['micro', 'Micro cribs'],
          ['cylinder', 'Panoramic'],
          ['bundles', 'Bundles'],
          ['substrate', 'Substrates'],
          ['decor', 'Decor'],
          ['accessories', 'Accessories'],
        ]
          .map(([id, label]) => `<a href="#catalog" data-category="${id}">${label}</a>`)
          .join('')}</div>
      </details>
      <a href="#catalog" data-category="substrate">Substrates</a>
      <a href="#cribQuizSection">Crib finder</a>
      <a href="#visualizerSection">3D Studio</a>
      <a href="#guides">Care guides</a>
      <div class="extras">
        <button id="headerCompareBtn">${icon('Scale')} Compare <small id="compareBadgeCount"></small></button>
        <button id="themeToggleBtn">${icon('Sun')} Switch theme</button>
        <button id="savedMobile">${icon('Heart')} Wishlist</button>
        <button id="accountMobile">${icon('UserRound')} <span id="headerAuthLabel">Account</span></button>
      </div>
    </nav>
    <div class="utilities">${tools.map(([id, label, glyph, count]) => `<button id="${id}" title="${label}" aria-label="${label}">${icon(glyph)}${count ? `<small id="${count}">0</small>` : ''}</button>`).join('')}</div>
  </div>
</header>`;
export const feature = `
<section class="wild" aria-label="Featured animals" aria-roledescription="carousel">
  <div class="wild-bg">${slides
    .map(
      ([name, alt], i) => `
    <picture class="wild-photo" ${i ? 'hidden' : ''}>
      <source media="(max-width:700px)" srcset="/photos/${name}-sm.webp">
      <img alt="${alt}" src="/photos/${name}.webp" fetchpriority="${i ? 'low' : 'high'}" loading="${i ? 'lazy' : 'eager'}">
    </picture>`,
    )
    .join('')}</div>
  <div class="frame wild-inner">
    <div class="wild-copy">
      <div class="overline"><i></i>Precision acrylic habitats</div>
      <h1>Built for the<br><em>wild within.</em></h1>
      <p>Crystal-clear enclosures for tarantulas, jumping spiders and other remarkable invertebrates.</p>
      <div class="wild-links">
        <a href="#catalog" data-category="all">Shop enclosures ${icon('ArrowRight')}</a>
        <a href="#visualizerSection">${icon('Box')} Explore 3D</a>
      </div>
    </div>
    <div class="wild-base">
      <div class="switches">
        <button aria-label="Previous animal">${icon('ArrowLeft')}</button>
        <button aria-label="Next animal">${icon('ArrowRight')}</button>
        <span id="num">01</span><div class="track"><i></i></div><span>03</span>
      </div>
      <div class="species" aria-live="polite">${icon('Scan')}<div><strong>${slides[0][1]}</strong><em>${slides[0][2]}</em></div></div>
    </div>
  </div>
</section>
<div class="benefits">
  <div class="frame benefit-grid">${[
    ['Layers', 'Optical clarity', '100% cast acrylic'],
    ['Magnet', 'Magnetic locks', 'N52 neodymium magnets'],
    ['Wind', 'Cross ventilation', 'Precision laser-cut vents'],
    ['ShieldCheck', 'Protected shipping', 'Double-wall foam packaging'],
  ]
    .map(
      ([glyph, title, info]) =>
        `<div>${icon(glyph)}<div><strong>${title}</strong><span>${info}</span></div></div>`,
    )
    .join('')}</div>
</div>`;

export function enhance() {
  const find = (s) => document.querySelector(s);
  document.querySelectorAll('.modal-backdrop,.cart-drawer-overlay').forEach((layer) => {
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('data-lenis-prevent', '');
    let opener;
    new MutationObserver(() => {
      if (layer.classList.contains('hidden')) {
        opener?.focus?.({ preventScroll: true });
        return;
      }
      find('#toastContainer')?.replaceChildren();
      opener = document.activeElement;
      layer.querySelector('button')?.focus({ preventScroll: true });
    }).observe(layer, { attributes: true, attributeFilter: ['class'] });
    layer.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const controls = [
        ...layer.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]'),
      ].filter((el) => el.getClientRects().length);
      const first = controls.at(0),
        last = controls.at(-1);
      if (
        first &&
        ((event.shiftKey && document.activeElement === first) ||
          (!event.shiftKey && document.activeElement === last))
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
  });
  const nav = find('#mainNav'),
    toggle = find('#mobileMenuBtn'),
    details = find('.mast details');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function menu(open) {
    nav.classList.toggle('shown', open);
    toggle.setAttribute('aria-expanded', open);
    if (!open) details.open = false;
    else if (!reduced) animate(nav, { opacity: [0, 1], y: [-10, 0] }, { duration: 0.22 });
  }
  toggle.onclick = () => menu(!nav.classList.contains('shown'));
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a,button'))) menu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu(false);
  });
  find('#accountMobile').onclick = () => find('#headerAuthBtn').click();
  find('#savedMobile').onclick = () => find('#headerWishlistBtn').click();
  find('#liveSupportTrigger').innerHTML = icon('MessagesSquare');
  find('#contactSupportBtn').onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    find('#liveSupportTrigger').click();
  };
  find('#shippingPolicyBtn').onclick = (e) => {
    e.preventDefault();
    find('#contactSupportBtn').click();
    find('#supportChatInput').value = 'Delivery';
    find('#supportChatForm').requestSubmit();
  };
  const photos = [...document.querySelectorAll('.wild-photo')];
  let index = 0,
    start;
  function step(delta) {
    photos[index].hidden = true;
    index = (index + delta + slides.length) % slides.length;
    photos[index].hidden = false;
    find('#num').textContent = '0' + (index + 1);
    find('.track i').style.transform = 'translateX(' + index * 100 + '%)';
    find('.species strong').textContent = slides[index][1];
    find('.species em').textContent = slides[index][2];
    if (!reduced) animate(photos[index], { opacity: [0.35, 1], scale: [1.035, 1] }, { duration: 0.55 });
  }
  find('.switches button').onclick = () => step(-1);
  find('.switches button+button').onclick = () => step(1);
  find('.wild').addEventListener(
    'touchstart',
    (e) => {
      start = e.touches[0];
    },
    { passive: true },
  );
  find('.wild').addEventListener(
    'touchend',
    (e) => {
      const point = e.changedTouches[0],
        dx = start.clientX - point.clientX;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(point.clientY - start.clientY) * 1.5)
        step(Math.sign(dx));
    },
    { passive: true },
  );
  const dock = find('#floatingSupportWrap');
  new IntersectionObserver(([entry]) => {
    dock.classList.toggle('docked', !entry.isIntersecting);
  }).observe(find('.wild'));
  new IntersectionObserver(([entry]) => dock.classList.toggle('show-chat', entry.isIntersecting), {
    rootMargin: '50% 0px 0px',
  }).observe(find('.site-footer'));
  if (reduced) return;
  import('gsap').then(({ gsap }) => {
    gsap.from('.wild-copy > *', { y: 18, opacity: 0, duration: 0.72, ease: 'power3.out', stagger: 0.065 });
    const reveal = new IntersectionObserver((entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        reveal.unobserve(entry.target);
        gsap.from(entry.target, { y: 20, opacity: 0.4, duration: 0.6, ease: 'power2.out' });
      }),
    );
    document
      .querySelectorAll(
        '.benefit-grid,.catalog-header-bar,.quiz-section-header,.visualizer-header,.guide-card,.newsletter-card',
      )
      .forEach((el) => reveal.observe(el));
  });
  if (matchMedia('(pointer:fine) and (min-width:1024px)').matches) {
    import('locomotive-scroll').then(({ default: Scroll }) => {
      new Scroll({
        lenisOptions: {
          lerp: 0.14,
          prevent: (el) => el.closest?.('.modal-backdrop,.cart-drawer-overlay,.mast,.support-chat-drawer'),
        },
      });
    });
  }
}
