/* F.I.R.M.S — site interactions */
(function () {
  'use strict';
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* header + menu */
  const hdr = $('.hdr');
  const onScroll = () => { if (hdr && !hdr.classList.contains('light')) hdr.classList.toggle('solid', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', o); });
    $$('.nav a').forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); } });
  }

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.rv,.mask,.road,.phero').forEach(el => io.observe(el));

  /* fallback when a device cannot run the live 3D: the same build, pre-rendered as a frame sequence */
  function FrameSeq(host, name, count, before) {
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'seq';
    host.insertBefore(cv, before || host.firstChild);
    const ctx = cv.getContext('2d'); if (!ctx) { cv.remove(); return null; }
    const imgs = []; let T = 1, ready = 0;
    for (let i = 0; i < count; i++) { const im = new Image(); im.decoding = 'async'; im.onload = () => { ready++; if (ready === 1 || i === Math.round(T * (count - 1))) draw(); }; im.src = `${name}-${String(i).padStart(2, '0')}.jpg`; imgs.push(im); }
    const cover = (im, a) => { const w = cv.width, h = cv.height, s = Math.max(w / im.naturalWidth, h / im.naturalHeight); const dw = im.naturalWidth * s, dh = im.naturalHeight * s; ctx.globalAlpha = a; ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); };
    const near = i => { for (let d = 0; d < count; d++) { const a = imgs[i - d], b = imgs[i + d]; if (a && a.complete && a.naturalWidth) return a; if (b && b.complete && b.naturalWidth) return b; } return null; };
    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const f = T * (count - 1), i = Math.floor(f), k = f - i, A = near(i), B = imgs[Math.min(count - 1, i + 1)];
      if (!A) return; cover(A, 1); if (k > .01 && B && B.complete && B.naturalWidth) cover(B, k); ctx.globalAlpha = 1;
    }
    return { set(t) { T = Math.max(0, Math.min(1, t)); draw(); }, drift() { }, draw, canvas: cv };
  }
  const tryScene = (cv, o) => { try { return window.FirmsScene ? window.FirmsScene(cv, o) : null; } catch (e) { if (window.console) console.warn('3D unavailable, using pre-rendered frames:', e.message); return null; } };

  /* home hero: real-time construction */
  const hero = $('.hero');
  if (hero) {
    requestAnimationFrame(() => hero.classList.add('in'));
    const cv = $('canvas', hero), items = $$('.build li', hero), replay = $('.replay', hero);
    const stages = [[0, .2], [.2, .52], [.52, .84], [.84, 1]];
    const label = t => items.forEach((li, i) => { const [a, b] = stages[i]; const k = Math.max(0, Math.min(1, (t - a) / (b - a))); li.querySelector('i').style.width = (k * 100) + '%'; li.classList.toggle('on', t >= a); });
    let S = cv ? tryScene(cv, { view: 'hero', maxDpr: window.innerWidth < 700 ? 1.25 : 1.6 }) : null;
    if (!S) { if (cv) cv.remove(); S = FrameSeq(hero, 'hero', 40); }
    if (!S) { label(1); if (replay) replay.hidden = true; }
    else {
      hero.classList.add('gl');
      let visible = true, t0 = 0, playing = false, last = 0;
      const DUR = 9000, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(loop); }).observe(hero);
      function loop(now) {
        if (!visible) return;
        if (playing) {
          const x = Math.min(1, (now - t0) / DUR), t = ease(x);
          S.set(t); label(t);
          if (x >= 1) { playing = false; t0 = now; }
          requestAnimationFrame(loop); return;
        }
        if (RM) return;
        if (now - last > 40) { S.drift(Math.sin((now - t0) / 9000) * .06); last = now; }
        requestAnimationFrame(loop);
      }
      function play() { if (RM) { S.set(1); label(1); return; } S.set(0); label(0); t0 = performance.now() + 500; playing = true; requestAnimationFrame(loop); }
      if (replay) replay.addEventListener('click', play);
      window.addEventListener('resize', () => S.draw());
      play();
    }
  }

  /* sticky construction story */
  $$('.story').forEach(story => {
    const steps = $$('.step', story), imgs = $$('.frame img', story), bar = $('.meter i', story), lbl = $('.meter span', story);
    const set = i => { steps.forEach((s, j) => s.classList.toggle('on', j === i)); imgs.forEach((m, j) => m.classList.toggle('on', j === i)); if (bar) bar.style.width = ((i + 1) / steps.length * 100) + '%'; if (lbl) lbl.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0'); };
    const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: window.innerWidth < 861 ? '-58% 0px -32% 0px' : '-45% 0px -45% 0px' });
    steps.forEach(s => so.observe(s)); set(0);
    // live 3D model, scrubbed by scroll
    const model = story.dataset.model, frame = $('.frame', story);
    if (model && frame) {
      const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); frame.insertBefore(cv, frame.firstChild);
      let S = tryScene(cv, { model, view: 'aerial', maxDpr: window.innerWidth < 700 ? 1.25 : 1.5 });
      if (!S) { cv.remove(); S = FrameSeq(frame, story.dataset.seq, 30); }
      if (S) {
        frame.classList.add('live');
        const stepsEl = $('.steps', story); let cur = -1, target = 0, on = false, raf = 0;
        const measure = () => { const r = stepsEl.getBoundingClientRect(), vh = window.innerHeight; target = Math.max(0, Math.min(1, (vh * .55 - r.top) / (r.height - vh * .5))); if (RM) target = Math.round(target * 5) / 5; };
        const tick = () => { raf = 0; if (!on) return; const d = target - cur; cur = (cur < 0 || RM) ? target : cur + d * .14; S.set(cur); if (Math.abs(target - cur) > .0015) raf = requestAnimationFrame(tick); };
        const kick = () => { measure(); if (!raf) raf = requestAnimationFrame(tick); };
        new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) kick(); }, { rootMargin: '100px' }).observe(frame);
        window.addEventListener('scroll', kick, { passive: true });
        window.addEventListener('resize', () => { S.draw(); kick(); });
      }
    }
  });

  /* blueprint vs built compare */
  $$('.compare').forEach(c => {
    const top = $('.top', c), h = $('.handle', c), r = $('input', c);
    const upd = v => { top.style.clipPath = `inset(0 0 0 ${v}%)`; h.style.left = v + '%'; };
    r.addEventListener('input', () => upd(r.value)); upd(r.value);
    if (!RM) {
      const co = new IntersectionObserver(es => { if (es[0].isIntersecting) { co.disconnect(); let s = null; const f = n => { s = s || n; const k = Math.min(1, (n - s) / 1800); const v = 50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k); r.value = v; upd(v); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, { threshold: .5 });
      co.observe(c);
    }
  });

  /* monogram line-draw (closing section) */
  $$('.mono-draw').forEach(svg => {
    const lines = $$('.guide', svg), shapes = $$('.shape', svg), word = $('.word', svg);
    const prep = (els, dur, stag, delay) => els.forEach((p, i) => { const L = Math.ceil(p.getTotalLength ? p.getTotalLength() : 3000); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.transition = `stroke-dashoffset ${dur}s cubic-bezier(.6,.05,.3,1) ${delay + i * stag}s`; });
    if (RM) { shapes.forEach(s => s.style.fillOpacity = 1); if (word) word.style.opacity = 1; return; }
    prep(lines, 1.4, .12, 0); prep(shapes, 1.6, .1, .35);
    shapes.forEach((s, i) => { s.style.fillOpacity = 0; s.style.transition += `, fill-opacity .9s ease ${1.9 + i * .08}s`; });
    if (word) { word.style.opacity = 0; word.style.transition = 'opacity 1s ease 2.6s, letter-spacing 1.6s cubic-bezier(.2,.7,.2,1) 2.6s'; }
    const mo = new IntersectionObserver(es => { if (es[0].isIntersecting) { mo.disconnect(); requestAnimationFrame(() => { lines.concat(shapes).forEach(p => p.style.strokeDashoffset = 0); shapes.forEach(s => s.style.fillOpacity = 1); lines.forEach(l => l.style.opacity = .35); if (word) { word.style.opacity = 1; word.style.letterSpacing = '12px'; } }); } }, { threshold: .35 });
    mo.observe(svg);
  });

  /* contact form: validate, then open the visitor's email app with the enquiry */
  const form = $('#enquiry');
  if (form) {
    const ok = $('.form-ok');
    const rules = { name: v => v.trim().length > 1, email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), phone: v => !v.trim() || /^[+\d][\d\s-]{7,}$/.test(v.trim()), interest: v => !!v, message: v => v.trim().length > 9, consent: (v, el) => el.checked };
    const check = el => { const f = rules[el.name]; if (!f) return true; const good = f(el.value, el); el.closest('.field,.consent').classList.toggle('bad', !good); return good; };
    form.addEventListener('input', e => { if (e.target.closest('.bad')) check(e.target); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const els = $$('input,select,textarea', form); const bad = els.filter(el => !check(el));
      if (bad.length) { bad[0].focus(); return; }
      const d = Object.fromEntries(new FormData(form));
      const body = `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone || '-'}\nI am a: ${d.interest}\n\n${d.message}`;
      window.location.href = `mailto:fardeenkhan@firmsreality.com?subject=${encodeURIComponent('Website enquiry: ' + d.interest)}&body=${encodeURIComponent(body)}`;
      ok.classList.add('on'); ok.focus();
    });
  }

  const y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
})();
