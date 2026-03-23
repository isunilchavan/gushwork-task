/**
 * script.js — Mangalam HDPE Pipes Product Page
 *
 * Features:
 *   1. Sticky Bar  – slides in above header after scrolling past hero
 *   2. Header push – header shifts down when sticky bar is visible
 *   3. Mobile Nav  – hamburger toggle
 *   4. Product Gallery Carousel – prev/next + thumbnail sync
 *   5. Image Zoom on Hover – magnified overlay on main gallery image hover
 *   6. Image Zoom Modal  – click/keyboard to open full-size overlay
 *   7. Feature List interaction – clicking a feature highlights it
 *   8. Manufacturing Process Tabs
 *   9. Process Mini-Carousel (inside tab panel)
 *  10. Applications Horizontal Carousel
 *  11. Testimonials Horizontal Carousel
 *  12. FAQ Accordion
 *  13. Scroll-reveal animations (IntersectionObserver)
 */

'use strict';

/* ============================================================
   HELPERS
   ============================================================ */
/** Safe querySelector – returns null without throwing */
const q  = (sel, ctx = document) => ctx.querySelector(sel);
const qa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/** Clamp a number between min and max */
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

/* ============================================================
   1 & 2. STICKY BAR + HEADER PUSH
   ============================================================ */
(function initStickyBar() {
  const stickyBar  = q('#stickyBar');
  const siteHeader = q('#siteHeader');
  if (!stickyBar || !siteHeader) return;

  // The hero section defines "first fold"
  const hero = q('.product-hero') || q('.breadcrumb');
  let heroBottom = 200; // fallback px

  function measure() {
    if (hero) heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });

  let lastScroll = 0;
  function onScroll() {
    const y = window.scrollY;
    const pastFold = y > heroBottom;
    const scrollingDown = y > lastScroll;

    // Show sticky bar when past fold AND scrolling down;
    // hide when scrolling back up to top
    if (pastFold && scrollingDown) {
      stickyBar.classList.add('visible');
      stickyBar.removeAttribute('aria-hidden');
      siteHeader.classList.add('pushed');
    } else if (!pastFold || !scrollingDown) {
      stickyBar.classList.remove('visible');
      stickyBar.setAttribute('aria-hidden', 'true');
      siteHeader.classList.remove('pushed');
    }
    lastScroll = y;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
})();

/* ============================================================
   3. MOBILE NAV (hamburger)
   ============================================================ */
(function initMobileNav() {
  const btn  = q('#hamburger');
  const nav  = q('#mobileNav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });

  // Close on nav link click
  qa('a', nav).forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }));
})();

/* ============================================================
   4. PRODUCT GALLERY CAROUSEL
   ============================================================ */
(function initGalleryCarousel() {
  const track  = q('#galleryTrack');
  const slides = qa('.gallery__slide', track?.parentElement?.parentElement);
  const thumbs = qa('.gallery__thumb');
  const prevBtn = q('#galleryPrev');
  const nextBtn = q('#galleryNext');

  if (!track || !slides.length) return;

  let current = 0;

  function goTo(idx) {
    current = clamp(idx, 0, slides.length - 1);
    track.style.transform = `translateX(-${current * 100}%)`;

    // Sync thumbnails
    thumbs.forEach((t, i) => {
      t.classList.toggle('active', i === current);
      t.setAttribute('aria-selected', String(i === current));
    });

    // Update arrow states
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === slides.length - 1;

    // Update zoom overlay src
    updateZoomSrc(current);
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => goTo(i));
    thumb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') goTo(i); });
  });

  // Touch/swipe support
  let touchStartX = 0;
  if (track) {
    track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) goTo(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // Init
  goTo(0);

  // Expose for zoom to call
  window._galleryGoTo = goTo;
  window._galleryCurrent = () => current;
})();

/* ============================================================
   5. IMAGE ZOOM ON HOVER (magnified glass effect)
   ============================================================ */
(function initHoverZoom() {
  const slides = qa('.gallery__slide');

  slides.forEach(slide => {
    const wrap = q('.gallery__img-wrap', slide);
    const img  = q('.gallery__img', slide);
    if (!wrap || !img) return;

    wrap.addEventListener('mousemove', e => {
      const rect = wrap.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width)  * 100;
      const y = ((e.clientY - rect.top)  / rect.height) * 100;

      // Shift the image's transform-origin so it zooms toward cursor
      img.style.transformOrigin = `${x}% ${y}%`;
    });

    wrap.addEventListener('mouseleave', () => {
      img.style.transformOrigin = '50% 50%';
    });
  });
})();

/* ============================================================
   6. IMAGE ZOOM MODAL (click for full-size overlay)
   ============================================================ */
