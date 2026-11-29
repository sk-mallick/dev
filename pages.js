'use strict';

/* ==========================================================================
   Code Master SK — Restored vCard Interactions (pages.js)
   Handles: Sidebar toggle, SPA Tab Routing + URL Hash, Portfolio Filter,
   Click-to-Interact Map, Contact Form Validation, Copy/Toast, Safe Ad Slots
   ========================================================================== */

document.querySelectorAll('[data-year]').forEach(el => {
  el.textContent = new Date().getFullYear();
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 0. Progressive Cross-Page Fade Fallback (when native View Transitions aren't supported) */
const supportsCrossDocVT = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('view-transition-name: root');
window.addEventListener('pageshow', () => {
  document.body.classList.remove('page-leaving');
  document.querySelectorAll('.circle-wipe').forEach(el => el.remove());
});

/* Clean up circular reveal class after animation so position:sticky works normally */
if (document.documentElement.classList.contains('circle-enter')) {
  const clearCircle = () => document.documentElement.classList.remove('circle-enter');
  const cardEl = document.querySelector('.main-card');
  if (cardEl) cardEl.addEventListener('animationend', clearCircle, { once: true });
  setTimeout(clearCircle, 520);
}

  /* Circular grow transition across all internal pages (Home <-> About <-> Contact <-> Legal) */
  if (!prefersReducedMotion) {
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || /\.pdf(\?|$)/i.test(href)) return;
      let url;
      try { url = new URL(link.href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const rect = link.getBoundingClientRect();
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
      try { sessionStorage.setItem('sk-circle-origin', JSON.stringify({ x, y, t: Date.now() })); } catch (_) { }
      const wipe = document.createElement('div');
      wipe.className = 'circle-wipe';
      wipe.style.setProperty('--cx', x + 'px');
      wipe.style.setProperty('--cy', y + 'px');
      wipe.style.setProperty('--cr', r + 'px');
      document.body.appendChild(wipe);
      requestAnimationFrame(() => requestAnimationFrame(() => wipe.classList.add('grow')));
      setTimeout(() => { location.href = link.href; }, 300);
    });
  }

  /* 0a. Ultra-thin Scroll Reading Progress Hairline (GPU scaleX, zero reflow) */
  (() => {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  })();

  if (!prefersReducedMotion && !supportsCrossDocVT) {
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      let url;
      try { url = new URL(link.href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      document.body.classList.add('page-leaving');
      setTimeout(() => { location.href = link.href; }, 160);
    });
  }

  /* 0b. One-time Scroll Reveals ([data-reveal]) & Skill Bar Animation (.skills-list) */
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  const skillLists = [...document.querySelectorAll('.skills-list')];

  if (revealEls.length || skillLists.length) {
    const groupIndex = new Map();
    revealEls.forEach(el => {
      const parent = el.parentElement;
      const idx = groupIndex.get(parent) || 0;
      el.style.setProperty('--stagger', idx);
      groupIndex.set(parent, idx + 1);
    });

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
      const animateSkillCounts = listEl => {
        listEl.querySelectorAll('data[value]').forEach(el => {
          const target = parseInt(el.getAttribute('value'), 10);
          if (!target || isNaN(target)) return;
          const start = performance.now();
          const dur = 680;
          const step = now => {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(eased * target) + '%';
            if (t < 1) requestAnimationFrame(step);
          };
          el.textContent = '0%';
          requestAnimationFrame(step);
        });
      };

      const revealIO = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.classList.contains('skills-list')) animateSkillCounts(entry.target);
            revealIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

      revealEls.forEach(el => revealIO.observe(el));
      skillLists.forEach(el => revealIO.observe(el));
    } else {
      revealEls.forEach(el => el.classList.add('is-visible'));
      skillLists.forEach(el => el.classList.add('is-visible'));
    }
  }

  /* 0c. Legal Page Active Section Pill Sync */
  const legalPills = [...document.querySelectorAll('.pill-tabs a[href^="#"]')];
  if (legalPills.length && 'IntersectionObserver' in window) {
    const setActivePill = id => {
      legalPills.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
    };
    const legalSections = legalPills
      .map(a => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);
    const legalIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActivePill(entry.target.id);
      });
    }, { rootMargin: '-20% 0px -65% 0px' });
    legalSections.forEach(sec => legalIO.observe(sec));
    if (location.hash) setActivePill(location.hash.slice(1));
    else if (legalSections[0]) setActivePill(legalSections[0].id);
  }

  /* 1. Mobile/Tablet Sidebar Toggle */
  const sidebar = document.querySelector('[data-sidebar]');
  const sidebarBtn = document.querySelector('[data-sidebar-btn]');
  if (sidebar && sidebarBtn) {
    sidebarBtn.addEventListener('click', () => {
      const active = sidebar.classList.toggle('active');
      sidebarBtn.setAttribute('aria-expanded', String(active));
    });
  }

  /* 2. Integrated SPA Tab Navigation (on index.html) with Hash & History Support */
  const navButtons = [...document.querySelectorAll('[data-nav-target]')];
  const pagePanels = [...document.querySelectorAll('[data-page]')];

  if (navButtons.length && pagePanels.length > 1) {
    const showPage = (pageName, pushHash = true) => {
      const target = pagePanels.some(p => p.dataset.page === pageName) ? pageName : 'home';
      pagePanels.forEach(p => p.classList.toggle('active', p.dataset.page === target));
      navButtons.forEach(btn => {
        const isCurrent = btn.dataset.navTarget === target;
        btn.classList.toggle('active', isCurrent);
        if (isCurrent) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      if (pushHash) {
        const nextHash = target === 'home' ? '#home' : `#${target}`;
        if (location.hash !== nextHash) history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    };

    navButtons.forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        showPage(btn.dataset.navTarget, true);
      });
    });

    const syncFromHash = () => {
      const hash = location.hash.replace('#', '').toLowerCase();
      if (hash && pagePanels.some(p => p.dataset.page === hash)) {
        showPage(hash, false);
      } else {
        showPage('home', false);
      }
    };

    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    if (location.hash) syncFromHash();
  }

  /* 3. Portfolio Category Filter */
  const filterBtns = [...document.querySelectorAll('[data-filter-btn]')];
  const filterItems = [...document.querySelectorAll('[data-filter-item]')];
  if (filterBtns.length && filterItems.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filterBtn;
        filterBtns.forEach(b => b.classList.toggle('active', b === btn));
        filterItems.forEach(item => {
          const match = cat === 'all' || item.dataset.category === cat;
          item.classList.toggle('active', match);
        });
      });
    });
  }

  /* 4. Scroll-Safe Click-to-Interact Map */
  document.querySelectorAll('[data-map-frame]').forEach(frame => {
    const btn = frame.querySelector('[data-map-activate]');
    if (!btn) return;
    btn.addEventListener('click', () => frame.classList.add('interactive'));
    frame.addEventListener('mouseleave', () => frame.classList.remove('interactive'));
  });

  /* 5. Accessible Contact Form Validation & Mailto Draft */
  document.querySelectorAll('[data-contact-form]').forEach(form => {
    const fields = [...form.querySelectorAll('[data-field]')];
    const submitBtn = form.querySelector('[data-submit-btn]');
    const statusEl = form.querySelector('[data-form-status]');
    let submitting = false;

    const validateField = field => {
      const errEl = form.querySelector(`[data-err-for="${field.name}"]`);
      const valid = field.checkValidity();
      field.setAttribute('aria-invalid', String(!valid));
      if (errEl) errEl.classList.toggle('visible', !valid);
      return valid;
    };

    const syncBtn = () => {
      if (!submitBtn || submitting) return;
      submitBtn.disabled = !form.checkValidity();
    };

    fields.forEach(f => {
      f.addEventListener('blur', () => { validateField(f); syncBtn(); });
      f.addEventListener('input', () => {
        if (f.getAttribute('aria-invalid') === 'true') validateField(f);
        syncBtn();
      });
      f.addEventListener('change', () => { validateField(f); syncBtn(); });
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (submitting) return;
      let ok = true;
      let firstBad = null;
      fields.forEach(f => {
        if (!validateField(f)) {
          ok = false;
          if (!firstBad) firstBad = f;
        }
      });
      if (!ok) {
        if (statusEl) {
          statusEl.className = 'form-status err';
          statusEl.textContent = 'Please complete all required fields.';
        }
        if (firstBad) firstBad.focus();
        return;
      }

      submitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.querySelector('span').textContent = 'Opening Draft...';
      }
      const name = form.elements.fullname.value.trim();
      const email = form.elements.email.value.trim();
      const service = form.elements.service ? form.elements.service.value : 'Portfolio Enquiry';
      const message = form.elements.message.value.trim();
      const subject = encodeURIComponent(`Code Master SK Enquiry — ${service}`);
      const body = encodeURIComponent(`Hi Subham,\n\n${message}\n\nName: ${name}\nEmail: ${email}\nTopic: ${service}`);

      if (statusEl) {
        statusEl.className = 'form-status ok';
        statusEl.textContent = 'Opening your email app with a pre-filled draft to subhammallick454@gmail.com. Press Send there to deliver.';
      }
      window.location.href = `mailto:subhammallick454@gmail.com?subject=${subject}&body=${body}`;

      setTimeout(() => {
        submitting = false;
        if (submitBtn) {
          submitBtn.querySelector('span').textContent = 'Send Message';
          syncBtn();
        }
      }, 2500);
    });
  });

  /* 6. Copy Link Helper & Toast */
  let toastTimer;
  const showToast = msg => {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  };

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const url = btn.getAttribute('data-copy');
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (_) { }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch (_) { }
    }
    if (copied) {
      showToast('Link copied to clipboard');
      btn.classList.add('copied');
      setTimeout(() => btn.classList.remove('copied'), 1500);
    } else {
      showToast('Copy failed — please copy manually');
    }
  });

  /* 7. Disabled-by-default Manual Display Ad Unit Config (never invent slot IDs) */
  const AD_CONFIG = {
    enabled: false,
    client: 'ca-pub-5032052530918375',
    slots: {
      homeMid: ''
    }
  };

  document.querySelectorAll('[data-ad-unit]').forEach(slot => {
    const key = slot.getAttribute('data-ad-unit');
    const slotId = AD_CONFIG.slots[key];
    if (!AD_CONFIG.enabled || !slotId) {
      slot.hidden = true;
      return;
    }
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.setAttribute('data-ad-client', AD_CONFIG.client);
    ins.setAttribute('data-ad-slot', slotId);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    slot.appendChild(ins);
    slot.hidden = false;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (_) {
      slot.hidden = true;
    }
  });
