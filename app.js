(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $$('.js-year').forEach(el => (el.textContent = new Date().getFullYear()));

  let velocity = 0;

  /* ---------- intro: name letters rise ---------- */
  $$('.hero-name .line').forEach((line, li) => {
    const text = line.textContent; line.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
      s.style.transitionDelay = (300 + li * 160 + i * 60) + 'ms'; line.appendChild(s);
    });
  });
  const img0 = $('.clip-img');
  // start the intro as soon as the portrait is ready; never wait more than 0.7s for fonts
  Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), img0.complete ? Promise.resolve() : new Promise(r => { img0.onload = r; img0.onerror = r; })]),
    new Promise(r => setTimeout(r, 700))
  ]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('loaded'))));

  /* ---------- about statement: words light up while scrolling ---------- */
  $$('.js-words').forEach(p => {
    const words = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.appendChild(s); if (i < words.length - 1) p.appendChild(document.createTextNode(' ')); });
  });
  const words = $$('.js-words .w');
  let wordsOn = -1;

  /* ---------- entrance reveals ---------- */
  const inView = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('.rise').forEach(el => io.observe(el));
    // which heavy areas are on screen right now
    const vis = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? inView.add(e.target) : inView.delete(e.target); request(); }));
    $$('.xband, .story, .about, .neon-frame, .hero-pin').forEach(el => vis.observe(el));
  } else $$('.rise').forEach(el => el.classList.add('in'));
  const visible = el => el && (inView.size === 0 && !('IntersectionObserver' in window) ? true : inView.has(el));

  /* ---------- timecode (25 fps), paused when nothing shows it ---------- */
  const tcEls = $$('.js-tc'), t0 = performance.now(), pad = n => String(n).padStart(2, '0');
  setInterval(() => {
    const f = Math.floor((performance.now() - t0) / 40);
    const tc = `${pad(Math.floor(f / 90000) % 24)}:${pad(Math.floor(f / 1500) % 60)}:${pad(Math.floor(f / 25) % 60)}:${pad(f % 25)}`;
    tcEls.forEach(el => { if (el.textContent !== tc) el.textContent = tc; });
  }, 80);

  /* ---------- elements ---------- */
  const hero = $('.hero'), heroPin = $('.hero-pin'), media = $('.clip-media'), clipBox = $('.clip'), heroName = $('.hero-name'), playhead = $('.playhead');
  const story = $('.story');
  const nav = $('.nav');
  const route = $('.route'), base = $('.route-base'), line = $('.route-line'), stops = $$('.stop');
  const xband = $('.xband'), tracks = $$('.marquee-track');
  const about = $('.about'), frame3d = $('.neon-frame');

  /* ---------- pointer ---------- */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, cx: 0, cy: 0 };
  addEventListener('pointermove', e => {
    pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5;
    pointer.cx = e.clientX; pointer.cy = e.clientY; request();
  }, { passive: true });

  /* ---------- lens on the portrait: small, soft-edged ---------- */
  const lens = { x: 50, y: 38, r: 0, tx: 50, ty: 38, tr: 0, demo: null, used: false };
  const lensSize = () => clamp(clipBox.offsetWidth * 0.1, 34, 62);
  const lensTo = e => {
    const r = media.getBoundingClientRect();
    lens.tx = (e.clientX - r.left) / r.width * 100;
    lens.ty = (e.clientY - r.top) / r.height * 100;
    lens.tr = lensSize(); request();
  };
  if (!reduced) {
    const take = e => { lens.used = true; lens.demo = null; lensTo(e); };
    clipBox.addEventListener('pointerenter', e => { take(e); lens.x = lens.tx; lens.y = lens.ty; });
    clipBox.addEventListener('pointermove', take);
    clipBox.addEventListener('pointerdown', take);
    clipBox.addEventListener('pointerleave', () => { lens.tr = 0; request(); });
    setTimeout(() => { if (!lens.used) { lens.demo = performance.now(); request(); } }, 2600);
  }

  /* ---------- work: category decks, tray of films, viewer ---------- */
  const loopOn = c => {
    let v = c._v;
    if (!v) {
      v = c._v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.src = c.dataset.loop;
      $('.card-media', c).appendChild(v);
    }
    const p = v.play(); if (p) p.then(() => c.classList.add('playing'), () => {});
  };
  const loopOff = c => { if (c._v) { c._v.pause(); c.classList.remove('playing'); } };
  const allLoopsOff = () => $$('.card[data-loop]').forEach(loopOff);
  const loopIO = !reduced && !canHover && 'IntersectionObserver' in window
    ? new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? loopOn : loopOff)(e.target)), { threshold: 0.7 }) : null;

  const lb = $('.lb'), stage = lb && $('.lb-stage', lb), lbCap = lb && $('.lb-cap', lb);
  const closeLb = () => { if (lb && lb.open) lb.close(); };
  if (lb && lb.showModal) {
    $('.lb-close', lb).addEventListener('click', closeLb);
    lb.addEventListener('click', e => { if (e.target === lb || e.target === stage) closeLb(); });
    lb.addEventListener('close', () => { if (!lb.open) stage.replaceChildren(); });
  }
  const openCard = c => {
    const k = c.dataset.kind; let el;
    if (k === 'yt') {
      el = document.createElement('iframe');
      el.src = `https://www.youtube-nocookie.com/embed/${c.dataset.id}?autoplay=1&rel=0&playsinline=1`;
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; el.allowFullscreen = true; el.title = c.dataset.title;
    } else if (k === 'video') {
      el = document.createElement('video');
      el.src = c.dataset.src; el.controls = true; el.autoplay = true; el.playsInline = true; el.poster = $('img', c).src;
    } else {
      el = document.createElement('img'); el.src = c.dataset.src; el.alt = c.dataset.title;
    }
    allLoopsOff();
    stage.replaceChildren(el); lbCap.textContent = c.dataset.title;
    if (c.dataset.meta) { const m = document.createElement('span'); m.className = 'lb-meta'; m.textContent = c.dataset.meta; lbCap.append(m); }
    if (k === 'yt') { const a = document.createElement('a'); a.href = `https://www.youtube.com/watch?v=${c.dataset.id}`; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'YOUTUBE ↗'; (c.dataset.meta ? $('.lb-meta', lbCap) : lbCap).append('  ·  ', a); }
    lb.showModal();
  };
  const bindCard = c => {
    if (c.dataset.meta) $('.card-btn', c).title = c.dataset.meta;
    if (c.dataset.kind !== 'ytext' && lb && lb.showModal) $('.card-btn', c).addEventListener('click', e => { e.preventDefault(); openCard(c); });
    if (c.dataset.loop && !reduced) {
      if (canHover) { c.addEventListener('pointerenter', () => loopOn(c)); c.addEventListener('pointerleave', () => loopOff(c)); }
      else if (loopIO) loopIO.observe(c);
    }
  };
  $$('.card').forEach(bindCard);

  // category decks: hover (or tap) a deck to open its films in the tray under its row
  const catsEl = $('.cats'), catEls = $$('.cat'), tray = $('.vtray');
  if (catsEl && tray) {
    const tGrid = $('.vtray-grid', tray), tNote = $('.vtray-note', tray);
    let cur = null, closeT = 0;
    const place = () => {
      const cols = getComputedStyle(catsEl).gridTemplateColumns.split(' ').length || 1;
      catEls.forEach((c, i) => (c.style.order = i * 2));
      if (!cur) return;
      const i = catEls.indexOf(cur), end = Math.min(catEls.length - 1, Math.floor(i / cols) * cols + cols - 1);
      tray.style.order = end * 2 + 1;
      const cr = cur.getBoundingClientRect(), gr = catsEl.getBoundingClientRect();
      tray.style.setProperty('--ax', (cr.left - gr.left + cr.width / 2).toFixed(0) + 'px');
    };
    const open = c => {
      clearTimeout(closeT);
      if (cur === c) return;
      if (cur) { cur.classList.remove('on'); $('.cat-btn', cur).setAttribute('aria-expanded', 'false'); }
      allLoopsOff(); if (loopIO) $$('.card', tGrid).forEach(x => loopIO.unobserve(x));
      cur = c; c.classList.add('on'); $('.cat-btn', c).setAttribute('aria-expanded', 'true');
      tGrid.replaceChildren($('template', c).content.cloneNode(true));
      $$('.card', tGrid).forEach((x, k) => { x.style.setProperty('--k', k); bindCard(x); });
      tNote.textContent = c.dataset.note;
      place();
      tray.classList.remove('show'); void tray.offsetWidth; tray.classList.add('open', 'show');
    };
    const close = () => {
      if (!cur) return;
      cur.classList.remove('on'); $('.cat-btn', cur).setAttribute('aria-expanded', 'false');
      cur = null; allLoopsOff(); tray.classList.remove('open', 'show');
    };
    catEls.forEach(c => {
      $('.cat-btn', c).addEventListener('click', () => (cur === c && !canHover ? close() : open(c)));
      if (canHover) c.addEventListener('pointerenter', () => open(c));
    });
    if (canHover) {
      catsEl.addEventListener('pointerleave', () => { closeT = setTimeout(close, 500); });
      catsEl.addEventListener('pointerenter', () => clearTimeout(closeT));
    }
    addEventListener('keydown', e => { if (e.key === 'Escape' && !(lb && lb.open)) close(); });
    addEventListener('resize', place);
    place();
  }

  $$('.wcat .more').forEach(b => b.addEventListener('click', () => {
    const cat = b.closest('.wcat'), open = cat.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    $('span', b).textContent = open ? 'SHOW LESS' : `VIEW MORE · ${b.dataset.n}`;
    if (!open) cat.scrollIntoView({ block: 'start' });
  }));

  /* ---------- showreel button, contact form, analytics ---------- */
  const reelBtn = $('.reel-play'), reelCard = $('.reel .card-btn');
  if (reelBtn && reelCard) reelBtn.addEventListener('click', () => reelCard.click());

  const form = $('#cform');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form), note = $('.cf-note', form);
    const name = (f.get('name') || '').trim(), reply = (f.get('reply') || '').trim(), msg = (f.get('msg') || '').trim();
    if (!name || !reply || !msg) { note.textContent = 'PLEASE FILL IN YOUR NAME, CONTACT AND MESSAGE.'; return; }
    const body = `Hi Yazed,\n\n${msg}\n\nProject: ${f.get('type')}\nName: ${name}\nReply to: ${reply}`;
    const via = e.submitter && e.submitter.value;
    if (via === 'mail') location.href = `mailto:yazed.mlhem@gmail.com?subject=${encodeURIComponent('Project enquiry — ' + f.get('type'))}&body=${encodeURIComponent(body)}`;
    else window.open(`https://wa.me/9613705903?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
    note.textContent = via === 'mail' ? 'YOUR EMAIL APP IS OPENING WITH THE MESSAGE READY.' : 'WHATSAPP IS OPENING WITH THE MESSAGE READY.';
    if (window.gtag) gtag('event', 'generate_lead', { method: via === 'mail' ? 'email' : 'whatsapp' });
  });

  const gaId = ($('meta[name="ga-id"]') || {}).content;
  if (gaId) {
    const g = document.createElement('script'); g.async = true; g.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`; document.head.appendChild(g);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', gaId);
  }

  /* ---------- tiles: soft spotlight under the pointer ---------- */
  $$('.tile').forEach(t => t.addEventListener('pointermove', e => {
    const r = t.getBoundingClientRect();
    t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    t.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* ---------- story route geometry ---------- */
  let samples = [], routeLen = 0, stopCenters = [], routeTop = 0;
  function measure() {
    if (route && stops.length) {
      const pts = stops.map(s => { const n = s.querySelector('.node'); return { x: s.offsetLeft + n.offsetLeft + n.offsetWidth / 2, y: s.offsetTop + n.offsetTop + n.offsetHeight / 2 }; });
      const rw = route.offsetWidth;
      let prev = { x: innerWidth <= 760 ? pts[0].x : rw / 2, y: 0 };
      let d = `M ${prev.x} 0`;
      pts.forEach(p => { const dy = p.y - prev.y; d += ` C ${prev.x} ${prev.y + dy * 0.55}, ${p.x} ${p.y - dy * 0.55}, ${p.x} ${p.y}`; prev = p; });
      base.setAttribute('d', d); line.setAttribute('d', d);
      routeLen = line.getTotalLength();
      line.style.strokeDasharray = routeLen;
      samples = [];
      for (let i = 0; i <= 200; i++) { const l = routeLen * i / 200; samples.push({ l, y: line.getPointAtLength(l).y }); }
      // page positions of each company name, measured once (not every frame)
      const sy = scrollY;
      routeTop = route.getBoundingClientRect().top + sy;
      stopCenters = stops.map(s => { const r = s.querySelector('h3').getBoundingClientRect(); return r.top + sy + r.height / 2; });
    }
    marqueeHalf = tracks.map(t => t.scrollWidth / 2);
  }
  let marqueeHalf = [], marqueeX = [0, 0];

  /* ---------- the frame loop: read first, then write, and skip what is off screen ---------- */
  let glitchOn = false, lastT = performance.now(), lastY = -1, lastWords = -1;
  stops.forEach(s => (s._f = -1));
  function frame(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05) || 0.016; lastT = now;
    const vh = innerHeight, y = scrollY, scrolled = y !== lastY;
    if (lastY >= 0) velocity = mix(velocity, (y - lastY) / Math.max(dt, 0.008) / 60, 0.3);
    lastY = y;
    let more = false;

    // pointer easing
    pointer.sx = mix(pointer.sx, pointer.x, 0.1); pointer.sy = mix(pointer.sy, pointer.y, 0.1);
    if (Math.abs(pointer.sx - pointer.x) > 0.002 || Math.abs(pointer.sy - pointer.y) > 0.002) more = true;

    /* HERO, while it is on screen */
    const heroOn = !inView.size || inView.has(heroPin) || inView.has(story);
    if (heroOn) {
      const st = story.getBoundingClientRect().top; // one read
      const q = clamp(1 - st / vh);
      if (lens.demo !== null) {
        const t = (now - lens.demo) / 2600;
        if (t >= 1) { lens.demo = null; lens.tr = 0; }
        else { const a = t * Math.PI * 1.6 - 0.6; lens.tx = 46 + Math.cos(a) * 9; lens.ty = 36 + Math.sin(a * 1.3) * 7; lens.tr = lensSize() * Math.sin(Math.PI * clamp(t * 1.15)); }
        more = true;
      }
      const lx = mix(lens.x, lens.tx, 0.22), ly = mix(lens.y, lens.ty, 0.22), lr = mix(lens.r, lens.tr, 0.18);
      const lensMoving = Math.abs(lr - lens.r) > 0.05 || Math.abs(lx - lens.x) > 0.01 || Math.abs(ly - lens.y) > 0.01;
      lens.x = lx; lens.y = ly; lens.r = lr;
      if (lensMoving || lens.demo !== null) {
        media.style.setProperty('--mx', lx.toFixed(2) + '%');
        media.style.setProperty('--my', ly.toFixed(2) + '%');
        media.style.setProperty('--rr', Math.max(0, lr).toFixed(1) + 'px');
        more = true;
      }
      if (st > -vh * 0.2) {
        if (!reduced) {
          hero.style.transform = `translate3d(0,${(-q * 8).toFixed(2)}%,0) scale(${(1 - q * 0.1).toFixed(4)})`;
          if (document.body.classList.contains('loaded')) media.style.transform = `translate3d(${(pointer.sx * -14).toFixed(1)}px, ${(pointer.sy * -10 + q * 40).toFixed(1)}px, 0) scale(${(1 + q * 0.12).toFixed(4)})`;
          heroName.style.transform = `translate3d(${(pointer.sx * 8).toFixed(1)}px, ${(-q * 60).toFixed(1)}px, 0)`;
        }
        if (scrolled) {
          hero.style.setProperty('--dim', (smooth(q) * 0.72).toFixed(3));
          story.style.setProperty('--r', `${mix(44, 0, smooth((q - 0.6) / 0.4)).toFixed(1)}px`);
          playhead.style.transform = `translateX(${(clamp(q / 0.95) * playhead.parentElement.offsetWidth).toFixed(0)}px)`;
        }
        // a light glitch once, right when the transition starts
        if (!reduced && q > 0.03 && !glitchOn) { glitchOn = true; hero.classList.remove('jolt'); void hero.offsetWidth; hero.classList.add('jolt'); setTimeout(() => hero.classList.remove('jolt'), 450); }
        if (q < 0.01) glitchOn = false;
      }
    }

    /* NAV colour: dark text on the light hero, light text after it */
    if (scrolled) nav.classList.toggle('dark', story.getBoundingClientRect().top < 40);

    /* STORY: line + company focus, using positions measured once */
    if (routeLen && (!inView.size || inView.has(story))) {
      const tip = y + vh * 0.55 - routeTop;
      let l = 0;
      for (const s of samples) { if (s.y <= tip) l = s.l; else break; }
      if (tip >= samples[samples.length - 1].y) l = routeLen;
      if (scrolled) line.style.strokeDashoffset = (routeLen - l).toFixed(1);
      const mid = y + vh * 0.5;
      stops.forEach((s, i) => {
        const dist = Math.abs(stopCenters[i] - mid) / (vh * 0.42);
        const target = reduced ? 1 : 1 - smooth(dist);
        const cur = s._f < 0 ? target : s._f;
        const f = Math.abs(target - cur) < 0.003 ? target : mix(cur, target, 0.16);
        if (f !== target) more = true;
        if (Math.abs(f - s._f) > 0.002) { s.style.setProperty('--f', f.toFixed(3)); s._f = f; s.classList.toggle('lit', f > 0.55); }
      });
    }

    /* CROSSING BANDS: drift only while on screen, faster with scroll speed */
    if (!reduced && xband && (!inView.size ? true : inView.has(xband))) {
      tracks.forEach((t, i) => {
        const dir = i ? 1 : -1;
        marqueeX[i] += dir * (55 + Math.abs(velocity) * 18) * dt;
        const half = marqueeHalf[i] || 1;
        if (marqueeX[i] <= -half) marqueeX[i] += half;
        if (marqueeX[i] > 0) marqueeX[i] -= half;
        t.style.transform = `translate3d(${marqueeX[i].toFixed(1)}px,0,0)`;
      });
      more = true;
    }

    /* ABOUT: words light up */
    if (words.length && scrolled && (!inView.size || inView.has(about))) {
      const pr = words[0].parentElement.getBoundingClientRect();
      const k = clamp((vh * 0.85 - pr.top) / (pr.height + vh * 0.3));
      const n = Math.round(k * words.length);
      if (n !== lastWords) { words.forEach((w, i) => w.classList.toggle('on', reduced || i < n)); lastWords = n; }
    }

    /* FINALE frame tilts toward the pointer */
    if (frame3d && !reduced && inView.has(frame3d)) {
      frame3d.style.transform = `perspective(900px) rotateY(${(pointer.sx * 10).toFixed(2)}deg) rotateX(${(-pointer.sy * 8).toFixed(2)}deg)`;
    }

    velocity *= 0.9;
    return more || scrolled || Math.abs(velocity) > 0.05;
  }

  let raf = 0;
  function tick(t) {
    raf = 0;
    const more = frame(t);
    if (more) raf = requestAnimationFrame(tick);
  }
  function request() { if (!raf) raf = requestAnimationFrame(tick); }
  addEventListener('scroll', request, { passive: true });
  addEventListener('wheel', request, { passive: true });
  addEventListener('touchmove', request, { passive: true });
  addEventListener('keydown', request);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); request(); }, 150); });
  addEventListener('load', () => { measure(); request(); });
  if (document.fonts) document.fonts.ready.then(() => { measure(); request(); });
  // re-measure when images or fonts change the page height
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { measure(); request(); }, 120); }).observe(document.body);
  measure();
  request();
})();