(function initZoomModal() {
  const overlay    = q('#zoomOverlay');
  const overlayImg = q('#zoomOverlayImg');
  const closeBtn   = q('#zoomClose');
  const slides     = qa('.gallery__slide');

  if (!overlay || !overlayImg) return;

  function openZoom(imgEl) {
    overlayImg.src = imgEl.src;
    overlayImg.alt = imgEl.alt;
    overlay.classList.add('active');
    overlay.removeAttribute('aria-hidden');
    closeBtn?.focus();
    document.body.style.overflow = 'hidden';
  }

  function closeZoom() {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // Return focus to the active slide
    const current = window._galleryCurrent ? window._galleryCurrent() : 0;
    const activeWrap = q(`.gallery__slide[data-index="${current}"] .gallery__img-wrap`);
    activeWrap?.focus();
  }

  // Open on click
  slides.forEach(slide => {
    const wrap = q('.gallery__img-wrap', slide);
    const img  = q('.gallery__img', slide);
    if (!wrap || !img) return;

    wrap.addEventListener('click', () => openZoom(img));
    wrap.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(img); }
    });
  });

  // Close
  closeBtn?.addEventListener('click', closeZoom);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeZoom(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && overlay.classList.contains('active')) closeZoom();
  });

  // Allow gallery navigation to update the overlay src if open
  window.updateZoomSrc = function(idx) {
    if (!overlay.classList.contains('active')) return;
    const img = q(`.gallery__slide[data-index="${idx}"] .gallery__img`);
    if (img) { overlayImg.src = img.src; overlayImg.alt = img.alt; }
  };
})();

/* ============================================================
   7. FEATURE LIST INTERACTION
   ============================================================ */
(function initFeatureList() {
  const features = qa('.product-feature');
  const cards    = qa('.feature-card[data-feature-card]');

  features.forEach((item, i) => {
    item.addEventListener('click', () => {
      features.forEach(f => f.classList.remove('product-feature--active'));
      item.classList.add('product-feature--active');

      // Sync with feature cards if they exist
      cards.forEach(c => c.classList.remove('feature-card--active'));
      const matchCard = cards.find(c => c.dataset.featureCard === String(i));
      if (matchCard) {
        matchCard.classList.add('feature-card--active');
        matchCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });

  // Reverse: clicking a feature card highlights the list item
  cards.forEach((card, i) => {
    card.addEventListener('click', () => {
      cards.forEach(c => c.classList.remove('feature-card--active'));
      card.classList.add('feature-card--active');
      features.forEach(f => f.classList.remove('product-feature--active'));
      if (features[i]) features[i].classList.add('product-feature--active');
    });
  });
})();

/* ============================================================
   8. MANUFACTURING PROCESS TABS
   ============================================================ */
(function initProcessTabs() {
  const tabs   = qa('.process-tab');
  const panels = qa('.process-panel');

  if (!tabs.length) return;

  function activateTab(tab) {
    const tabId = tab.dataset.tab;

    tabs.forEach(t => {
      t.classList.toggle('active', t === tab);
      t.setAttribute('aria-selected', String(t === tab));
    });

    panels.forEach(p => {
      const active = p.id === `tab-${tabId}`;
      p.classList.toggle('active', active);
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') {
        const idx = tabs.indexOf(tab);
        const next = tabs[(idx + 1) % tabs.length];
        activateTab(next); next.focus();
      }
      if (e.key === 'ArrowLeft') {
        const idx = tabs.indexOf(tab);
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        activateTab(prev); prev.focus();
      }
    });
  });
})();

/* ============================================================
   9. PROCESS MINI-CAROUSEL (inside Raw Material tab)
   ============================================================ */
(function initProcessCarousel() {
  const track   = q('#processTrack');
  const prevBtn = q('#procPrev');
  const nextBtn = q('#procNext');
  if (!track) return;

  const slides = qa('.process-carousel__slide', track);
  let current  = 0;

  function goTo(idx) {
    current = clamp(idx, 0, slides.length - 1);
    track.style.transform = `translateX(-${current * 100}%)`;
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === slides.length - 1;
  }

  prevBtn?.addEventListener('click', () => goTo(current - 1));
  nextBtn?.addEventListener('click', () => goTo(current + 1));
  goTo(0);
})();

/* ============================================================
   10. APPLICATIONS HORIZONTAL CAROUSEL
   ============================================================ */
(function initApplicationsCarousel() {
  const track   = q('#appTrack');
  const prevBtn = q('#appPrev');
  const nextBtn = q('#appNext');
  if (!track) return;

  const cards       = qa('.app-card', track);
  let   currentPos  = 0;
  const VISIBLE     = getVisibleCount();
  const CARD_W      = () => cards[0]?.offsetWidth + 16 || 276; // card width + gap

  function getVisibleCount() {
    if (window.innerWidth < 480) return 1;
    if (window.innerWidth < 768) return 2;
    if (window.innerWidth < 1024) return 3;
    return 4;
  }

  function maxPos() { return Math.max(0, cards.length - getVisibleCount()); }

  function goTo(pos) {
    currentPos = clamp(pos, 0, maxPos());
    track.style.transform = `translateX(-${currentPos * CARD_W()}px)`;
    if (prevBtn) prevBtn.disabled = currentPos === 0;
    if (nextBtn) nextBtn.disabled = currentPos >= maxPos();
  }

  prevBtn?.addEventListener('click', () => goTo(currentPos - 1));
  nextBtn?.addEventListener('click', () => goTo(currentPos + 1));

  window.addEventListener('resize', () => goTo(clamp(currentPos, 0, maxPos())), { passive: true });

  // Touch swipe
  let touchStart = 0;
  track.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(dx) > 50) goTo(currentPos + (dx < 0 ? 1 : -1));
  }, { passive: true });

  goTo(0);
})();

