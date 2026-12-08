/* FactOpex — factopex.com
   Les animations de la page. Aucun suivi, aucun témoin (cookie), aucun appel réseau : ce fichier ne garde rien et n'envoie rien.
   Sans JavaScript, la page se lit quand même au complet. */
(() => {
  'use strict';
  const d = document;
  const root = d.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fr = (root.lang || 'fr').slice(0, 2) === 'fr';
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const hasIO = 'IntersectionObserver' in window;

  /* ---- 1. Apparition au défilement ---- */
  const rv = $$('.rv');
  if (hasIO && !calm) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    rv.forEach((el) => io.observe(el));
  } else {
    rv.forEach((el) => el.classList.add('in'));
  }

  /* ---- 2. Ce qui bouge sans arrêt s'arrête hors de l'écran (la pile du téléphone) ---- */
  const live = $$('[data-live]');
  if (hasIO) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)), { rootMargin: '80px 0px' });
    live.forEach((el) => io.observe(el));
  } else {
    live.forEach((el) => el.classList.add('is-live'));
  }

  /* ---- 3. Un montant qui compte jusqu'à sa valeur ---- */
  const nf = (dec) => new Intl.NumberFormat(fr ? 'fr-CA' : 'en-CA', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const money = (n, dec) => (fr ? `${nf(dec).format(n)} $` : `$${nf(dec).format(n)}`);
  function countUp(el) {
    const end = parseFloat(el.dataset.count);
    const dec = el.dataset.dec ? +el.dataset.dec : 2;
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    const t0 = performance.now();
    const run = el._run = (el._run || 0) + 1;
    const tick = (t) => {
      if (el._run !== run) return;
      const k = Math.min(1, (t - t0) / 900);
      if (k < 1) { el.textContent = money(end * (1 - Math.pow(1 - k, 3)), dec); requestAnimationFrame(tick); } else { el.textContent = final; }
    };
    requestAnimationFrame(tick);
  }

  /* ---- 4. Le chemin de l'argent : le téléphone reste en place, la scène suit l'étape lue ---- */
  const sc = $('[data-scrolly]');
  if (sc) {
    const steps = $$('.step', sc);
    const scenes = $$('.sc[data-scene]', sc);
    const nodes = $$('.stepper li', sc);
    const phone = $('.phone', sc);
    const chrono = $('[data-chrono]', sc);
    // Par étape : combien d'étapes du projet sont faites, et laquelle est en cours (-1 : aucune).
    const STATE = { 0: [0, 0], 1: [0, 0], 2: [0, 0], 3: [1, 1], 4: [2, 2], 5: [4, -1], 6: [4, -1] };
    let cur = -1;
    let timers = [];
    let tick = 0;

    const set = (n) => {
      if (n === cur) return;
      cur = n;
      timers.forEach(clearTimeout);
      timers = [];
      clearInterval(tick);
      steps.forEach((s) => s.classList.toggle('is-cur', +s.dataset.step === Math.max(1, n)));
      scenes.forEach((s) => s.classList.toggle('is-on', +s.dataset.scene === n));
      const [done, at] = STATE[n];
      nodes.forEach((li, i) => { li.classList.toggle('is-done', i < done); li.classList.toggle('is-cur', i === at); });
      if (calm || n < 1) return;
      $$('[data-count]', scenes[n - 1]).forEach((el) => {
        el.textContent = money(0, el.dataset.dec ? +el.dataset.dec : 2);
        el.dataset.final = el.dataset.final || el.getAttribute('data-text') || '';
        timers.push(setTimeout(() => countUp(el), +el.dataset.delay || 0));
      });
      if (n === 3 && chrono) {
        let s = +chrono.dataset.chrono;
        const show = () => { chrono.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
        show();
        tick = setInterval(() => { s += 1; show(); }, 1000);
      }
    };

    // Le texte final de chaque montant, gardé avant toute animation.
    $$('[data-count]', sc).forEach((el) => el.setAttribute('data-text', el.textContent));

    const pick = () => {
      const vh = innerHeight;
      const line = vh * (innerWidth >= 960 ? 0.72 : 0.9);
      let n = 0;
      steps.forEach((s) => { if (s.firstElementChild.getBoundingClientRect().top < line) n = +s.dataset.step; });
      if (n === 0) {
        const r = phone.getBoundingClientRect();
        if (r.top + r.height * 0.45 < vh) n = 1;
      }
      set(calm ? Math.max(1, n) : n);
    };

    let near = !hasIO;
    let queued = false;
    const onScroll = () => {
      if (!near || queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; pick(); });
    };
    if (hasIO) new IntersectionObserver((es) => { near = es[0].isIntersecting; if (near) pick(); }, { rootMargin: '200px 0px' }).observe(sc);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    if (calm) { set(1); } else { scenes.forEach((s) => s.classList.remove('is-on')); cur = 0; }
    pick();

    /* ---- 5. « À ton tour » : signer avec le doigt, dans le téléphone. Le trait reste dans la page. ---- */
    const btn = $('[data-sign]', sc);
    const scene = $('.sc--sign', sc);
    const pad = scene && $('.sig__pad', scene);
    if (btn && pad && pad.getContext && 'PointerEvent' in window) {
      const hint = $('[data-sign-hint]', sc);
      const label = $('span', btn);
      let ctx = null;
      let drawing = false;
      let last = null;
      let len = 0;
      const size = () => {
        const r = pad.getBoundingClientRect();
        if (!r.width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        pad.width = Math.round(r.width * dpr);
        pad.height = Math.round(r.height * dpr);
        ctx = pad.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.lineWidth = Math.max(2, r.width / 105);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1F2624';
        len = 0;
      };
      const pos = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      btn.hidden = false;
      btn.addEventListener('click', () => {
        set(2);
        scene.classList.add('is-user');
        scene.classList.remove('is-signed');
        size();
        if (hint) hint.hidden = false;
        if (label && btn.dataset.again) label.textContent = btn.dataset.again;
      });
      pad.addEventListener('pointerdown', (e) => {
        if (!ctx) size();
        e.preventDefault();
        try { pad.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
        drawing = true;
        last = pos(e);
        ctx.beginPath();
        ctx.arc(last[0], last[1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      });
      pad.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        (list.length ? list : [e]).forEach((ev) => {
          const p = pos(ev);
          ctx.beginPath();
          ctx.moveTo(last[0], last[1]);
          ctx.lineTo(p[0], p[1]);
          ctx.stroke();
          len += Math.hypot(p[0] - last[0], p[1] - last[1]);
          last = p;
        });
      });
      const end = () => {
        if (!drawing) return;
        drawing = false;
        if (len > 70) scene.classList.add('is-signed');
      };
      pad.addEventListener('pointerup', end);
      pad.addEventListener('pointercancel', end);
      addEventListener('resize', () => { if (scene.classList.contains('is-user')) { scene.classList.remove('is-signed'); size(); } }, { passive: true });
    }
  }

  /* ---- 6. Le gabarit et la couleur des documents : les deux choix se combinent ---- */
  const sheet = $('[data-sheet]');
  const sw = $('[data-swatches]');
  const tp = $('[data-templates]');
  if (sheet && sw && tp) {
    const name = $('[data-swatch-name]');
    const colors = $$('button', sw);
    const tpls = $$('button', tp);
    let color = 0;
    let tpl = 0;
    let auto = 0;
    let turn = 0;
    let swapT = 0;
    const press = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    const paint = (i) => {
      color = i;
      press(colors, i);
      sheet.style.setProperty('--acc', colors[i].style.getPropertyValue('--c'));
      if (name) name.textContent = colors[i].dataset.name;
    };
    // La feuille s'efface un instant, change de gabarit sans transition, puis revient. Version calme : elle change d'un coup.
    const dress = (i) => {
      tpl = i;
      press(tpls, i);
      clearTimeout(swapT);
      const put = () => {
        sheet.classList.add('is-snap');
        sheet.dataset.tpl = tpls[i].dataset.tpl;
        void sheet.offsetWidth;
        sheet.classList.remove('is-snap', 'is-out');
      };
      if (calm) { put(); return; }
      sheet.classList.add('is-out');
      swapT = setTimeout(put, 170);
    };
    const stop = () => {
      clearInterval(auto);
      auto = -1;
    };
    colors.forEach((b, i) => b.addEventListener('click', () => {
      stop();
      if (name) name.parentNode.setAttribute('aria-live', 'polite');
      paint(i);
    }));
    tpls.forEach((b, i) => b.addEventListener('click', () => {
      stop();
      if (i !== tpl) dress(i);
    }));
    // Tant que personne n'a touché, les couleurs passent toutes seules (et le gabarit, une fois sur trois), seulement
    // quand la feuille est à l'écran.
    if (hasIO && !calm) {
      new IntersectionObserver((es) => {
        if (auto === -1) return;
        clearInterval(auto);
        auto = es[0].isIntersecting ? setInterval(() => {
          turn += 1;
          paint((color + 1) % colors.length);
          if (turn % 3 === 0) dress((tpl + 1) % tpls.length);
        }, 2300) : 0;
      }, { threshold: 0.4 }).observe(sheet);
    }
  }

  /* ---- 7. Le prix : pays et période ---- */
  const pc = $('[data-price]');
  if (pc) {
    const num = $('[data-num]', pc);
    const out = $('span', num);
    const per = $('[data-per]', pc);
    const save = $('[data-save]', pc);
    let country = /^en-US/i.test(navigator.language || '') ? 'us' : 'ca';
    let plan = 'm';
    let swapT = 0;
    const render = (anim) => {
      const key = country + (plan === 'm' ? 'M' : 'Y');
      $$('[data-country]', pc).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.country === country)));
      $$('[data-plan]', pc).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.plan === plan)));
      per.textContent = per.dataset[plan];
      save.textContent = save.dataset[key];
      clearTimeout(swapT);
      if (anim && !calm) {
        num.classList.remove('is-in');
        num.classList.add('is-out');
        swapT = setTimeout(() => {
          out.textContent = num.dataset[key];
          num.classList.remove('is-out');
          void num.offsetWidth;
          num.classList.add('is-in');
        }, 190);
      } else {
        out.textContent = num.dataset[key];
      }
    };
    pc.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.country) country = b.dataset.country;
      if (b.dataset.plan) plan = b.dataset.plan;
      render(true);
    });
    render(false);
  }

  /* ---- 8. À la souris seulement : un peu de profondeur ---- */
  if (fine && !calm) {
    const vis = $('[data-parallax]');
    const hero = vis && vis.closest('section');
    if (hero) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        vis.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5) * -22);
        vis.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5) * -16);
      });
    }
    $$('.feat').forEach((card) => card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
  }
})();
