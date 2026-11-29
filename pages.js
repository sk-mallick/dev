'use strict';

/* ==========================================================================
   Code Master SK — Restored vCard Interactions (pages.js)
   Handles: Sidebar toggle, SPA Tab Routing + URL Hash, Portfolio Filter,
   Click-to-Interact Map, Contact Form Validation, Copy/Toast, Safe Ad Slots
   ========================================================================== */

document.querySelectorAll('[data-year]').forEach(el => {
  el.textContent = new Date().getFullYear();
});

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
  } catch (_) {}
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
    } catch (_) {}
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