/* ============================================================
   11. TESTIMONIALS HORIZONTAL CAROUSEL
   ============================================================ */
(function initTestimonialsCarousel() {
  const track = q('#testimonialsTrack');
  if (!track) return;

  // On desktop: auto-scroll; on mobile: let native scroll handle it
  if (window.innerWidth < 768) return;

  const cards   = qa('.testimonial-card', track);
  let current   = 0;
  const VISIBLE = 3;
  const GAP     = 16;
  const cardW   = () => cards[0]?.offsetWidth + GAP || 296;
  const maxPos  = () => Math.max(0, cards.length - VISIBLE);

  // Auto-play
  let timer = setInterval(() => {
    current = current >= maxPos() ? 0 : current + 1;
    track.style.transform = `translateX(-${current * cardW()}px)`;
    track.style.transition = 'transform 0.5s cubic-bezier(.4,0,.2,1)';
  }, 4000);

  // Pause on hover
  track.addEventListener('mouseenter', () => clearInterval(timer));
  track.addEventListener('mouseleave', () => {
    clearInterval(timer);
    timer = setInterval(() => {
      current = current >= maxPos() ? 0 : current + 1;
      track.style.transform = `translateX(-${current * cardW()}px)`;
    }, 4000);
  });
})();

/* ============================================================
   12. FAQ ACCORDION
   ============================================================ */
(function initFaq() {
  const items = qa('.faq-item');

  items.forEach(item => {
    const btn    = q('.faq-item__question', item);
    const answer = q('.faq-item__answer', item);
    if (!btn || !answer) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all
      items.forEach(i => {
        i.classList.remove('open');
        const b = q('.faq-item__question', i);
        if (b) b.setAttribute('aria-expanded', 'false');
      });

      // Toggle clicked
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();

/* ============================================================
   13. SCROLL-REVEAL (IntersectionObserver)
   ============================================================ */
(function initScrollReveal() {
  // Add reveal class to all target elements
  const targets = [
    '.cert-badges',
    '.product-info__title',
    '.product-features',
    '.price-card',
    '.section-header',
    '.specs-table-wrap',
    '.features-grid',
    '.process-tabs',
    '.process-panel__inner',
    '.applications__header',
    '.testimonials__banner',
    '.portfolio-grid',
    '.resources-list',
    '.faq-list',
    '.catalogue-cta',
    '.contact-cta__card',
  ];

  // Add stagger class to grid containers
  const staggerTargets = [
    '.features-grid',
    '.portfolio-grid',
    '.steps-grid',
  ];

  targets.forEach(sel => {
    qa(sel).forEach(el => {
      if (!el.classList.contains('reveal')) el.classList.add('reveal');
    });
  });

  staggerTargets.forEach(sel => {
    qa(sel).forEach(el => {
      el.classList.add('reveal-stagger');
      el.classList.remove('reveal'); // use stagger instead
    });
  });

  if (!('IntersectionObserver' in window)) {
    // Fallback: show everything
    qa('.reveal, .reveal-stagger').forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px',
  });

  qa('.reveal, .reveal-stagger').forEach(el => observer.observe(el));
})();

/* ============================================================
   CATALOGUE FORM — prevent default & show feedback
   ============================================================ */
(function initCatalogueForm() {
  const form = q('.catalogue-cta__form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = form.querySelector('input[type="email"]');
    const btn   = form.querySelector('button');
    if (!input || !btn) return;

    const orig = btn.textContent;
    btn.textContent = 'Sent! ✓';
    btn.disabled = true;
    input.value  = '';

    setTimeout(() => {
      btn.textContent = orig;
      btn.disabled = false;
    }, 3000);
  });
})();

/* ============================================================
   CONTACT FORM — prevent default & show feedback
   ============================================================ */
(function initContactForm() {
  const form = q('.contact-form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn  = form.querySelector('button[type="submit"]');
    if (!btn) return;

    const orig = btn.textContent;
    btn.textContent = 'Quote Requested! ✓';
    btn.disabled = true;

    setTimeout(() => {
      btn.textContent = orig;
      btn.disabled = false;
    }, 4000);
  });
})();

/* ============================================================
   PRODUCTS DROPDOWN — hover & keyboard toggle
   ============================================================ */
(function initDropdown() {
  const drops = qa('.main-nav__dropdown');
  drops.forEach(drop => {
    const btn  = q('.main-nav__link--drop', drop);
    const menu = q('.dropdown-menu', drop);
    if (!btn || !menu) return;

    drop.addEventListener('mouseenter', () => {
      btn.setAttribute('aria-expanded', 'true');
    });
    drop.addEventListener('mouseleave', () => {
      btn.setAttribute('aria-expanded', 'false');
    });
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
    });
    btn.addEventListener('keydown', e => {
      if (e.key === 'Escape') btn.setAttribute('aria-expanded', 'false');
    });
  });
})();
