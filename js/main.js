/* =========================================================
   RECOVERY — інтерактив і анімації
   GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.13 (локально, js/)
   Без бібліотек або з prefers-reduced-motion сторінка працює
   повністю, лише без анімацій.
   ========================================================= */
(() => {
  'use strict';
  const d = document, html = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Плавний скрол до якорів ---------- */
  let lenis = null;
  const scrollToTarget = (target) => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) { e.preventDefault(); return; } // заглушки href="#"
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    scrollToTarget(t);
  });

  /* ---------- Меню-оверлей ---------- */
  const menu = $('[data-menu]');
  const openers = $$('[data-menu-open]');
  let lastFocus = null;
  const focusables = () => $$('a[href], button', menu);
  const openMenu = () => {
    lastFocus = d.activeElement;
    menu.classList.add('is-open');
    openers.forEach(b => b.setAttribute('aria-expanded', 'true'));
    if (lenis) lenis.stop(); else html.style.overflow = 'hidden';
    setTimeout(() => $('[data-menu-close]', menu).focus(), 60);
  };
  const closeMenu = (restoreFocus = true) => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    openers.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (lenis) lenis.start(); else html.style.overflow = '';
    if (restoreFocus && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  openers.forEach(b => b.addEventListener('click', openMenu));
  $('[data-menu-close]', menu).addEventListener('click', () => closeMenu());
  $$('a', menu).forEach(a => a.addEventListener('click', () => closeMenu(false)));
  d.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') {
      const f = focusables(); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Липка шапка та «нагору» ---------- */
  const hero = $('[data-hero]');
  const topbar = $('[data-topbar]');
  const toTop = $('[data-to-top]');
  const setTopbar = (on) => {
    topbar.classList.toggle('is-visible', on);
    topbar.setAttribute('aria-hidden', String(!on));
    $$('a, button', topbar).forEach(el => { if (on) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1'); });
    if (toTop) toTop.classList.toggle('is-visible', on);
    const mbar = $('[data-mbar]'); if (mbar) mbar.classList.toggle('is-visible', on);
  };
  if (!hero) { const mb = $('[data-mbar]'); if (mb) mb.classList.add('is-visible'); if (toTop) toTop.classList.add('is-visible'); }
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(([en]) => setTopbar(en.intersectionRatio < 0.2), { threshold: [0, 0.2, 0.4] }).observe(hero);
  }

  /* ---------- Мегаменю ---------- */
  const megaRoot = $('[data-mega-root]');
  if (megaRoot) {
    const panels = $$('[data-mega-panel]', megaRoot);
    const triggers = $$('[data-mega]');
    let current = null, openT = 0, closeT = 0, openedAt = 0;
    const place = (trg) => {
      const bar = trg.closest('.topbar__inner');
      const bottom = bar ? bar.getBoundingClientRect().bottom : trg.getBoundingClientRect().bottom;
      megaRoot.style.top = Math.round(bottom + 14) + 'px';
    };
    const open = (slug, trg) => {
      clearTimeout(closeT);
      place(trg);
      panels.forEach(p => p.classList.toggle('is-active', p.dataset.megaPanel === slug));
      triggers.forEach(t => t.setAttribute('aria-expanded', String(t === trg)));
      megaRoot.classList.add('is-open');
      current = slug; openedAt = window.scrollY;
    };
    const close = () => {
      clearTimeout(openT);
      megaRoot.classList.remove('is-open'); current = null;
      triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    };
    const closeLater = () => { clearTimeout(closeT); closeT = setTimeout(close, 200); };
    triggers.forEach((t) => {
      t.addEventListener('mouseenter', () => {
        if (!finePointer || window.innerWidth < 1100) return;
        clearTimeout(openT); clearTimeout(closeT);
        openT = setTimeout(() => open(t.dataset.mega, t), current ? 0 : 90);
      });
      t.addEventListener('mouseleave', () => { clearTimeout(openT); closeLater(); });
      t.addEventListener('click', (e) => {
        if (window.innerWidth < 1100) return;
        if (current !== t.dataset.mega) { e.preventDefault(); e.stopPropagation(); open(t.dataset.mega, t); }
      });
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); open(t.dataset.mega, t); const f = $('#mega-' + t.dataset.mega + ' a'); if (f) f.focus(); }
      });
    });
    megaRoot.addEventListener('mouseenter', () => clearTimeout(closeT));
    megaRoot.addEventListener('mouseleave', closeLater);
    megaRoot.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (!to || (!megaRoot.contains(to) && !to.closest('[data-mega]'))) close();
    });
    d.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !current) return;
      const t = triggers.find(x => x.getAttribute('aria-expanded') === 'true');
      close(); if (t) t.focus();
    });
    d.addEventListener('click', (e) => { if (current && !e.target.closest('[data-mega-root], [data-mega]')) close(); });
    window.addEventListener('scroll', () => { if (current && Math.abs(window.scrollY - openedAt) > 80) close(); }, { passive: true });
    $$('a', megaRoot).forEach(a => a.addEventListener('click', () => close()));
  }

  /* ---------- Мобільне меню: акордеон ---------- */
  $$('.acc__btn[aria-controls]').forEach((b) => b.addEventListener('click', () => {
    const was = b.getAttribute('aria-expanded') === 'true';
    $$('.acc__btn[aria-controls]').forEach(x => x.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(!was));
  }));

  /* ---------- Ціни: вкладки; SEO-текст: «Читати повністю» ---------- */
  d.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) {
      const box = t.closest('.wrap');
      $$('[data-tab]', box).forEach(b => b.setAttribute('aria-selected', b === t ? 'true' : 'false'));
      $$('.price-panel', box).forEach(p => p.classList.toggle('is-on', p.id === t.dataset.tab));
      if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 100);
    }
    const m = e.target.closest('[data-seo-more]');
    if (m) {
      const body = $('[data-seo-body]', m.closest('section') || d);
      const open = !body.classList.contains('is-open');
      body.classList.toggle('is-open', open);
      body.style.maxHeight = open ? body.scrollHeight + 'px' : '';
      m.setAttribute('aria-expanded', String(open));
      m.firstChild.textContent = open ? (m.dataset.less || 'Згорнути') : (m.dataset.more || 'Читати повністю');
      if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 850);
    }
  });

  /* ---------- FAQ ---------- */
  $$('.qa__q').forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 650);
  }));

  /* ---------- Слайдер відгуків ---------- */
  const slider = $('[data-slider]');
  if (slider) {
    const step = () => { const c = $('.review', slider); return c ? c.getBoundingClientRect().width + 20 : 400; };
    $('[data-slider-next]').addEventListener('click', () => slider.scrollBy({ left: step(), behavior: 'smooth' }));
    $('[data-slider-prev]').addEventListener('click', () => slider.scrollBy({ left: -step(), behavior: 'smooth' }));
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); slider.scrollBy({ left: step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); slider.scrollBy({ left: -step(), behavior: 'smooth' }); }
    });
    let down = false, sx = 0, sl = 0;
    slider.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; sx = e.clientX; sl = slider.scrollLeft; slider.classList.add('is-drag');
    });
    window.addEventListener('pointermove', (e) => { if (down) slider.scrollLeft = sl - (e.clientX - sx); });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false; slider.classList.remove('is-drag');
      const w = step(); slider.scrollTo({ left: Math.round(slider.scrollLeft / w) * w, behavior: 'smooth' });
    });
  }

  /* ---------- Форма ---------- */
  const forms = $$('[data-form]');
  const form = forms[forms.length - 1] || null; // нижня форма — для «Передзвоніть мені»
  forms.forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const phone = form.elements.phone;
      if (!phone.value.trim()) { phone.setAttribute('aria-invalid', 'true'); phone.focus(); return; }
      phone.removeAttribute('aria-invalid');
      // TODO: підключити відправку (CRM / пошта / Telegram-бот)
      form.classList.add('is-sent');
      form.reset();
    });
  });
  $$('[data-callback]').forEach(b => b.addEventListener('click', () => {
    scrollToTarget('#contacts');
    if (form) setTimeout(() => form.elements.phone.focus({ preventScroll: true }), 1500);
  }));

  /* ---------- Відгуки: безкінечні стрічки — автопрокрутка, свайп, перетягування ---------- */
  const gRows = $$('.g-row');
  if (gRows.length) {
    html.classList.add('g-js');
    const rows = gRows.map((row) => {
      const group = $('.g-group', row);
      const st = {
        row, group, dir: row.dataset.dir === '-1' ? -1 : 1,
        dur: parseFloat(getComputedStyle(row).getPropertyValue('--dur')) || 70,
        pos: 0, w: 0, hold: 0, hover: false, down: false, moved: false, sx: 0, sl: 0, seen: !('IntersectionObserver' in window),
      };
      const measure = () => { st.w = group.getBoundingClientRect().width; };
      const loop = () => {
        if (!st.w || reduce) return;
        if (row.scrollLeft >= st.w) row.scrollLeft -= st.w;
        else if (row.scrollLeft <= 0) row.scrollLeft += st.w;
      };
      st.measure = measure;
      measure();
      st.pos = st.dir < 0 && !reduce ? st.w : 0;
      row.scrollLeft = st.pos;
      const pause = (ms) => { st.hold = performance.now() + ms; };
      row.addEventListener('mouseenter', () => { st.hover = true; });
      row.addEventListener('mouseleave', () => { st.hover = false; });
      row.addEventListener('touchstart', () => pause(2500), { passive: true });
      row.addEventListener('touchmove', () => pause(2500), { passive: true });
      row.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pause(2000); }, { passive: true });
      row.addEventListener('scroll', () => { if (performance.now() < st.hold || st.down) { loop(); st.pos = row.scrollLeft; } }, { passive: true });
      row.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        st.down = true; st.moved = false; st.sx = e.clientX; st.sl = row.scrollLeft;
      });
      window.addEventListener('pointermove', (e) => {
        if (!st.down) return;
        const dx = e.clientX - st.sx;
        if (!st.moved && Math.abs(dx) > 4) { st.moved = true; row.classList.add('is-drag'); }
        if (st.moved) { row.scrollLeft = st.sl - dx; loop(); st.pos = row.scrollLeft; }
      });
      window.addEventListener('pointerup', () => {
        if (!st.down) return;
        st.down = false; row.classList.remove('is-drag'); pause(1200);
      });
      if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { st.seen = en.isIntersecting; }).observe(row);
      return st;
    });
    let rz = 0;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => rows.forEach(s => { s.measure(); s.pos = s.row.scrollLeft; }), 150); });
    if (!reduce) {
      let last = performance.now();
      const tick = (now) => {
        const dt = Math.max(0, Math.min(64, now - last)); last = now;
        rows.forEach((s) => {
          if (!s.seen || s.hover || s.down || now < s.hold || !s.w) return;
          s.pos += s.dir * (s.w / s.dur) * dt / 1000;
          if (s.pos >= s.w) s.pos -= s.w; else if (s.pos < 0) s.pos += s.w;
          s.row.scrollLeft = s.pos;
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- Свайп-слайдери на мобільному: крапки ---------- */
  $$('[data-swipe]').forEach((box) => {
    const items = Array.from(box.children);
    if (items.length < 2) return;
    const dots = d.createElement('div');
    dots.className = 'swipe-dots';
    dots.setAttribute('aria-hidden', 'true');
    const btns = items.map((it, i) => {
      const b = d.createElement('button');
      b.type = 'button'; b.tabIndex = -1;
      b.addEventListener('click', () => box.scrollTo({ left: it.offsetLeft - items[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' }));
      dots.appendChild(b); return b;
    });
    box.after(dots);
    const update = () => {
      const scrollable = box.scrollWidth > box.clientWidth + 4;
      dots.hidden = !scrollable;
      if (!scrollable) return;
      const step = items[1].offsetLeft - items[0].offsetLeft || 1;
      let i = Math.round(box.scrollLeft / step);
      if (box.scrollLeft + box.clientWidth >= box.scrollWidth - 4) i = items.length - 1;
      btns.forEach((b, k) => b.classList.toggle('is-on', k === i));
    };
    box.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Лайтбокс для фото ---------- */
  const lbGroups = $$('[data-lightbox]');
  if (lbGroups.length) {
    const lb = d.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Перегляд фото');
    lb.innerHTML = '<button class="lb__close" type="button" aria-label="Закрити"><svg aria-hidden="true"><use href="#i-close"/></svg></button>'
      + '<button class="lb__nav lb__prev" type="button" aria-label="Попереднє фото"><svg aria-hidden="true"><use href="#i-arrow-left"/></svg></button>'
      + '<figure class="lb__fig"><img alt=""><figcaption></figcaption></figure>'
      + '<button class="lb__nav lb__next" type="button" aria-label="Наступне фото"><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>';
    d.body.appendChild(lb);
    const lbImg = $('img', lb), lbCap = $('figcaption', lb);
    let list = [], idx = 0, back = null;
    const show = (i) => {
      idx = (i + list.length) % list.length;
      const im = list[idx];
      lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt || '';
      lbCap.textContent = im.alt || '';
    };
    const lbClose = () => {
      lb.classList.remove('is-open');
      setTimeout(() => { lb.hidden = true; }, 250);
      if (lenis) lenis.start(); else html.style.overflow = '';
      if (back) back.focus({ preventScroll: true });
    };
    const lbOpen = (group, im) => {
      list = $$('img', group); back = im;
      lb.classList.toggle('lb--single', list.length < 2);
      show(list.indexOf(im));
      lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-open'));
      if (lenis) lenis.stop(); else html.style.overflow = 'hidden';
      $('.lb__close', lb).focus();
    };
    lbGroups.forEach((g) => $$('img', g).forEach((im) => {
      im.tabIndex = 0; im.setAttribute('role', 'button');
      im.setAttribute('aria-label', 'Збільшити фото' + (im.alt ? ': ' + im.alt : ''));
      im.addEventListener('click', () => lbOpen(g, im));
      im.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(g, im); } });
    }));
    $('.lb__close', lb).addEventListener('click', lbClose);
    $('.lb__prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lb__next', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lbClose(); });
    d.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    let tx = 0;
    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  /* =========================================================
     АНІМАЦІЇ
     ========================================================= */
  const pre = $('.preloader');
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    html.classList.add('no-anim');
    if (pre) pre.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  window.scrollTo(0, 0);

  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  /* --- Розбиття тексту на слова --- */
  const splitWords = (el) => {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          let text = n.textContent;
          const prev = n.previousSibling;
          const lead = text.match(/^[^\s]+/);
          if (lead && prev && prev.nodeType === 1 && prev.tagName !== 'BR') {
            // кома/крапка одразу після <em> — тримаємо разом зі словом
            const nw = d.createElement('span'); nw.className = 'nw';
            prev.replaceWith(nw); nw.appendChild(prev);
            const w = d.createElement('span'); w.className = 'w'; w.textContent = lead[0];
            nw.appendChild(w);
            text = text.slice(lead[0].length);
          }
          const frag = d.createDocumentFragment();
          text.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            const w = d.createElement('span'); w.className = 'w'; w.textContent = part;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return $$('.w', el);
  };

  /* --- HERO: стартові стани (лише головна) --- */
  const heroBg = $('[data-hero-bg]');
  let intro = null;
  if (hero) {
  const heroLines = $$('.hero-title .li');
  const brand = $('[data-brand-mark]');
  if (brand) brand.innerHTML = brand.textContent.split('').map(c => `<span>${c}</span>`).join('');
  gsap.set(heroBg, { scale: 1.14, filter: 'blur(10px)' });
  gsap.set(heroLines, { yPercent: 115 });
  gsap.set('.hero-title .dash', { scaleX: 0 });
  gsap.set('[data-intro="fade"]', { autoAlpha: 0, y: -14 });
  gsap.set('[data-intro="up"]', { autoAlpha: 0, y: 26 });
  gsap.set('[data-intro="pop"]', { autoAlpha: 0, scale: 0.35, rotate: -30 });
  if (brand) gsap.set(brand.children, { autoAlpha: 0, y: 34 });

  intro = gsap.timeline({ paused: true, onComplete: () => gsap.set(heroBg, { clearProps: 'filter' }) });
  intro
    .to(heroBg, { scale: 1, filter: 'blur(0px)', duration: 2.4, ease: 'expo.out' }, 0)
    .to(heroLines, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, 0.2)
    .to('.hero-title .dash', { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0.95)
    .to('[data-intro="fade"]', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.035 }, 0.45)
    .to('[data-intro="up"]', { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12 }, 0.8)
    .to('[data-intro="pop"]', { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.4, ease: 'elastic.out(1, 0.55)' }, 1)
    .to(brand ? brand.children : [], { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.06 }, 1.1);
  }

  const startPage = () => { if (intro) intro.play(); if (lenis) lenis.start(); };

  /* --- Прелоадер --- */
  if (pre) {
    const counter = $('[data-pre-count]', pre);
    const n = { v: 0 };
    gsap.timeline({ onComplete: () => pre.remove() })
      .fromTo('.preloader__icon', { autoAlpha: 0, y: 24, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out' }, 0)
      .to(n, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { counter.textContent = Math.round(n.v); } }, 0)
      .to('.preloader__bar', { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0)
      .to(['.preloader__icon', '.preloader__word', '.preloader__count'], { autoAlpha: 0, y: -30, duration: 0.6, ease: 'power2.in', stagger: 0.05 }, 1.55)
      .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 1.75)
      .add(startPage, 2.05);
  } else startPage();

  /* --- HERO: паралакс при скролі (фон і кругла кнопка рухаються разом) --- */
  if (hero) {
  const heroST = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(heroBg, { yPercent: 14, ease: 'none', scrollTrigger: heroST });
  // yPercent, щоб не конфліктувати з «магнітом» і стартовою анімацією (вони керують x/y)
  gsap.to(['.cta', '.scroll-hint', '.scroll-line'], { yPercent: (i, el) => hero.offsetHeight * 0.14 / el.offsetHeight * 100, ease: 'none', scrollTrigger: { ...heroST, invalidateOnRefresh: true } });
  // заголовок і підзаголовок рухаються разом (однаковий зсув у px), щоб текст не наїжджав на «у Києві»
  gsap.to(['.hero-title', '.hero-lead', '.brand-mark', '.brand-caption'], { yPercent: (i, el) => -hero.offsetHeight * 0.06 / el.offsetHeight * 100, ease: 'none', scrollTrigger: { ...heroST, invalidateOnRefresh: true } });
  }

  /* --- Внутрішні сторінки: поява першого екрана --- */
  const ph = $('[data-page-hero]');
  if (ph) {
    gsap.from($$('[data-ph]', ph), { autoAlpha: 0, y: 40, duration: 1.3, ease: 'expo.out', stagger: 0.08, delay: 0.1, clearProps: 'transform,opacity,visibility' });
  }

  /* --- Методи: горизонтальний скрол із закріпленням (десктоп).
     Створюється ДО всіх тригерів нижче по сторінці, щоб їхні позиції
     враховували відстань закріплення (інакше анімації після блоку
     спрацьовують завчасно, поза екраном). --- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    const sec = $('[data-methods]'), track = $('[data-methods-track]'), bar = $('[data-methods-progress]');
    if (!sec || !track) return;
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.methods__viewport', start: 'center center', end: () => '+=' + dist(),
        pin: sec, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => { if (bar) gsap.set(bar, { scaleX: self.progress }); }
      }
    });
  });

  /* --- Заголовки по словах --- */
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    gsap.fromTo(words, { yPercent: 90, autoAlpha: 0, rotate: 4 }, {
      yPercent: 0, autoAlpha: 1, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  /* --- Поява блоків --- */
  gsap.set('[data-reveal]', { autoAlpha: 0, y: 46 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, clearProps: 'transform,opacity,visibility' })
  });

  /* --- Маніфест: слова «проявляються» під час скролу --- */
  $$('[data-scrub-words]').forEach((el) => {
    const words = splitWords(el);
    gsap.fromTo(words, { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: true }
    });
  });

  /* --- Лічильники --- */
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const fmt = (v) => el.dataset.format === 'space' ? Math.round(v).toLocaleString('uk-UA').replace(/ | |,/g, ' ') : Math.round(v);
    const o = { v: 0 };
    el.textContent = fmt(0);
    gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* --- Розкриття зображень --- */
  $$('[data-img-reveal]').forEach((el) => {
    const img = $('img', el);
    gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    if (img) gsap.fromTo(img, { scale: 1.3 }, { scale: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  /* --- Паралакс зображень --- */
  $$('[data-speed]').forEach((img) => {
    const s = parseFloat(img.dataset.speed) || 0.1;
    gsap.fromTo(img, { yPercent: -s * 50 }, { yPercent: s * 50, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* --- Великий кадр «Простір»: розгортається на весь екран --- */
  const space = $('[data-space-reveal]');
  if (space) {
    gsap.fromTo(space, { clipPath: 'inset(10% 12% 10% 12% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: space, start: 'top 95%', end: 'top 10%', scrub: true } });
  }

  /* --- Кроки: лінія прогресу та активні пункти --- */
  const steps = $('[data-steps]');
  if (steps) {
    gsap.fromTo('[data-steps-line]', { scaleY: 0 }, { scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: steps, start: 'top 62%', end: 'bottom 62%', scrub: true } });
    $$('.step', steps).forEach((st) => {
      ScrollTrigger.create({ trigger: st, start: 'top 64%', onEnter: () => st.classList.add('is-active'), onLeaveBack: () => st.classList.remove('is-active') });
      gsap.from(st.children, { autoAlpha: 0, x: 30, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: st, start: 'top 85%', once: true } });
    });
  }

  /* --- Бігучий рядок: швидкість і напрямок від скролу --- */
  const marquees = $$('[data-marquee]').map((track) => {
    const dir = parseFloat(track.dataset.marquee) || 1;
    const tw = dir > 0
      ? gsap.to(track, { xPercent: -50, duration: 36, ease: 'none', repeat: -1 })
      : gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: 42, ease: 'none', repeat: -1 });
    tw.totalTime(tw.duration() * 500); // запас, щоб можна було крутити назад
    return tw;
  });
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 4);
      marquees.forEach((tw) => {
        gsap.to(tw, { timeScale: self.direction * boost, duration: 0.25, overwrite: true,
          onComplete: () => gsap.to(tw, { timeScale: self.direction, duration: 1.2, ease: 'power2.out' }) });
      });
    }
  });

  /* --- Футер: великий логотип по літерах --- */
  const fw = $('[data-footer-word]');
  if (fw) {
    fw.innerHTML = fw.textContent.split('').map(c => `<span>${c}</span>`).join('');
    gsap.from(fw.children, { yPercent: 100, autoAlpha: 0, duration: 1.4, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: fw, start: 'top 95%', once: true } });
  }

  /* --- Курсор і «магнітні» кнопки (лише миша) --- */
  if (finePointer) {
    html.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor-dot'), label = $('span', cur);
    gsap.set([cur, dot], { autoAlpha: 0 });
    const cx = gsap.quickTo(cur, 'x', { duration: 0.55, ease: 'power3' });
    const cy = gsap.quickTo(cur, 'y', { duration: 0.55, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    let shown = false;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!shown) { shown = true; gsap.set([cur, dot], { x: e.clientX, y: e.clientY }); gsap.to([cur, dot], { autoAlpha: 1, duration: 0.3 }); }
      cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY);
    }, { passive: true });
    html.addEventListener('mouseleave', () => { shown = false; gsap.to([cur, dot], { autoAlpha: 0, duration: 0.3 }); });
    d.addEventListener('pointerover', (e) => {
      // над полями вводу та картою показуємо лише системний курсор
      const native = e.target.closest('input:not([type="radio"]):not([type="checkbox"]), textarea, select, iframe');
      if (shown) gsap.to([cur, dot], { autoAlpha: native ? 0 : 1, duration: 0.2, overwrite: 'auto' });
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('a, button, input, select, textarea, label, [data-slider]');
      cur.classList.toggle('is-label', !!lab);
      if (lab) label.textContent = lab.dataset.cursor;
      cur.classList.toggle('is-hover', !lab && !!hov);
    });

    $$('[data-magnetic]').forEach((el) => {
      const k = el.classList.contains('cta') ? 0.3 : 0.22;
      const mx = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * k);
        my((e.clientY - (r.top + r.height / 2)) * k);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* --- Перерахунок після завантаження шрифтів і зображень --- */
  ScrollTrigger.sort();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
