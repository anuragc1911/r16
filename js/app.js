/* Codename The Wright Place — landing page interactions (no dependencies) */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     CONFIG
     Leads post to the same relay the current live page uses, with the
     same payload. Nothing is sent from localhost / file previews.
  ------------------------------------------------------------------ */
  const CONFIG = {
    leadRelayUrl: 'https://script.google.com/macros/s/AKfycbyuCdJgOCY52COcvKlgyPqRaF_E4xxFgIhi1ZiwbWg6RGK9wSNm6lTIb8bQIHaSDSnEOw/exec',
    project: 'Codename The Wright Place',
  };
  const IS_PREVIEW = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || location.protocol === 'file:';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}, text) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (text != null) el.textContent = text;
    return el;
  };

  /* ---------------- scroll: hero recede, header, progress, bar ---------------- */
  const hero = $('#top'), header = $('#header'), progress = $('#progress'), bar = $('#bar'), register = $('#register');
  let ticking = false;
  function onScroll() {
    const y = scrollY, vh = innerHeight;
    const p = Math.min(Math.max(y / (vh * 0.85), 0), 1);
    hero.style.setProperty('--p', p.toFixed(3));
    hero.style.visibility = y > vh * 1.2 ? 'hidden' : '';
    header.classList.toggle('is-solid', y > vh * 0.82);
    const max = document.documentElement.scrollHeight - vh;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    const r = register.getBoundingClientRect();
    const formInView = r.top < vh * 0.7 && r.bottom > vh * 0.3;
    bar.classList.toggle('is-up', y > vh * 0.5 && !formInView);
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- reveal on scroll ---------------- */
  const revealEls = $$('.rv, .display');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else revealEls.forEach((el) => el.classList.add('in'));

  /* ---------------- nav: current section ---------------- */
  const navLinks = $$('[data-nav]');
  if ('IntersectionObserver' in window) {
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-on', a.dataset.nav === e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['highlights', 'location', 'homes', 'register'].forEach((id) => nio.observe(document.getElementById(id)));
  }

  /* ---------------- highlights: expanding panels + count-up ---------------- */
  const panelsEl = $('#panels'), panels = $$('.panel', panelsEl), dots = $$('#panelDots i');
  const setPanel = (i) => panels.forEach((p, j) => p.classList.toggle('is-on', j === i));
  panels.forEach((p, i) => {
    p.addEventListener('mouseenter', () => setPanel(i));
    p.addEventListener('focus', () => setPanel(i));
    p.addEventListener('click', () => setPanel(i));
  });
  panelsEl.addEventListener('scroll', () => {
    const mid = panelsEl.scrollLeft + panelsEl.clientWidth / 2;
    let best = 0, d = Infinity;
    panels.forEach((p, i) => { const c = p.offsetLeft + p.offsetWidth / 2, dd = Math.abs(c - mid); if (dd < d) { d = dd; best = i; } });
    dots.forEach((el, i) => el.classList.toggle('on', i === best));
  }, { passive: true });

  const counters = $$('[data-count]');
  const fmt = (n, sep) => (sep ? Math.round(n).toLocaleString('en-IN') : String(Math.round(n)));
  if ('IntersectionObserver' in window && !reduced) {
    const cio = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      cio.disconnect();
      counters.forEach((el) => {
        const to = +el.dataset.count, sep = el.dataset.sep === '1', t0 = performance.now(), dur = 1600;
        const step = (t) => {
          const k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 4);
          el.textContent = fmt(to * e, sep);
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });
    cio.observe(panelsEl);
  }

  /* ---------------- location: drive-time radar ----------------
     min = drive minutes (as published), deg = indicative compass bearing
     from the site (0 = north, clockwise), note = suffix shown after time. */
  const PLACES = [
    { id: 'Connectivity', items: [
      { n: 'Kempegowda International Airport', min: 10, deg: 345 },
      { n: 'Metro Blue Line', min: 10, deg: 292, note: '(2028)' },
      { n: 'Hebbal', min: 30, deg: 220 },
      { n: 'NH 44 (Bellary Road)', min: 15, deg: 262 },
      { n: 'Satellite Town Ring Road (STRR)', min: 15, deg: 40 },
      { n: 'Whitefield', min: 60, deg: 168 },
    ]},
    { id: 'IT hubs', items: [
      { n: 'KIADB Aerospace & IT Park', min: 0, deg: 0, label: 'Right here' },
      { n: 'Bhartiya City', min: 40, deg: 204 },
      { n: 'Manyata Tech Park', min: 40, deg: 222 },
      { n: 'Whitefield (ITPL)', min: 70, deg: 168 },
    ]},
    { id: 'Schools', items: [
      { n: 'National Public School, North', min: 40, deg: 236 },
      { n: 'Delhi Public School, North', min: 30, deg: 244 },
      { n: 'Stonehill International School', min: 40, deg: 276 },
      { n: 'Canadian International School', min: 25, deg: 252 },
      { n: 'Vidyashilp Academy', min: 25, deg: 226 },
    ]},
    { id: 'Healthcare', items: [
      { n: 'Akash Hospital, Devanahalli', min: 20, deg: 352 },
      { n: 'Cytecare Hospital, Yelahanka', min: 20, deg: 256 },
      { n: 'Manipal Hospital, Yelahanka', min: 20, deg: 234 },
      { n: 'Sparsh Hospital, Yelahanka', min: 25, deg: 245 },
      { n: 'Aster CMI Hospital, Hebbal', min: 30, deg: 212 },
      { n: 'Manipal Hospital, Hebbal', min: 30, deg: 226 },
    ]},
    { id: 'Shopping & leisure', items: [
      { n: 'Drive Through Food Court', min: 5, deg: 300 },
      { n: 'Bhartiya City Mall', min: 20, deg: 204 },
      { n: 'Phoenix Mall of Asia', min: 25, deg: 228 },
      { n: 'RMZ Galleria, Yelahanka', min: 25, deg: 246 },
      { n: 'Nandi Hills', min: 50, deg: 350 },
    ]},
    { id: 'Growth corridors', items: [
      { n: 'Bangalore Airport City Growth Corridor', min: 10, deg: 345 },
      { n: 'Satellite Town Ring Road (STRR)', min: 15, deg: 40 },
    ]},
  ];
  const RINGS = [10, 20, 30, 45, 70], C = 300, RMAX = 268;
  // nearer rings get more room: most destinations sit inside 30 minutes
  const RING_R = [0.3, 0.5, 0.68, 0.84, 1].map((k) => k * RMAX);
  const radiusOf = (min) => {
    if (min <= 0) return 0;
    const stops = [0, ...RINGS], radii = [0, ...RING_R];
    for (let i = 1; i < stops.length; i++) {
      if (min <= stops[i]) return Math.max(44, radii[i - 1] + (min - stops[i - 1]) / (stops[i] - stops[i - 1]) * (radii[i] - radii[i - 1]));
    }
    return RMAX;
  };
  const polar = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };

  const radar = $('#radar'), tabsEl = $('#locTabs'), listEl = $('#locList'), roTime = $('#roTime'), roName = $('#roName');
  const timeText = (it) => it.label || `${it.min} min${it.note ? ' ' + it.note : ''}`;

  // static scaffolding
  const gBase = svg('g'), gDyn = svg('g');
  [0, 45, 90, 135].forEach((d) => {
    const [x1, y1] = polar(RMAX + 14, d), [x2, y2] = polar(RMAX + 14, d + 180);
    gBase.append(svg('line', { class: 'axis', x1, y1, x2, y2 }));
  });
  RINGS.forEach((m, i) => {
    const r = RING_R[i];
    gBase.append(svg('circle', { class: 'ring', cx: C, cy: C, r, pathLength: 1, style: `--d:${i * 120}ms`, transform: `rotate(-90 ${C} ${C})` }));
    const [x, y] = polar(r, 90);
    gBase.append(svg('text', { class: 'ring-lbl', x: x - 7, y: y - 8, 'text-anchor': 'end' }, i === 0 ? `${m} MIN` : String(m)));
  });
  gBase.append(svg('text', { class: 'north', x: C, y: C - RMAX - 12, 'text-anchor': 'middle' }, 'N'));
  const spoke = svg('line', { class: 'spoke', x1: C, y1: C, x2: C, y2: C, pathLength: 1 });
  gBase.append(spoke);
  radar.append(gBase, gDyn);
  // home marker (drawn last, on top)
  const gHome = svg('g');
  gHome.append(
    svg('circle', { class: 'home-halo', cx: C, cy: C, r: 16 }),
    svg('circle', { class: 'home', cx: C, cy: C, r: 7 }),
    svg('text', { class: 'home-lbl', x: C, y: C + 28 }, 'THE WRIGHT PLACE')
  );
  radar.append(gHome);

  let current = [], rows = [], pts = [];
  function layout(items) {
    const pos = items.map((it) => ({ r: radiusOf(it.min), deg: it.deg }));
    for (let k = 0; k < 60; k++) {
      let moved = false;
      for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
        if (!pos[i].r || !pos[j].r) continue;
        const [x1, y1] = polar(pos[i].r, pos[i].deg), [x2, y2] = polar(pos[j].r, pos[j].deg);
        if (Math.hypot(x1 - x2, y1 - y2) < 38) {
          const s = pos[j].deg >= pos[i].deg ? 1 : -1;
          pos[i].deg -= 2 * s; pos[j].deg += 2 * s; moved = true;
        }
      }
      if (!moved) break;
    }
    return pos.map((p) => polar(p.r, p.deg));
  }
  function activate(i) {
    const it = current[i];
    if (!it) return;
    rows.forEach((r, j) => r.classList.toggle('is-on', j === i));
    pts.forEach((p, j) => p && p.classList.toggle('is-on', j === i));
    roTime.textContent = timeText(it);
    roName.textContent = it.n;
    const p = pts[i];
    spoke.classList.remove('is-drawn');
    if (p) {
      spoke.setAttribute('x2', p.dataset.x); spoke.setAttribute('y2', p.dataset.y);
      spoke.getBoundingClientRect(); // restart the draw-out
      spoke.classList.add('is-drawn');
    }
  }
  function showCategory(ci, focusPanel) {
    const cat = PLACES[ci];
    current = cat.items;
    $$('.tab', tabsEl).forEach((t, j) => { t.setAttribute('aria-selected', j === ci); t.tabIndex = j === ci ? 0 : -1; });
    gDyn.replaceChildren(); listEl.replaceChildren(); rows = []; pts = [];
    const xy = layout(current);
    current.forEach((it, i) => {
      // list row
      const li = document.createElement('li'); li.style.setProperty('--i', i);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'row';
      const t = it.label ? it.label : `${it.min}<small>min${it.note ? ' ' + it.note : ''}</small>`;
      b.innerHTML = `<span class="row-n">${i + 1}</span><span class="row-name"></span><span class="row-time">${t}</span><span class="row-bar"></span>`;
      b.querySelector('.row-name').textContent = it.n;
      b.addEventListener('mouseenter', () => activate(i));
      b.addEventListener('focus', () => activate(i));
      b.addEventListener('click', () => activate(i));
      li.append(b); listEl.append(li); rows.push(b);
      requestAnimationFrame(() => requestAnimationFrame(() => b.style.setProperty('--w', Math.max(0.04, Math.min(it.min / 70, 1)))));
      // radar point
      if (it.min > 0) {
        const [x, y] = xy[i];
        const g = svg('g', { class: 'pt', tabindex: -1, 'data-x': x, 'data-y': y });
        // each point glides out from the project to its place
        const inner = svg('g', { class: 'pt-in', style: `--dx:${(C - x).toFixed(1)}px;--dy:${(C - y).toFixed(1)}px;animation-delay:${120 + i * 80}ms` });
        inner.append(svg('circle', { cx: x, cy: y, r: 13 }), svg('text', { x, y: y + 0.5 }, String(i + 1)));
        g.append(inner);
        g.addEventListener('mouseenter', () => activate(i));
        g.addEventListener('click', () => activate(i));
        gDyn.append(g); pts.push(g);
      } else pts.push(null);
    });
    radar.setAttribute('aria-label', `Drive-time rings around The Wright Place: ${current.map((it) => `${it.n}, ${timeText(it)}`).join('; ')}`);
    activate(0);
    if (focusPanel) $$('.tab', tabsEl)[ci].focus();
  }
  PLACES.forEach((cat, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'locPanel');
    b.innerHTML = `${cat.id.replace('&', '&amp;')}<sup>${cat.items.length}</sup>`;
    b.addEventListener('click', () => showCategory(i));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      showCategory((i + d + PLACES.length) % PLACES.length, true);
    });
    tabsEl.append(b);
  });
  showCategory(0);

  /* ---------------- homes: configuration picker ---------------- */
  const HOMES = ['1,360 – 1,385', '1,755 – 2,000', '2,175 – 2,300'];
  const NAMES = ['2 BHK', '3 BHK', '3 BHK + Study'];
  const NOTES = [
    'The <b>2 BHK</b> is the starting size. The outlines show how much more space the larger homes add.',
    'A <b>3 BHK</b> starts about <b>29% larger</b> than a 2 BHK.',
    'A <b>3 BHK + Study</b> starts about <b>60% larger</b> than a 2 BHK, and 24% larger than a 3 BHK.',
  ];
  const sizeTabs = $$('#sizeTabs button'), sizeNote = $('#sizeNote');
  const cfgs = $$('.cfg'), sqs = $$('.sq'), scaleArea = $('#scaleArea'), scaleOf = $('#scaleOf');
  function setHome(i, focus) {
    cfgs.forEach((c, j) => { c.classList.toggle('is-on', j === i); c.setAttribute('aria-checked', j === i); c.tabIndex = j === i ? 0 : -1; });
    sqs.forEach((s) => { const k = +s.dataset.i; s.classList.toggle('is-on', k === i); s.classList.toggle('is-in', k < i); });
    scaleArea.textContent = HOMES[i];
    scaleOf.textContent = NAMES[i];
    sizeTabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', k === i); });
    if (sizeNote) sizeNote.innerHTML = NOTES[i];
    if (focus) cfgs[i].focus();
  }
  cfgs.forEach((c, i) => {
    c.addEventListener('click', () => setHome(i));
    c.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) setHome(i); });
    c.addEventListener('keydown', (e) => {
      if (e.target !== c) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setHome((i + 1) % 3, true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setHome((i + 2) % 3, true); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setHome(i); }
    });
  });
  sizeTabs.forEach((t, i) => t.addEventListener('click', () => setHome(i)));
  sqs.forEach((s) => s.addEventListener('click', () => setHome(+s.dataset.i)));
  setHome(0);

  /* ---------------- form ---------------- */
  const form = $('#eoiForm'), done = $('#done'), btn = $('#submitBtn'), submitLabel = $('#submitLabel');
  const formTitle = $('#formTitle'), formSub = $('#formSub');
  const INTENTS = {
    register: { title: 'Register your interest', sub: 'Priority allocation at launch is reserved for EOI holders.', button: 'Register interest' },
    pricesheet: { title: 'Request price', sub: 'Prices are shared on a call. Leave your number and our property advisor will call you with the price and EOI details.', button: 'Request price' },
  };
  let context = 'register', lastCta = '';
  function setIntent(kind, home) {
    const it = INTENTS[kind] || INTENTS.register;
    formTitle.textContent = it.title; formSub.textContent = it.sub; submitLabel.textContent = it.button;
    context = kind in INTENTS ? kind : 'register';
    if (home) { const r = form.querySelector(`input[name="home_type"][value="${home}"]`); if (r) r.checked = true; }
  }
  $$('[data-cta]').forEach((a) => a.addEventListener('click', () => {
    lastCta = a.dataset.cta;
    if (a.getAttribute('href') !== '#register') return;
    setIntent(a.dataset.cta === 'pricesheet' ? 'pricesheet' : 'register', a.dataset.home);
    if (!done.hidden) return;
    setTimeout(() => form.name.focus({ preventScroll: true }), reduced ? 0 : 900);
  }));

  // attribution, same keys as the live page
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  function attribution() {
    const q = new URLSearchParams(location.search);
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
    const first = JSON.parse(store.get('wp_first_touch') || '{}');
    const out = Object.fromEntries(keys.map((k) => [k, q.get(k) || first[k] || '']));
    if (!store.get('wp_first_touch') && keys.some((k) => q.get(k))) store.set('wp_first_touch', JSON.stringify(out));
    return { ...out, landing_url: location.href, referrer: document.referrer || '' };
  }
  attribution();

  const digits = (v) => v.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  const rules = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
    phone: (v) => (/^[6-9]\d{9}$/.test(digits(v)) ? '' : 'Enter a valid 10-digit mobile number.'),
  };
  function check(name) {
    const input = form[name], msg = rules[name](input.value);
    input.closest('.field').classList.toggle('bad', !!msg);
    input.setAttribute('aria-invalid', String(!!msg));
    $('#e-' + name).textContent = msg;
    return !msg;
  }
  ['name', 'phone'].forEach((n) => {
    form[n].addEventListener('blur', () => { if (form[n].value) check(n); });
    form[n].addEventListener('input', () => { if (form[n].closest('.field').classList.contains('bad')) check(n); });
  });
  form.phone.addEventListener('input', () => {
    const d = form.phone.value.replace(/\D/g, '').slice(0, 10);
    form.phone.value = d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = ['name', 'phone'].map(check);
    if (ok.includes(false)) { form[ok[0] ? 'phone' : 'name'].focus(); return; }

    const home = (form.querySelector('input[name="home_type"]:checked') || {}).value || '';
    const eventId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const lead = {
      name: form.name.value.trim(), phone: digits(form.phone.value), home_type: home, context, cta: lastCta,
      ...attribution(), project: CONFIG.project, event_id: eventId, submitted_at: new Date().toISOString(),
    };
    const payload = { ...lead, configuration: home, explore_mode: 'EOI registration', form_source: context, landing_page: lead.landing_url };

    btn.disabled = true;
    btn.innerHTML = '<span class="spin" aria-hidden="true"></span><span>Sending…</span>';
    try {
      if (CONFIG.leadRelayUrl && !IS_PREVIEW) {
        await fetch(CONFIG.leadRelayUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
      } else {
        console.info('[lead] Preview mode, nothing sent. Payload:', payload);
        await new Promise((r) => setTimeout(r, 700));
      }
    } catch (err) { console.warn('[lead] relay failed', err); }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'lead_generated', project: 'The Wright Place', configuration: home, form_source: context, cta: lastCta, event_id: eventId });

    const first = lead.name.split(/\s+/)[0];
    $('#doneName').textContent = first ? ', ' + first : '';
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  });
})();
