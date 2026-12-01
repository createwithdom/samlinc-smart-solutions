// SAMLINC SMART SOLUTIONS | Site behaviour (no libraries needed)
(() => {
  'use strict';
  const WA_NUMBER = '254718227009'; // WhatsApp number, international format with no + or spaces
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const waLink = text => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

  /* ---------- Mobile menu ---------- */
  const toggle = $('.menu-toggle');
  const nav = $('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', nav).forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Logo and back-to-top ---------- */
  const goTop = e => {
    e.preventDefault();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    history.replaceState(null, '', location.pathname + location.search);
    if (nav) { nav.classList.remove('open'); if (toggle) toggle.setAttribute('aria-expanded', 'false'); }
  };
  const onHome = /\/(index\.html)?$/.test(location.pathname);
  if (onHome) $$('[data-home]').forEach(a => a.addEventListener('click', goTop)); // on other pages the logo just goes to "/"
  const toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', goTop);
    // The round up-arrow appears once the visitor has scrolled a little, and hides again near the top.
    const SHOW_AFTER = 400; // pixels scrolled before it appears
    let ticking = false;
    const update = () => { toTop.classList.toggle('show', window.scrollY > SHOW_AFTER); ticking = false; };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Typewriter in the hero ---------- */
  const typed = $('#typed');
  if (typed) {
    const phrases = [
      'a phone that lasts all day?',
      'solar power for when the lights go out?',
      'a charger that actually charges?',
      'a TV for the sitting room?',
      'a way to pay kidogo kidogo?',
      'something handy for everyday life?'
    ];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      typed.textContent = phrases[0];
    } else {
      let p = 0, i = 0, deleting = false;
      const tick = () => {
        const full = phrases[p];
        i += deleting ? -1 : 1;
        typed.textContent = full.slice(0, i);
        let delay = deleting ? 28 : 55;
        if (!deleting && i === full.length) { deleting = true; delay = 2000; }
        else if (deleting && i === 0) { deleting = false; p = (p + 1) % phrases.length; delay = 400; }
        setTimeout(tick, delay);
      };
      setTimeout(tick, 900);
    }
  }

  /* ---------- WhatsApp links with a helpful pre-filled message ---------- */
  $$('[data-wa]').forEach(a => {
    const topic = a.dataset.wa;
    const text = topic
      ? `Hello SAMLINC SMART SOLUTIONS, I would like to know more about: ${topic}.`
      : 'Hello SAMLINC SMART SOLUTIONS, I would like to make an enquiry.';
    a.href = waLink(text);
  });

  /* ---------- Product pop-ups ---------- */
  const dialogs = $$('dialog.dlg');
  const dialogIds = dialogs.map(d => d.id);
  let lastTrigger = null;

  const openDialog = (id, trigger) => {
    const dlg = document.getElementById(id);
    if (!dlg || dlg.open) return;
    lastTrigger = trigger || null;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
    $('.dlg-body', dlg).scrollTop = 0;
    history.replaceState(null, '', '#' + id);
  };
  const closeDialog = dlg => {
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  };
  dialogs.forEach(dlg => {
    dlg.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (dialogIds.includes(location.hash.slice(1))) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      if (lastTrigger) { try { lastTrigger.focus({ preventScroll: true }); } catch (e) {} }
    });
    // Click on the dark backdrop closes the pop-up
    dlg.addEventListener('click', e => { if (e.target === dlg) closeDialog(dlg); });
    $$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => closeDialog(dlg)));
    // Links inside pop-ups that jump elsewhere on the page
    $$('[data-close-link]', dlg).forEach(a => a.addEventListener('click', () => closeDialog(dlg)));
  });
  $$('[data-open]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    openDialog(a.dataset.open, a);
  }));
  const openFromHash = () => {
    const id = location.hash.slice(1);
    if (dialogIds.includes(id)) openDialog(id);
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* ---------- Pre-select the enquiry category ---------- */
  $$('[data-contact]').forEach(a => a.addEventListener('click', () => {
    const sel = $('select[name="interest"]');
    if (sel) sel.value = a.dataset.contact;
  }));

  /* ---------- Tabs (phone guide / solar calculator) ---------- */
  const tabs = $$('.tabs [role="tab"]');
  const selectTab = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); selectTab(next);
    });
  });
  $$('[data-tool]').forEach(a => a.addEventListener('click', () => {
    const t = document.getElementById('tab-' + a.dataset.tool);
    if (t) selectTab(t);
  }));

  /* ---------- Phone guide ---------- */
  const needs = {
    basic:  { label: 'calls, WhatsApp and M-Pesa', ram: '3 to 4GB', storage: '64GB', battery: '4,500 to 5,000mAh', extra: 'Dual SIM and a sturdy build',
              note: 'Keep it simple. You do not need to pay for features you will not use. A reliable phone with a good battery will serve you best.' },
    social: { label: 'social media, photos and video', ram: '6GB', storage: '128GB', battery: '5,000mAh with fast charging', extra: 'A good camera. Ask to see low-light sample photos.',
              note: 'Photos and videos fill storage quickly, so go for 128GB. A decent screen also makes scrolling and video much nicer.' },
    work:   { label: 'business and work', ram: '6 to 8GB', storage: '128 to 256GB', battery: '5,000mAh or more', extra: 'Dual SIM, fast charging and a power bank',
              note: 'You cannot afford a flat battery in the middle of a deal. Prioritise battery, storage for documents and photos, and two SIM slots.' },
    gamer:  { label: 'games and streaming', ram: '8GB or more', storage: '256GB', battery: '5,000mAh+ with fast charging', extra: 'Smooth 90 to 120Hz screen and a strong processor',
              note: 'Games use a lot of battery and warm the phone up. A good processor and a cover that lets heat out will help.' },
    gift:   { label: 'a parent or first-time user', ram: '4GB', storage: '64 to 128GB', battery: '5,000mAh', extra: 'Big clear screen, loud speaker and a sturdy cover',
              note: 'Set it up before gifting: save family numbers, enlarge the text size and add a screen protector and cover so it lasts.' }
  };
  const needRes = $('#need-result');
  const needBtns = $$('#need-chips button');
  const renderNeed = key => {
    const n = needs[key];
    if (!n || !needRes) return;
    needBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.need === key)));
    const msg = `Hello SAMLINC SMART SOLUTIONS, I am looking for a phone for ${n.label}. I would like about ${n.ram} RAM, ${n.storage} storage and a ${n.battery} battery. What do you have?`;
    needRes.innerHTML = `
      <div class="spec-grid">
        <div class="spec"><small>RAM</small><b>${n.ram}</b></div>
        <div class="spec"><small>Storage</small><b>${n.storage}</b></div>
        <div class="spec"><small>Battery</small><b>${n.battery}</b></div>
        <div class="spec"><small>Also look for</small><b style="font-size:1.1rem">${n.extra}</b></div>
      </div>
      <div class="need-note">
        <p>${n.note}</p>
        <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">Ask us for phones like this</a>
        <p style="font-size:.95rem">These are rough guides, not strict rules. Tell us your budget and we will show you what fits.</p>
      </div>`;
  };
  needBtns.forEach(b => b.addEventListener('click', () => renderNeed(b.dataset.need)));
  renderNeed('basic');

  /* ---------- Solar calculator ---------- */
  const appliances = [
    { id: 'bulb',   name: 'LED bulbs',                watts: 9,   hours: 5,  note: '9W each' },
    { id: 'phone',  name: 'Phone charging',           watts: 10,  hours: 2,  note: '10W each' },
    { id: 'tv',     name: 'TV (32-inch LED)',         watts: 50,  hours: 4,  note: '50W' },
    { id: 'radio',  name: 'Radio or small speaker',   watts: 10,  hours: 4,  note: '10W' },
    { id: 'router', name: 'Wi-Fi router',             watts: 12,  hours: 24, note: '12W, usually left on' },
    { id: 'laptop', name: 'Laptop',                   watts: 60,  hours: 4,  note: '60W while charging' },
    { id: 'fan',    name: 'Fan',                      watts: 50,  hours: 6,  note: '50W' },
    { id: 'flood',  name: 'Outdoor security light',   watts: 20,  hours: 10, note: '20W, dusk to dawn' },
    { id: 'fridge', name: 'Small fridge',             watts: 100, hours: 8,  note: '100W, runs about 8 of 24 hours' }
  ];
  const state = {};
  appliances.forEach(a => { state[a.id] = { qty: 0, hours: a.hours }; });
  const rowsEl = $('#calc-rows');
  const outEl = $('#calc-out');
  const fmt = n => Math.round(n).toLocaleString('en-KE');
  const ceilTo = (n, step) => Math.ceil(n / step) * step;

  if (rowsEl) {
    rowsEl.innerHTML = appliances.map(a => `
      <div class="calc-row" data-id="${a.id}">
        <div class="calc-name"><b>${a.name}</b><small>${a.note}</small></div>
        <div class="stepper" role="group" aria-label="Number of ${a.name}">
          <button type="button" data-step="-1" aria-label="Fewer ${a.name}"><svg class="i"><use href="#i-minus"/></svg></button>
          <output aria-live="polite">0</output>
          <button type="button" data-step="1" aria-label="More ${a.name}"><svg class="i"><use href="#i-plus"/></svg></button>
        </div>
        <label class="hours">Hours a day<input type="number" inputmode="decimal" min="0" max="24" step="0.5" value="${a.hours}"></label>
      </div>`).join('');

    rowsEl.addEventListener('click', e => {
      const btn = e.target.closest('button[data-step]');
      if (!btn) return;
      const row = btn.closest('.calc-row');
      const s = state[row.dataset.id];
      s.qty = Math.max(0, Math.min(30, s.qty + Number(btn.dataset.step)));
      $('output', row).textContent = s.qty;
      calc();
    });
    rowsEl.addEventListener('input', e => {
      if (!e.target.matches('input')) return;
      const row = e.target.closest('.calc-row');
      const v = parseFloat(e.target.value);
      state[row.dataset.id].hours = isNaN(v) ? 0 : Math.max(0, Math.min(24, v));
      calc();
    });
  }

  function calc() {
    let wh = 0, peak = 0;
    const picked = [];
    appliances.forEach(a => {
      const s = state[a.id];
      if (s.qty > 0) {
        wh += s.qty * a.watts * s.hours;
        peak += s.qty * a.watts;
        picked.push(`${s.qty} x ${a.name} (${s.hours}h a day)`);
      }
    });
    if (!picked.length || wh <= 0) {
      outEl.innerHTML = '<h4>Your rough starting point</h4><p class="calc-empty">Add at least one appliance to see a rough size.</p>';
      return;
    }
    const adj = wh * 1.25;                  // allow for inverter and wiring losses
    const panel = ceilTo(adj / 4.5, 10);    // about 4.5 hours of strong sun a day
    const lithium = adj / 0.8;              // about 80% of lithium capacity is usable
    const lead = adj / 0.5;                 // about 50% of lead-acid capacity is usable
    const inverter = Math.max(300, ceilTo(peak * 1.25, 100));
    const msg = `Hello SAMLINC SMART SOLUTIONS, I would like help sizing a solar system. I want to run: ${picked.join(', ')}. The website calculator suggests about ${fmt(wh)}Wh a day, roughly ${fmt(panel)}W of panels and a ${fmt(inverter)}W inverter. Please advise.`;
    outEl.innerHTML = `
      <h4>Your rough starting point</h4>
      <div class="res"><small>You use about</small><b>${fmt(wh)} Wh a day</b><span>${(wh / 1000).toFixed(2)} kWh, before system losses</span></div>
      <div class="res"><small>Solar panels</small><b>About ${fmt(panel)} W</b><span>Total panel power to keep up with daily use</span></div>
      <div class="res"><small>Battery to cover a full day</small><b>${fmt(lithium)} Wh lithium</b><span>or about ${fmt(lead)} Wh if lead-acid (${fmt(lead / 12)} Ah at 12V)</span></div>
      <div class="res"><small>Inverter (for normal 230V sockets)</small><b>At least ${fmt(inverter)} W</b><span>If everything runs at once. Fridges need extra for start-up.</span></div>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">Send this list to our team</a>`;
  }

  /* ---------- FAQ structured data (helps Google show answers) ---------- */
  const faqItems = $$('#faq-list details');
  if (faqItems.length) {
    const data = {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faqItems.map(d => ({
        '@type': 'Question',
        name: $('summary', d).textContent.trim(),
        acceptedAnswer: { '@type': 'Answer', text: $('div', d).textContent.trim().replace(/\s+/g, ' ') }
      }))
    };
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  /* ---------- Contact form ---------- */
  const form = $('#contact-form');
  const status = $('#form-status');
  const elapsedField = $('#form-elapsed');
  let formStart = Date.now();
  const say = (msg, ok) => {
    if (!status) return;
    status.textContent = msg;
    status.className = 'form-status ' + (ok ? 'ok' : 'err');
  };
  // If sending fails, offer the same message on WhatsApp so the enquiry is not lost.
  const sayFailed = detail => {
    say('We could not send your message right now. ', false);
    const f = new FormData(form);
    const text = `Hello SAMLINC SMART SOLUTIONS, my name is ${f.get('name') || ''}. I need help with: ${f.get('interest') || 'an enquiry'}. ${f.get('message') || ''} My phone: ${f.get('phone') || ''}`;
    const a = document.createElement('a');
    a.href = waLink(text); a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Send it on WhatsApp instead';
    status.appendChild(a);
    status.appendChild(document.createTextNode(' or call 0718 227 009.'));
    if (detail) status.appendChild(document.createTextNode(' (' + detail + ')'));
  };
  if (form) {
    const rules = {
      name: v => !v ? 'Please enter your name.' : v.length < 2 ? 'That name looks too short.' : /^[\d\s+()-]+$/.test(v) ? 'Please enter your name, not a number.' : '',
      phone: v => {
        if (!v) return 'Please enter your phone number.';
        if (/[^\d\s+()-]/.test(v)) return 'Use numbers only, for example 0712 345 678.';
        const d = v.replace(/[^\d+]/g, '');
        if (/^(?:\+?254|0)[17]\d{8}$/.test(d) || /^\+\d{9,14}$/.test(d)) return '';
        return 'Enter a valid phone number, for example 0712 345 678 or +254 712 345 678.';
      },
      email: v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email like name@example.com, or leave it blank.',
      interest: v => v ? '' : 'Please choose what you need help with.',
      message: v => !v ? 'Please type your message.' : v.length < 5 ? 'Please add a little more detail.' : ''
    };
    const showError = (field, msg) => {
      const slot = $('#err-' + field.name, form);
      if (slot) slot.textContent = msg;
      field.classList.toggle('invalid', !!msg);
      if (msg) { field.setAttribute('aria-invalid', 'true'); if (slot) field.setAttribute('aria-describedby', slot.id); }
      else { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }
    };
    const check = field => {
      const rule = rules[field.name];
      const msg = rule ? rule(field.value.trim()) : '';
      showError(field, msg);
      return !msg;
    };
    const fieldsToCheck = Object.keys(rules).map(n => form.elements[n]).filter(Boolean);
    fieldsToCheck.forEach(f => {
      f.addEventListener('blur', () => { if (f.value.trim() || f.classList.contains('invalid')) check(f); });
      f.addEventListener('input', () => {
        // Phone: tell them straight away if they type a letter. Others: re-check once an error is showing.
        if (f.name === 'phone' ? true : f.classList.contains('invalid')) check(f);
      });
      f.addEventListener('change', () => { if (f.classList.contains('invalid')) check(f); });
    });

    form.addEventListener('submit', async e => {
      let firstBad = null;
      fieldsToCheck.forEach(f => { if (!check(f) && !firstBad) firstBad = f; });
      if (firstBad) {
        e.preventDefault();
        say('', true);
        firstBad.focus();
        return;
      }
      if (!window.fetch) return; // plain form post still works
      e.preventDefault();
      const btn = $('button[type="submit"]', form);
      if (elapsedField) elapsedField.value = ((Date.now() - formStart) / 1000).toFixed(1);
      btn.disabled = true; say('Sending...', true);
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } });
        const json = await res.json();
        if (json.ok) {
          say('Thank you. Your message has been sent. We will contact you soon.', true);
          form.reset();
          fieldsToCheck.forEach(f => showError(f, ''));
          formStart = Date.now();
        } else if (json.errors) {
          say('', true);
          let first = null;
          Object.keys(json.errors).forEach(n => { const f = form.elements[n]; if (f) { showError(f, json.errors[n]); first = first || f; } });
          if (first) first.focus();
        } else if (json.detail || /could not send/i.test(json.message || '')) {
          sayFailed(json.detail);
        } else {
          say(json.message || 'Please check the form and try again.', false);
        }
      } catch (err) {
        sayFailed('');
      }
      btn.disabled = false;
    });
  }
  // Fallback for browsers that did a normal form post
  const params = new URLSearchParams(location.search);
  if (params.has('sent')) say('Thank you. Your message has been sent. We will contact you soon.', true);
  if (params.has('error')) say('We could not send your message. Please call or WhatsApp us.', false);
  if (params.has('sent') || params.has('error')) history.replaceState(null, '', location.pathname + '#contact');
})();
