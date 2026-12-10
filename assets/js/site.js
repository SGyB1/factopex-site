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

  /* ---- 4. Le chemin de l'argent. À l'ordi : le téléphone reste en place et la scène suit l'étape lue.
          Sur téléphone : rien n'est épinglé, chaque étape a son téléphone, puis son texte (rien ne passe sous rien). ---- */
  const sc = $('[data-scrolly]');
  if (sc) {
    const steps = $$('.step', sc);
    const main = $('.path__stage', sc);
    const wide = matchMedia('(min-width:960px)');
    // Par étape : combien d'étapes du projet sont faites, et laquelle est en cours (-1 : aucune).
    const STATE = { 0: [0, 0], 1: [0, 0], 2: [0, 0], 3: [1, 1], 4: [2, 2], 5: [4, -1], 6: [4, -1] };
    // Le texte final de chaque montant, gardé avant toute animation (et avant toute copie du téléphone).
    $$('[data-count]', sc).forEach((el) => el.setAttribute('data-text', el.textContent));

    // Un téléphone : la scène montrée, les montants qui comptent, le chrono, le suivi du projet au-dessus.
    // `rest` : le suivi montré quand aucune scène ne joue.
    const makeStage = (root, rest) => {
      const scenes = $$('.sc[data-scene]', root);
      const nodes = $$('.stepper li', root);
      const chrono = $('[data-chrono]', root);
      let cur = -1;
      let timers = [];
      let tick = 0;
      const set = (n) => {
        if (n === cur) return;
        cur = n;
        timers.forEach(clearTimeout);
        timers = [];
        clearInterval(tick);
        scenes.forEach((s) => s.classList.toggle('is-on', +s.dataset.scene === n));
        const [done, at] = n ? STATE[n] : rest;
        nodes.forEach((li, i) => { li.classList.toggle('is-done', i < done); li.classList.toggle('is-cur', i === at); });
        root.classList.remove('is-play');
        if (n > 0 && !calm) { void root.offsetWidth; root.classList.add('is-play'); }
        const scene = scenes.find((s) => +s.dataset.scene === n);
        if (calm || !scene) return;
        $$('[data-count]', scene).forEach((el) => {
          el.textContent = money(0, el.dataset.dec ? +el.dataset.dec : 2);
          el.dataset.final = el.dataset.final || el.getAttribute('data-text') || '';
          timers.push(setTimeout(() => countUp(el), +el.dataset.delay || 0));
        });
        if (n === 3 && chrono) {
          let t = +chrono.dataset.chrono;
          const show = () => { chrono.textContent = `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
          show();
          tick = setInterval(() => { t += 1; show(); }, 1000);
        }
      };
      return { root, set };
    };

    // À l'ordi : un seul téléphone, épinglé.
    const big = makeStage(main, STATE[0]);
    const pick = () => {
      if (!wide.matches) return;
      const vh = innerHeight;
      const line = vh * 0.72;
      let n = 0;
      steps.forEach((s) => { if ($('.step__n', s).getBoundingClientRect().top < line) n = +s.dataset.step; });
      if (n === 0) {
        const r = $('.phone', main).getBoundingClientRect();
        if (r.top + r.height * 0.45 < vh) n = 1;
      }
      if (calm) n = Math.max(1, n);
      steps.forEach((s) => s.classList.toggle('is-cur', +s.dataset.step === Math.max(1, n)));
      big.set(n);
    };

    // Sur téléphone : un téléphone par étape (une copie, avec sa seule scène), fait au premier besoin.
    // La scène joue quand son téléphone est à l'écran, et se remet à zéro quand il en sort.
    let small = null;
    const stack = () => {
      if (small) return;
      small = steps.map((li) => {
        const n = +li.dataset.step;
        const root = main.cloneNode(true);
        root.classList.add('step__stage');
        $$('.sc[data-scene]', root).forEach((s) => { if (+s.dataset.scene === n) s.classList.remove('is-on'); else s.remove(); });
        li.insertBefore(root, li.firstChild);
        const st = makeStage(root, STATE[n - 1]);
        st.n = n;
        st.set(calm || !hasIO ? n : 0);
        return st;
      });
      sc.classList.add('is-stacked');
      if (hasIO) {
        const seen = new IntersectionObserver((es) => es.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
        }), { rootMargin: '0px 0px -6% 0px' });
        steps.forEach((li) => seen.observe(li));
        if (!calm) {
          const io = new IntersectionObserver((es) => es.forEach((e) => {
            const st = small.find((x) => x.root === e.target);
            if (e.intersectionRatio >= 0.4) st.set(st.n); else if (!e.isIntersecting) st.set(0);
          }), { threshold: [0, 0.4] });
          small.forEach((st) => io.observe(st.root));
        }
      } else {
        steps.forEach((li) => li.classList.add('in'));
      }
    };

    let near = !hasIO;
    let queued = false;
    const onScroll = () => {
      if (!near || queued || !wide.matches) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; pick(); });
    };
    if (hasIO) new IntersectionObserver((es) => { near = es[0].isIntersecting; if (near) pick(); }, { rootMargin: '200px 0px' }).observe(sc);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    big.set(calm ? 1 : 0);
    const mode = () => { if (!wide.matches) stack(); pick(); };
    if (wide.addEventListener) wide.addEventListener('change', mode); else wide.addListener(mode);
    mode();

    /* ---- 5. « À ton tour » : signer avec le doigt, dans le téléphone. Le trait reste dans la page. ---- */
    const btn = $('[data-sign]', sc);
    if (btn && 'PointerEvent' in window) {
      const hint = $('[data-sign-hint]', sc);
      const label = $('span', btn);
      const pads = new Map();
      // Le cadre où l'on signe, pour un téléphone donné (celui de l'ordi, ou celui de l'étape 2 sur téléphone).
      const padFor = (st) => {
        if (pads.has(st)) return pads.get(st);
        const scene = $('.sc--sign', st.root);
        const pad = scene && $('.sig__pad', scene);
        if (!pad || !pad.getContext) return null;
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
        pad.addEventListener('pointerdown', (e) => {
          if (!ctx) size();
          if (!ctx) return;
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
        let width = innerWidth;
        addEventListener('resize', () => {
          // Sur téléphone, la barre du navigateur qui se cache change la hauteur : on ne recommence que si la largeur change.
          if (innerWidth === width) return;
          width = innerWidth;
          if (scene.classList.contains('is-user')) { scene.classList.remove('is-signed'); size(); }
        }, { passive: true });
        const api = {
          start: () => {
            st.set(2);
            scene.classList.add('is-user');
            scene.classList.remove('is-signed');
            size();
          },
        };
        pads.set(st, api);
        return api;
      };
      btn.hidden = false;
      btn.addEventListener('click', () => {
        const st = wide.matches ? big : small && small[1];
        const pad = st && padFor(st);
        if (!pad) return;
        pad.start();
        if (hint) hint.hidden = false;
        if (label && btn.dataset.again) label.textContent = btn.dataset.again;
        if (!wide.matches) st.root.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      });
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
    // La feuille tourne sur elle-même, et change de gabarit quand elle est de profil (sans transition).
    // Version calme, ou feuille pas encore montrée : elle change d'un coup.
    const dress = (i) => {
      tpl = i;
      press(tpls, i);
      clearTimeout(swapT);
      const put = () => {
        sheet.classList.add('is-snap');
        sheet.dataset.tpl = tpls[i].dataset.tpl;
        void sheet.offsetWidth;
        sheet.classList.remove('is-snap');
      };
      if (calm || !sheet.classList.contains('in')) { sheet.classList.remove('is-flip'); put(); return; }
      sheet.classList.remove('is-flip');
      void sheet.offsetWidth;
      sheet.classList.add('is-flip');
      swapT = setTimeout(put, 290);
    };
    sheet.addEventListener('animationend', (e) => { if (e.target === sheet) sheet.classList.remove('is-flip'); });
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
      card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2));
      card.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2));
    }));
    // Une lueur de laiton suit la souris (elle ne bouge que pendant que la souris bouge).
    const glow = d.createElement('div');
    glow.className = 'curglow';
    glow.setAttribute('aria-hidden', 'true');
    d.body.appendChild(glow);
    let gx = 0;
    let gy = 0;
    let tx = 0;
    let ty = 0;
    let moving = false;
    const follow = () => {
      gx += (tx - gx) * 0.16;
      gy += (ty - gy) * 0.16;
      glow.style.transform = `translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,0)`;
      if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.6) requestAnimationFrame(follow); else moving = false;
    };
    addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!glow.classList.contains('on')) { gx = tx; gy = ty; glow.classList.add('on'); }
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    d.documentElement.addEventListener('pointerleave', () => glow.classList.remove('on'));
  }

  /* ---- 9. Les effets qui demandent un peu de préparation (jamais dans la version calme) ---- */
  if (!calm) {
    // Les titres arrivent mot par mot : chaque mot dans sa petite fenêtre. Une espace insécable garde ses mots ensemble.
    $$('main h2').forEach((h) => {
      if (!h.closest('.rv')) return;
      let k = 0;
      const walk = (node) => [...node.childNodes].forEach((c) => {
        if (c.nodeType === 1) { walk(c); return; }
        if (c.nodeType !== 3) return;
        const frag = d.createDocumentFragment();
        c.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
          const w = d.createElement('span');
          const inner = d.createElement('span');
          w.className = 'w';
          inner.textContent = part;
          inner.style.setProperty('--w', k);
          k += 1;
          w.appendChild(inner);
          frag.appendChild(w);
        });
        node.replaceChild(frag, c);
      });
      walk(h);
    });

    // La lumière sur le laiton du grand titre : le même mot, en clair, vu par une fenêtre étroite qui glisse.
    const brass = $('.hero__h .brass');
    if (brass) {
      const g = d.createElement('span');
      const t = d.createElement('span');
      g.className = 'glint';
      g.setAttribute('aria-hidden', 'true');
      t.textContent = brass.textContent;
      g.appendChild(t);
      brass.appendChild(g);
    }

    // Les trois zéros : un décompte qui finit à zéro (le lecteur d'écran lit « 0 »).
    $$('.zeros b').forEach((b, i) => {
      if (b.textContent.trim() !== '0') return;
      b.textContent = '';
      const sr = d.createElement('span');
      const roll = d.createElement('span');
      const col = d.createElement('span');
      sr.className = 'vh';
      sr.textContent = '0';
      roll.className = 'roll';
      roll.setAttribute('aria-hidden', 'true');
      roll.style.setProperty('--i', i);
      ['3', '2', '1', '0'].forEach((n, j) => { if (j) col.appendChild(d.createElement('br')); col.appendChild(d.createTextNode(n)); });
      roll.appendChild(col);
      b.appendChild(sr);
      b.appendChild(roll);
    });

    // La bande qui défile penche avec la vitesse du défilement, puis se redresse.
    const band = $('.band');
    if (band) {
      let lastY = scrollY;
      let lean = 0;
      let leaning = false;
      const settle = () => {
        lean *= 0.86;
        if (Math.abs(lean) < 0.05) { lean = 0; leaning = false; band.style.removeProperty('--sk'); return; }
        band.style.setProperty('--sk', lean.toFixed(2));
        requestAnimationFrame(settle);
      };
      addEventListener('scroll', () => {
        const y = scrollY;
        const dy = y - lastY;
        lastY = y;
        if (!band.classList.contains('is-live')) return;
        lean = Math.max(-9, Math.min(9, lean - dy * 0.07));
        if (!leaning) { leaning = true; requestAnimationFrame(settle); }
      }, { passive: true });
    }
  }

  /* ---- 10. La lecture des reçus : l'animation part quand on la voit, puis recommence. Dans la version calme, la fiche est déjà remplie. ---- */
  const scan = $('[data-scan]');
  if (scan && !calm) {
    let fade = 0;
    let again = 0;
    let on = false;
    const stop = () => { clearTimeout(fade); clearTimeout(again); scan.classList.remove('is-play', 'is-out'); };
    const play = () => {
      stop();
      void scan.offsetWidth;
      scan.classList.add('is-play');
      fade = setTimeout(() => scan.classList.add('is-out'), 13400);
      again = setTimeout(play, 14100);
    };
    if (hasIO) {
      new IntersectionObserver((es) => es.forEach((e) => {
        if (e.intersectionRatio >= 0.3) { if (!on) { on = true; play(); } } else if (!e.isIntersecting && on) { on = false; stop(); }
      }), { threshold: [0, 0.3] }).observe(scan);
    } else {
      play();
    }
  }
})();
