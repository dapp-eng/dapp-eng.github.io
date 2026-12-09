export function initMotionAndScroll(workbenchApi) {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  let lenis = null;

  if (typeof Lenis !== 'undefined' && !reduceMotion) {
    lenis = new Lenis({
      duration: 1.15,
      easing: easeOutExpo,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2
    });
    lenis.scrollTo(0, { immediate: true, force: true });
  }

  function syncModalScrollLock() {
    const hasOpenModal = Boolean(document.querySelector('.modal-backdrop.open'));
    document.body.classList.toggle('modal-open', hasOpenModal);
    if (lenis) {
      if (hasOpenModal) lenis.stop();
      else lenis.start();
    }
  }

  const modalObserver = new MutationObserver(syncModalScrollLock);
  document.querySelectorAll('.modal-backdrop').forEach((m) => {
    modalObserver.observe(m, { attributes: true, attributeFilter: ['class'] });
  });

  function syncScrollNav(scrollPos) {
    const y = typeof scrollPos === 'number' ? scrollPos : window.scrollY;
    document.body.classList.toggle('nav-scrolled', y > 60);
    const bar = document.getElementById('scroll-progress');
    if (bar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max)).toFixed(4)})`;
    }
  }

  window.addEventListener('scroll', () => syncScrollNav(window.scrollY), { passive: true });
  syncScrollNav(window.scrollY);

  if (lenis) {
    lenis.on('scroll', ({ scroll }) => {
      syncScrollNav(scroll);
    });
  }

  const scrollTweens = [];
  let countObserver = null;

  function parseCountMeta(raw) {
    const str = String(raw || '').trim();
    const m = str.match(/^([^0-9.-]*)(\d[\d,]*\.?\d*)([^0-9]*)$/);
    if (!m) return null;
    const prefix = m[1];
    const numStr = m[2];
    const suffix = m[3];
    if (/(st|nd|rd|th)$/i.test(suffix.trim()) && Number(numStr.replace(/,/g, '')) <= 20) {
      return null;
    }
    const cleanNum = Number(numStr.replace(/,/g, ''));
    if (!Number.isFinite(cleanNum) || cleanNum === 0) return null;
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const useCommas = numStr.includes(',');
    return { prefix, target: cleanNum, decimals, useCommas, suffix };
  }

  function formatCountValue(val, meta) {
    const fixed = val.toFixed(meta.decimals);
    if (!meta.useCommas) return `${meta.prefix}${fixed}${meta.suffix}`;
    const parts = fixed.split('.');
    parts[0] = Number(parts[0]).toLocaleString('en-US');
    return `${meta.prefix}${parts.join('.')}${meta.suffix}`;
  }

  function animateElementNumber(el) {
    const meta = parseCountMeta(el.dataset.countVal);
    if (!meta) return;
    if (el._countRaf) cancelAnimationFrame(el._countRaf);
    const suffixSpan = el.querySelector('.stat-accent');
    const suffixHtml = suffixSpan ? suffixSpan.outerHTML : '';
    const startTs = performance.now();
    const dur = 950;

    function tick(now) {
      const t = Math.min(1, (now - startTs) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.innerHTML = `${formatCountValue(meta.target * eased, meta)}${suffixHtml}`;
      if (t < 1) {
        el._countRaf = requestAnimationFrame(tick);
      } else {
        el.innerHTML = `${formatCountValue(meta.target, meta)}${suffixHtml}`;
        el._countRaf = 0;
      }
    }
    el._countRaf = requestAnimationFrame(tick);
  }

  function bindNumberCounters() {
    if (countObserver) {
      countObserver.disconnect();
      countObserver = null;
    }
    const items = Array.from(document.querySelectorAll('[data-count-val]'));
    if (items.length === 0) return;

    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach((el) => {
        if (!reduceMotion) animateElementNumber(el);
      });
      return;
    }

    countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          countObserver.unobserve(el);
          if (reduceMotion) return;
          animateElementNumber(el);
        });
      },
      { threshold: 0.2 }
    );

    items.forEach((el) => {
      const meta = parseCountMeta(el.dataset.countVal);
      if (meta && !reduceMotion) {
        const suffixSpan = el.querySelector('.stat-accent');
        const suffixHtml = suffixSpan ? suffixSpan.outerHTML : '';
        el.innerHTML = `${formatCountValue(0, meta)}${suffixHtml}`;
      }
    });

    items.forEach((el) => {
      if (parseCountMeta(el.dataset.countVal)) {
        countObserver.observe(el);
      }
    });
  }

  let refreshQueued = false;
  function scheduleRefresh() {
    if (refreshQueued || typeof ScrollTrigger === 'undefined') return;
    refreshQueued = true;
    requestAnimationFrame(() => {
      refreshQueued = false;
      ScrollTrigger.refresh();
    });
  }

  function bindBidirectionalAnimations() {
    bindNumberCounters();
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (reduceMotion) return;

    for (let i = scrollTweens.length - 1; i >= 0; i -= 1) {
      const tw = scrollTweens[i];
      if (tw.totalProgress() === 0) {
        tw.scrollTrigger?.kill();
        tw.kill();
        scrollTweens.splice(i, 1);
      } else if (!tw.isActive()) {
        scrollTweens.splice(i, 1);
      }
    }

    function addScrollReveal(selector, fromVars, toVars = {}, staggerStep = 0.05) {
      const els = gsap.utils.toArray(selector);
      els.forEach((el, idx) => {
        if (el.dataset.rv === '1') return;
        const delay = staggerStep > 0 ? (idx % 4) * staggerStep : 0;
        const tween = gsap.fromTo(
          el,
          { opacity: 0, ...fromVars },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            rotationY: 0,
            rotationX: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.85,
            delay,
            ease: 'power3.out',
            clearProps: 'opacity,transform,clipPath',
            overwrite: 'auto',
            onStart: () => {
              el.dataset.rv = '1';
            },
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              end: 'bottom top',
              toggleActions: 'play none none none'
            },
            ...toVars
          }
        );
        scrollTweens.push(tween);
      });
    }

    addScrollReveal('.section-header .section-kicker', { x: -24, y: 12 }, { duration: 0.55 }, 0);
    addScrollReveal(
      '.section-header .section-title',
      { y: 34, clipPath: 'inset(0 0 100% 0)' },
      { duration: 0.68, delay: 0.08 },
      0);
    addScrollReveal('.section-header .section-lead', { x: 28, y: 10 }, { duration: 0.62, delay: 0.14 }, 0);
    addScrollReveal('.bio-notebook-card p', { y: 20 }, { duration: 0.52 }, 0.06);

    addScrollReveal('.lanyard-interactive-card', { y: 34, rotationY: -9 }, {}, 0);
    addScrollReveal('.bio-notebook-card', { y: 32, scale: 0.96 }, { delay: 0.08 }, 0);
    addScrollReveal('.stat-hero-card', { y: 30, scale: 0.94 }, {}, 0.06);
    addScrollReveal('.partner-card', { y: 26, scale: 0.96 }, {}, 0.045);

    addScrollReveal('.skill-card', { y: 34, rotationX: -18, transformPerspective: 800 }, {}, 0.055);
    addScrollReveal('.kg-panel', { y: 28, scale: 0.97 }, {}, 0);
    gsap.utils.toArray('.skill-bar-fill').forEach((bar) => {
      if (bar.dataset.rv === '1') return;
      const targetW = bar.dataset.targetW || bar.style.width || '0%';
      bar.dataset.targetW = targetW;
      const tw = gsap.fromTo(
        bar,
        { width: '0%' },
        {
          width: targetW,
          duration: 1.1,
          delay: 0.12,
          ease: 'power3.out',
          onStart: () => {
            bar.dataset.rv = '1';
          },
          scrollTrigger: {
            trigger: bar,
            start: 'top 94%',
            end: 'bottom top',
            toggleActions: 'play none none none'
          }
        }
      );
      scrollTweens.push(tw);
    });

    addScrollReveal('.proj-kpi-card', { y: 48, rotationX: -10, transformPerspective: 1200 }, {}, 0.04);

    addScrollReveal('.clips-room-frame', { y: 32, scale: 0.94 }, { duration: 0.8 }, 0);
    addScrollReveal('.clips-tour-bar', { y: 18 }, { delay: 0.1 }, 0);

    addScrollReveal('.timeline-item-row:not(.right)', { x: -44, y: 12 }, {}, 0);
    addScrollReveal('.timeline-item-row.right', { x: 44, y: 12 }, {}, 0);

    addScrollReveal('.cert-spotlight-wrap', { y: 24, scale: 0.96 }, {}, 0);
    addScrollReveal('.cert-wall-wrap', { y: 26, scale: 0.97 }, {}, 0);
    addScrollReveal('#bts-photo-grid', { y: 28 }, {}, 0);

    addScrollReveal('.pub-book-3d', { x: -24, rotationY: -22 }, { duration: 0.72 }, 0);
    addScrollReveal('.pub-details-col', { x: 24 }, { duration: 0.65 }, 0);

    addScrollReveal('.sticky-note-card', { y: -22, scale: 0.93, rotation: 3 }, { clearProps: 'opacity,scale,y' }, 0.07);
    addScrollReveal('.testi-form-box', { x: 24, y: 12 }, {}, 0);

    addScrollReveal('.contact-tile', { x: -24, y: 8 }, {}, 0.06);
    addScrollReveal('.contact-envelope-wrap', { y: 30, scale: 0.96 }, {}, 0);

    scheduleRefresh();
  }

  function playHeroEntrance() {
    if (typeof gsap === 'undefined') return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo(
      '.hero-title-plate',
      { opacity: 0, y: 26, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.68, clearProps: 'transform,opacity' }
    )
      .fromTo(
        '.hero-big-title, .hero-subline',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, stagger: 0.08, duration: 0.48, clearProps: 'transform,opacity' },
        '-=0.38'
      )
      .fromTo(
        '.hero-cta-bar .btn',
        { opacity: 0, y: 12, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, stagger: 0.08, duration: 0.42, clearProps: 'transform,opacity' },
        '-=0.25'
      )
      .fromTo(
        '.hero-float-chip',
        { opacity: 0, scale: 0.85 },
        { opacity: 1, scale: 1, stagger: 0.07, duration: 0.48, clearProps: 'transform,opacity' },
        '-=0.32'
      )
      .fromTo(
        '.hero-role-stack',
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.46, clearProps: 'transform,opacity' },
        '-=0.3'
      );
  }

  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    ScrollTrigger.create({
      trigger: '#home',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        if (workbenchApi) workbenchApi.setScrollProgress(self.progress);
      }
    });

    bindBidirectionalAnimations();
    window.addEventListener('load', scheduleRefresh, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleRefresh);
  } else {
    bindNumberCounters();
    if (lenis) {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  function scrollToSection(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -64, duration: 1.5, easing: easeOutExpo });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  window.addEventListener('portfolio:scroll-by', (e) => {
    const dy = Number(e.detail && e.detail.dy);
    if (!Number.isFinite(dy) || dy === 0) return;
    if (lenis) {
      const y = lenis.scroll + dy;
      lenis.scrollTo(y, { immediate: true, force: true });
    } else {
      window.scrollBy(0, dy);
    }
  });

  function scrollToTopImmediate() {
    window.scrollTo(0, 0);
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
    }
    syncScrollNav(0);
    if (workbenchApi) {
      workbenchApi.setScrollProgress(0);
    }
  }

  return {
    scrollToSection,
    scrollToTopImmediate,
    playHeroEntrance,
    refreshScrollAnimations: bindBidirectionalAnimations
  };
}
