export function initMotionAndScroll(workbenchApi) {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  let lenis = null;

  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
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
  }

  window.addEventListener('scroll', () => syncScrollNav(window.scrollY), { passive: true });
  syncScrollNav(window.scrollY);

  if (lenis) {
    lenis.on('scroll', ({ scroll }) => {
      syncScrollNav(scroll);
    });
  }

  const scrollTweens = [];

  function bindBidirectionalAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    while (scrollTweens.length) {
      const st = scrollTweens.pop();
      st?.scrollTrigger?.kill();
      st?.kill();
    }

    function addScrollReveal(selector, fromVars, toVars = {}, staggerGroup = false, useParentSection = false) {
      const els = gsap.utils.toArray(selector);
      els.forEach((el, idx) => {
        const delay = staggerGroup ? (idx % 4) * 0.05 : 0;
        const triggerEl = useParentSection ? el.closest('section') || el : el;
        const tween = gsap.fromTo(
          el,
          { opacity: useParentSection ? 0 : 0.28, ...fromVars },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotationY: 0,
            duration: 0.58,
            delay,
            ease: 'power3.out',
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: triggerEl,
              start: useParentSection ? 'top 88%' : 'top 95%',
              end: useParentSection ? 'bottom 12%' : 'bottom -4%',
              toggleActions: 'play reverse play reverse'
            },
            ...toVars
          }
        );
        scrollTweens.push(tween);
      });
    }

    addScrollReveal('.section-header', { x: -22, y: 10 }, {}, false, true);
    addScrollReveal('.lanyard-interactive-card, .bio-notebook-card', { y: 22, rotationY: -5 });
    addScrollReveal('.stat-hero-card, .skill-card, .cert-thumb-card', { y: 24, scale: 0.96 }, {}, true);
    addScrollReveal('.partner-card, .proj-kpi-card', { y: 24, scale: 0.985 });
    addScrollReveal('.timeline-item-row:not(.right)', { x: -30, y: 10 });
    addScrollReveal('.timeline-item-row.right', { x: 30, y: 10 });
    addScrollReveal('.sticky-note-card', { y: -14, scale: 0.95 }, { clearProps: 'opacity,scale,y' }, true);
    addScrollReveal('.pub-3d-showcase, .contact-envelope-wrap', { y: 24, scale: 0.97 });
    ScrollTrigger.refresh();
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
  } else if (lenis) {
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  if (window.Motion && typeof window.Motion.animate === 'function') {
    document.querySelectorAll('.hero-float-chip').forEach((chip, i) => {
      window.Motion.animate(
        chip,
        { y: [0, -7, 0] },
        { duration: 3.4 + i * 0.45, repeat: Infinity, easing: 'ease-in-out' }
      );
    });
  }

  function scrollToSection(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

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
    refreshScrollAnimations: bindBidirectionalAnimations
  };
}
