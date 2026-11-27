/* ==========================================================================
   ZONA FITNESS SUR — Motion Engine (GSAP + ScrollTrigger + Lenis) & UI Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  if (hasGSAP && hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ------------------------------------------------------------------------
     1. Estado en vivo del gimnasio (Hora local de Venezuela UTC-4)
     ------------------------------------------------------------------------ */
  function updateLiveStatus() {
    const dot = document.getElementById('liveDot');
    const text = document.getElementById('liveText');
    if (!dot || !text) return;

    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const veDate = new Date(utcMs - 4 * 3600000);
    const day = veDate.getDay();
    const mins = veDate.getHours() * 60 + veDate.getMinutes();

    let isOpen = false;
    let label = 'Cerrado · Abrimos Lun 6am';

    if (day >= 1 && day <= 5) {
      if (mins >= 360 && mins < 1260) {
        isOpen = true;
        label = 'Abierto hoy · Hasta 9:00 PM';
      } else if (mins < 360) {
        label = 'Abre hoy · 6:00 AM';
      } else {
        label = day === 5 ? 'Cerrado · Sáb 8:30 AM' : 'Cerrado · Mañana 6:00 AM';
      }
    } else if (day === 6) {
      if (mins >= 510 && mins < 960) {
        isOpen = true;
        label = 'Abierto hoy · Hasta 4:00 PM';
      } else if (mins < 510) {
        label = 'Abre hoy · 8:30 AM';
      } else {
        label = 'Cerrado · Lun 6:00 AM';
      }
    }

    dot.classList.toggle('closed', !isOpen);
    text.textContent = label;
  }
  updateLiveStatus();

  /* ------------------------------------------------------------------------
     2. Lenis Smooth Scroll + Navbar Glassmorphism + Progress Bar
     ------------------------------------------------------------------------ */
  let lenis = null;
  if (hasLenis && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (hasGSAP && hasScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgressBar');

  function handleScrollUI() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('scrolled', y > 30);

    if (progressBar) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    }
  }
  window.addEventListener('scroll', handleScrollUI, { passive: true });
  handleScrollUI();

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl, { offset: -64 });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  /* ------------------------------------------------------------------------
     3. Preloader Cinemático + Entrada Coreografiada del Hero
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloaderBar');
  const preloaderCount = document.getElementById('preloaderCount');

  function runHeroEntrance() {
    if (!hasGSAP || prefersReducedMotion) return;

    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero-line-inner', {
      yPercent: 112,
      duration: 0.9,
      stagger: 0.1,
    })
      .from(
        '.hero-stagger',
        {
          y: 24,
          opacity: 0,
          duration: 0.72,
          stagger: 0.1,
        },
        '-=0.5'
      )
      .to(
        '#heroImg',
        {
          scale: 1,
          duration: 1.4,
          ease: 'power3.out',
        },
        0
      );
  }

  if (preloader && hasGSAP && !prefersReducedMotion) {
    const counter = { val: 0 };
    const preTl = gsap.timeline({
      onComplete: () => {
        preloader.style.display = 'none';
      },
    });

    preTl
      .to(counter, {
        val: 100,
        duration: 0.6,
        ease: 'power2.inOut',
        onUpdate: () => {
          const n = Math.round(counter.val);
          if (preloaderCount) preloaderCount.textContent = String(n).padStart(2, '0');
          if (preloaderBar) preloaderBar.style.transform = `scaleX(${n / 100})`;
        },
      })
      .to(preloader, {
        yPercent: -100,
        duration: 0.65,
        ease: 'power4.inOut',
        onStart: runHeroEntrance,
      });

    setTimeout(() => {
      if (preloader) preloader.style.display = 'none';
    }, 2000);
  } else {
    if (preloader) preloader.style.display = 'none';
    runHeroEntrance();
  }

  /* ------------------------------------------------------------------------
     4. Rotador Blindado del Titular Hero (Cero recortes, cero palabras a mitad)
     ------------------------------------------------------------------------ */
  const rotWords = Array.from(document.querySelectorAll('.hero-rotator-word'));
  if (rotWords.length > 1 && !prefersReducedMotion) {
    let currentIdx = 0;

    setInterval(() => {
      if (document.hidden) return;
      const prevEl = rotWords[currentIdx];
      const nextIdx = (currentIdx + 1) % rotWords.length;
      const nextEl = rotWords[nextIdx];

      // Limpiar cualquier estado residual antes de animar
      rotWords.forEach((el) => {
        if (el !== prevEl && el !== nextEl) {
          el.classList.remove('is-active', 'is-exit');
        }
      });

      // Preparar siguiente palabra abajo sin transición, luego animar
      nextEl.style.transition = 'none';
      nextEl.classList.remove('is-exit', 'is-active');
      void nextEl.offsetHeight;
      nextEl.style.transition = '';

      prevEl.classList.remove('is-active');
      prevEl.classList.add('is-exit');
      nextEl.classList.add('is-active');

      currentIdx = nextIdx;
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     5. Parallax y Scroll Reveals con GSAP ScrollTrigger
     ------------------------------------------------------------------------ */
  if (hasGSAP && hasScrollTrigger && !prefersReducedMotion) {
    gsap.to('#heroImg', {
      yPercent: 12,
      ease: 'none',
      scrollTrigger: {
        trigger: '#inicio',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    gsap.fromTo(
      '#boxeoImg',
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: 'none',
        scrollTrigger: {
          trigger: '#boxeo',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );

    const boxeoVid = document.getElementById('boxeoImg');
    if (boxeoVid) {
      boxeoVid.muted = true;
      boxeoVid.play().catch(() => {});
    }

    gsap.utils.toArray('.reveal-up').forEach((el) => {
      gsap.from(el, {
        y: 30,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Manifiesto — Scrub calibrado para 100% encendido al centrar sección
     ------------------------------------------------------------------------ */
  const manifestoEl = document.getElementById('manifestoQuote');
  if (manifestoEl) {
    const rawText = manifestoEl.dataset.text || manifestoEl.textContent.trim();
    const words = rawText.split(/\s+/);

    manifestoEl.innerHTML = words
      .map((w, i) => {
        const clean = w.toLowerCase();
        const isAccent =
          (clean === 'entrenar' && words[i + 1]?.toLowerCase() === 'duro,') ||
          clean === 'duro,' ||
          clean === 'membresía' ||
          clean === 'dorada.';
        return `<span class="m-word${isAccent ? ' is-accent' : ''}">${w}</span>`;
      })
      .join(' ');

    const wordNodes = Array.from(manifestoEl.querySelectorAll('.m-word'));

    if (hasGSAP && hasScrollTrigger && !prefersReducedMotion) {
      ScrollTrigger.create({
        trigger: '#manifiesto',
        start: 'top 84%',
        end: 'center 60%',
        scrub: 0.2,
        onUpdate: (self) => {
          const litCount = Math.ceil(self.progress * wordNodes.length);
          wordNodes.forEach((node, idx) => {
            node.classList.toggle('is-lit', idx < litCount);
          });
        },
      });
    } else {
      wordNodes.forEach((node) => node.classList.add('is-lit'));
    }
  }

  /* ------------------------------------------------------------------------
     7. Entrenamientos — Videos Reales por Disciplina con Reveal Clip-Path
     ------------------------------------------------------------------------ */
  const disciplines = [
    {
      badge: '01 · FUERZA PURA',
      title: 'Pesas libres',
      desc: 'Barras, mancuernas y discos para construir fuerza real.',
      video: 'assets/media/train-pesas.mp4?v=95',
      poster: 'assets/media/train-pesas-poster.jpg?v=95',
      tags: ['Barras olímpicas', 'Mancuernas calibradas', 'Racks de potencia'],
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Pesas%20libres',
    },
    {
      badge: '02 · ACONDICIONAMIENTO',
      title: 'Funcional',
      desc: 'Circuitos con tu propio peso, sogas y cajones.',
      video: 'assets/media/train-funcional.mp4?v=95',
      poster: 'assets/media/train-funcional-poster.jpg?v=95',
      tags: ['Rueda abdominal', 'Salto al cajón', 'Battle ropes y turf'],
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Funcional',
    },
    {
      badge: '03 · RESISTENCIA',
      title: 'Cardio',
      desc: 'Bicicletas, cinta y remo para encender el motor.',
      video: 'assets/media/train-cardio.mp4?v=95',
      poster: 'assets/media/train-cardio-poster.jpg?v=95',
      tags: ['Caminadoras', 'Air Bike', 'Resistencia metabólica'],
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Cardio',
    },
    {
      badge: '04 · BIOMECÁNICA',
      title: 'Fuerza y máquinas',
      desc: 'Máquinas guiadas para entrenar seguro y progresivo.',
      video: 'assets/media/train-maquinas.mp4?v=95',
      poster: 'assets/media/train-maquinas-poster.jpg?v=95',
      tags: ['Polea alta y cables', 'Glúteo asistido', 'Sentadilla hack'],
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Fuerza%20y%20m%C3%A1quinas',
    },
  ];

  const trainTabs = Array.from(document.querySelectorAll('.train-tab'));
  const trainVidPrev = document.getElementById('trainVidPrev');
  const trainVidCurr = document.getElementById('trainVidCurr');
  const trainOverlay = document.getElementById('trainOverlay');
  const trainBadge = document.getElementById('trainBadge');
  const trainTitle = document.getElementById('trainTitle');
  const trainDesc = document.getElementById('trainDesc');
  const trainTags = document.getElementById('trainTags');
  const trainCta = document.getElementById('trainCta');

  let activeTrain = 0;

  function setDiscipline(index) {
    if (index === activeTrain) return;
    const item = disciplines[index];
    const prevItem = disciplines[activeTrain];
    if (!item) return;

    trainTabs.forEach((t, i) => {
      const active = i === index;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });

    if (trainVidPrev && trainVidCurr) {
      trainVidPrev.poster = prevItem.poster;
      trainVidPrev.src = prevItem.video;
      trainVidPrev.pause();

      trainVidCurr.poster = item.poster;
      trainVidCurr.src = item.video;
      trainVidCurr.setAttribute('aria-label', `Entrenamiento real de ${item.title} en Zona Fitness Sur`);
      trainVidCurr.load();
      trainVidCurr.play().catch(() => {});

      if (hasGSAP && !prefersReducedMotion) {
        gsap.killTweensOf([trainVidCurr, trainOverlay]);
        gsap.fromTo(
          trainVidCurr,
          { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.06 },
          { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.62, ease: 'power3.inOut' }
        );
        gsap.fromTo(
          trainOverlay,
          { y: 12, opacity: 0.4 },
          { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }
        );
      }
    }

    if (trainBadge) trainBadge.textContent = item.badge;
    if (trainTitle) trainTitle.textContent = item.title;
    if (trainDesc) trainDesc.textContent = item.desc;
    if (trainTags) {
      trainTags.innerHTML = item.tags.map((t) => `<span class="train-tag">${t}</span>`).join('');
    }
    if (trainCta) {
      trainCta.href = item.wa;
      trainCta.firstChild.textContent = `Consultar sobre ${item.title} `;
    }

    activeTrain = index;
  }

  trainTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.train);
      setDiscipline(idx);
    });
  });

  /* ------------------------------------------------------------------------
     8. Planes: Filtros por Categoría + Selector Interactivo de Boxeo
     ------------------------------------------------------------------------ */
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const planCards = Array.from(document.querySelectorAll('.plan-card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));

      const visibleCards = [];
      planCards.forEach((card) => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('is-hidden', !match);
        if (match) visibleCards.push(card);
      });

      if (hasGSAP && !prefersReducedMotion) {
        gsap.fromTo(
          visibleCards,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: 'power2.out' }
        );
      }
      if (hasScrollTrigger) ScrollTrigger.refresh();
    });
  });

  const boxeoTiers = {
    diario: {
      price: '5',
      unit: '/ 1 clase',
      detail: '1 sesión personalizada de boxeo',
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Boxeo%20Diario%20(%245)',
    },
    semanal: {
      price: '10',
      unit: '/ 2 clases',
      detail: '2 sesiones personalizadas a la semana',
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Boxeo%20Semanal%20(%2410)',
    },
    mensual: {
      price: '30',
      unit: '/ 8 clases',
      detail: '8 sesiones personalizadas al mes',
      wa: 'https://wa.me/584246113273?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20Boxeo%20Mensual%20(%2430)',
    },
  };

  const tierBtns = Array.from(document.querySelectorAll('[data-boxeo-tier]'));
  const boxeoPrice = document.getElementById('boxeoPrice');
  const boxeoUnit = document.getElementById('boxeoUnit');
  const boxeoDetail = document.getElementById('boxeoDetail');
  const boxeoPlanCta = document.getElementById('boxeoPlanCta');

  tierBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.boxeoTier;
      const tier = boxeoTiers[key];
      if (!tier) return;
      tierBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (boxeoPrice) boxeoPrice.textContent = tier.price;
      if (boxeoUnit) boxeoUnit.textContent = tier.unit;
      if (boxeoDetail) boxeoDetail.textContent = tier.detail;
      if (boxeoPlanCta) boxeoPlanCta.href = tier.wa;
    });
  });

  /* ------------------------------------------------------------------------
     9. Acordeón FAQ Animado (Grid 0fr -> 1fr)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
  });

  /* ------------------------------------------------------------------------
     10. Menú Móvil + Modal "Agendar Visita" -> WhatsApp Prellenado
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function toggleDrawer(forceState) {
    if (!menuToggle || !mobileDrawer) return;
    const next = typeof forceState === 'boolean' ? forceState : !mobileDrawer.classList.contains('open');
    mobileDrawer.classList.toggle('open', next);
    menuToggle.classList.toggle('open', next);
    menuToggle.setAttribute('aria-expanded', String(next));
    mobileDrawer.setAttribute('aria-hidden', String(!next));
  }

  if (menuToggle) menuToggle.addEventListener('click', () => toggleDrawer());
  document.querySelectorAll('[data-drawer-link]').forEach((el) => {
    el.addEventListener('click', () => toggleDrawer(false));
  });

  const visitModal = document.getElementById('visitModal');
  const modalKicker = document.getElementById('modalKicker');
  const modalClose = document.getElementById('modalClose');
  const visitForm = document.getElementById('visitForm');

  function openModal(contextLabel) {
    if (!visitModal) return;
    if (modalKicker && contextLabel) modalKicker.textContent = contextLabel;
    visitModal.classList.add('open');
    visitModal.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
  }

  function closeModal() {
    if (!visitModal) return;
    visitModal.classList.remove('open');
    visitModal.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  }

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.openModal));
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (visitModal) {
    visitModal.addEventListener('click', (e) => {
      if (e.target === visitModal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      toggleDrawer(false);
    }
  });

  function setupChoiceGroup(containerId) {
    const group = document.getElementById(containerId);
    if (!group) return;
    const chips = Array.from(group.querySelectorAll('.choice-chip'));
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.toggle('is-selected', c === chip));
      });
    });
  }
  setupChoiceGroup('goalChips');
  setupChoiceGroup('timeChips');

  if (visitForm) {
    visitForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('visitorName')?.value || '').trim();
      const goal = document.querySelector('#goalChips .choice-chip.is-selected')?.dataset.val || 'Membresía';
      const time = document.querySelector('#timeChips .choice-chip.is-selected')?.dataset.val || 'Mañana';
      const msg = `Hola Zona Fitness Sur, soy ${name}. Quiero agendar una visita. Interés: ${goal}. Horario preferido: ${time}.`;
      const url = `https://wa.me/584246113273?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener');
      closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     11. Recorrido Virtual 360° Interactivo (Motor Nativo GPU + Hotspots)
     ------------------------------------------------------------------------ */
  const tourStage = document.getElementById('tourStage');
  const tourViewport = document.getElementById('tourViewport');
  const tourCanvas = document.getElementById('tourCanvas');
  const tourImg = document.getElementById('tourImg');
  const tourHotspots = document.getElementById('tourHotspots');
  const tourCompass = document.getElementById('tourCompass');
  const sceneBtns = Array.from(document.querySelectorAll('.tour-scene-btn'));

  if (tourStage && tourViewport && tourCanvas && tourImg) {
    const tourScenes = [
      {
        title: '01 · ENTRADA Y RECEPCIÓN · 4K',
        src: 'assets/media/tour-01-entrada.jpg?v=121',
        hotspots: [
          { x: 48, y: 52, label: 'Ir a Cardio (Caminadoras) →', target: 1 },
          { x: 66, y: 56, label: 'Ir a Sala Principal →', target: 2 },
        ],
      },
      {
        title: '02 · ZONA CARDIOVASCULAR · 4K',
        src: 'assets/media/tour-02-cardio.jpg?v=121',
        hotspots: [
          { x: 32, y: 54, label: '← Volver a Entrada', target: 0 },
          { x: 48, y: 48, label: '← Ir a Sala Principal & Máquinas', target: 2 },
          { x: 66, y: 50, label: '↑ Ir a Boxeo (Ring)', target: 7 },
        ],
      },
      {
        title: '03 · SALA PRINCIPAL & MÁQUINAS · 4K',
        src: 'assets/media/tour-03-sala.jpg?v=121',
        hotspots: [
          { x: 32, y: 54, label: '← Volver a Cardio', target: 1 },
          { x: 46, y: 46, label: '← Ir a Fuerza & Lockers', target: 3 },
          { x: 60, y: 52, label: '↑ Ir a Área Funcional', target: 4 },
          { x: 80, y: 50, label: 'Entrada Cafetín →', target: 8 },
        ],
      },
      {
        title: '04 · FUERZA & LOCKERS · 4K',
        src: 'assets/media/tour-04-fuerza.jpg?v=121',
        hotspots: [
          { x: 64, y: 54, label: 'Sala Principal →', target: 2 },
          { x: 42, y: 46, label: '↑ Ir a Área Funcional', target: 4 },
        ],
      },
      {
        title: '05 · ÁREA FUNCIONAL · 4K',
        src: 'assets/media/tour-05-funcional.jpg?v=121',
        hotspots: [
          { x: 32, y: 54, label: '← Fuerza & Lockers', target: 3 },
          { x: 48, y: 46, label: '← Ir a Pesas Libres', target: 5 },
          { x: 66, y: 54, label: 'Ir a Poleas & Pecho →', target: 6 },
        ],
      },
      {
        title: '06 · PESAS LIBRES · 4K',
        src: 'assets/media/tour-06-pesas.jpg?v=121',
        hotspots: [
          { x: 34, y: 54, label: '↑ Área Funcional', target: 4 },
          { x: 58, y: 48, label: '← Ir a Poleas & Pecho', target: 6 },
        ],
      },
      {
        title: '07 · POLEAS & MÁQUINAS DE PECHO · 4K',
        src: 'assets/media/tour-09-poleas.jpg?v=121',
        hotspots: [
          { x: 32, y: 50, label: '← Ir a Boxeo (Ring)', target: 7 },
          { x: 66, y: 54, label: 'Pesas Libres →', target: 5 },
        ],
      },
      {
        title: '08 · ZONA DE BOXEO & RING · 4K',
        src: 'assets/media/tour-07-boxeo.jpg?v=121',
        hotspots: [
          { x: 36, y: 52, label: '↑ Poleas & Pecho', target: 6 },
          { x: 54, y: 50, label: '↑ Ir a Entrada de Cafetín', target: 8 },
        ],
      },
      {
        title: '09 · ENTRADA A CAFETÍN (ZONA COFFEE) · 4K',
        src: 'assets/media/tour-10-cafetin-entrada.jpg?v=121',
        noZoom: true,
        hotspots: [
          { x: 68, y: 62, label: 'Volver a Boxeo →', target: 7 },
          { x: 48, y: 50, label: '↑ Entrar a Barra Zona Coffee', target: 9 },
        ],
      },
      {
        title: '10 · BARRA & PASILLO ZONA COFFEE · 4K',
        src: 'assets/media/tour-11-cafetin-barra.jpg?v=121',
        hotspots: [
          { x: 32, y: 54, label: '← Vista Interior del Salón', target: 10 },
          { x: 50, y: 66, label: '← Volver a Entrada Cafetín', target: 8 },
          { x: 66, y: 48, label: '↑ Salida del Cafetín', target: 11 },
        ],
      },
      {
        title: '11 · VISTA INTERIOR DEL SALÓN (ZONA COFFEE) · 4K',
        src: 'assets/media/tour-11b-cafetin-salon.jpg?v=121',
        hotspots: [
          { x: 42, y: 50, label: '↑ Salida del Cafetín', target: 11 },
          { x: 62, y: 38, label: '↑ Área de Mesas & Espejo', target: 12 },
        ],
      },
      {
        title: '12 · SALIDA DEL CAFETÍN (ZONA COFFEE) · 4K',
        src: 'assets/media/tour-12-cafetin-mesas.jpg?v=121',
        hotspots: [
          { x: 36, y: 54, label: '← Área de Mesas & Espejo', target: 12 },
          { x: 60, y: 48, label: 'Salida del Cafetín ↗', target: 0 },
        ],
      },
      {
        title: '13 · ÁREA DE MESAS & ESPEJO (ZONA COFFEE) · 4K',
        src: 'assets/media/tour-13-cafetin-salida.jpg?v=121',
        hotspots: [
          { x: 36, y: 56, label: '← Vista Interior del Salón', target: 10 },
          { x: 58, y: 48, label: '↑ Salida del Cafetín', target: 11 },
        ],
      },
    ];

    let activeSceneIdx = 0;
    let panX = 0; // -1 a +1
    let panY = 0; // -1 a +1
    let targetPanX = 0;
    let targetPanY = 0;
    let zoom = 1.0;
    let targetZoom = 1.0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;
    let lastInteractTime = 0;
    let autoDir = 1;

    function renderHotspots(scene) {
      if (!tourHotspots) return;
      tourHotspots.innerHTML = scene.hotspots
        .map(
          (h) =>
            `<button type="button" class="tour-hotspot" style="left:${h.x}%;top:${h.y}%;" data-goto="${h.target}">${h.label}</button>`
        )
        .join('');
      tourHotspots.querySelectorAll('[data-goto]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => e.stopPropagation());
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          loadTourScene(Number(btn.dataset.goto));
        });
      });
    }

    function loadTourScene(index) {
      const scene = tourScenes[index];
      if (!scene) return;
      activeSceneIdx = index;

      sceneBtns.forEach((b, i) => b.classList.toggle('is-active', i === index));
      tourCanvas.style.opacity = '0.3';

      setTimeout(() => {
        tourImg.src = scene.src;
        tourImg.alt = scene.title;
        renderHotspots(scene);
        targetPanX = 0;
        targetPanY = scene.noZoom ? 0.35 : 0;
        targetZoom = 1.0;
        tourCanvas.style.opacity = '1';
      }, 150);
    }

    renderHotspots(tourScenes[0]);

    sceneBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        loadTourScene(Number(btn.dataset.scene));
      });
    });

    // Pointer drag (Mouse + Touch unificados)
    tourViewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tour-hotspot')) return;
      isDragging = true;
      lastInteractTime = performance.now();
      startX = e.clientX;
      startY = e.clientY;
      startPanX = targetPanX;
      startPanY = targetPanY;
      tourViewport.classList.add('is-dragging');
      tourViewport.setPointerCapture?.(e.pointerId);
    });

    tourViewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      lastInteractTime = performance.now();
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const vw = Math.max(320, tourViewport.clientWidth);
      const vh = Math.max(240, tourViewport.clientHeight);
      targetPanX = Math.max(-1, Math.min(1, startPanX + (dx / vw) * 2.2));
      targetPanY = Math.max(-1, Math.min(1, startPanY + (dy / vh) * 2.2));
    });

    function endDrag() {
      isDragging = false;
      tourViewport.classList.remove('is-dragging');
    }
    tourViewport.addEventListener('pointerup', endDrag);
    tourViewport.addEventListener('pointercancel', endDrag);

    // Controles manuales
    document.getElementById('tourLeft')?.addEventListener('click', () => {
      lastInteractTime = performance.now();
      targetPanX = Math.min(1, targetPanX + 0.35);
    });
    document.getElementById('tourRight')?.addEventListener('click', () => {
      lastInteractTime = performance.now();
      targetPanX = Math.max(-1, targetPanX - 0.35);
    });
    document.getElementById('tourZoomIn')?.addEventListener('click', () => {
      lastInteractTime = performance.now();
      targetZoom = Math.min(1.65, targetZoom + 0.16);
    });
    document.getElementById('tourZoomOut')?.addEventListener('click', () => {
      lastInteractTime = performance.now();
      targetZoom = Math.max(1.02, targetZoom - 0.16);
    });
    document.getElementById('tourFullscreen')?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        tourStage.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    // Loop de física y auto-recorrido suave 60fps (siempre activo cuando no se arrastra)
    function tickTour(now) {
      if (!isDragging && now - lastInteractTime > 2200) {
        targetPanX += 0.0022 * autoDir;
        if (targetPanX > 0.85) autoDir = -1;
        if (targetPanX < -0.85) autoDir = 1;
      }

      panX += (targetPanX - panX) * 0.12;
      panY += (targetPanY - panY) * 0.12;
      zoom += (targetZoom - zoom) * 0.12;

      const vw = tourViewport.clientWidth;
      const vh = tourViewport.clientHeight;
      const imgAspect =
        tourImg.naturalWidth && tourImg.naturalHeight
          ? tourImg.naturalWidth / tourImg.naturalHeight
          : 1.88;

      // Todas las tomas cubren el 100% del cuadro sin franjas laterales negras; en noZoom encaja preservando la proporción natural de la foto
      const isNoZoom = tourScenes[activeSceneIdx] && tourScenes[activeSceneIdx].noZoom;
      let baseH, baseW;
      if (isNoZoom) {
        // Cubrir el 100% del cuadro sin franjas negras y preservando la proporción exacta de la foto (sin deformar ni hacer zoom extra)
        baseW = Math.max(vw * 1.005, vh * 1.005 * imgAspect);
        baseH = baseW / imgAspect;
      } else {
        baseH = vh * 1.10;
        baseW = baseH * imgAspect;
        const minW = imgAspect < 1.1 ? vw * 1.04 : vw * 1.24;
        if (baseW < minW) {
          baseW = minW;
          baseH = baseW / imgAspect;
        }
      }

      tourCanvas.style.width = `${Math.round(baseW)}px`;
      tourCanvas.style.height = `${Math.round(baseH)}px`;

      const cw = baseW * zoom;
      const ch = baseH * zoom;

      const maxOffsetX = Math.max(0, (cw - vw) * 0.49 - 2);
      const maxOffsetY = Math.max(0, (ch - vh) * 0.48 - 2);

      const tx = panX * maxOffsetX;
      const ty = panY * maxOffsetY;

      tourCanvas.style.transform = `translate3d(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px), 0) scale(${zoom.toFixed(3)})`;

      if (tourCompass) {
        const deg = Math.round(180 - panX * 85);
        tourCompass.textContent = `${deg}° · ${tourScenes[activeSceneIdx].title}`;
      }

      requestAnimationFrame(tickTour);
    }
    requestAnimationFrame(tickTour);
  }

  /* ------------------------------------------------------------------------
     12. Carrusel Interactivo de Instalaciones (#gimnasio)
     ------------------------------------------------------------------------ */
  const clubCarousel = document.getElementById('clubCarousel');
  if (clubCarousel) {
    const slides = Array.from(clubCarousel.querySelectorAll('.club-slide'));
    const counterEl = document.getElementById('carouselCounter');
    const captionEl = document.getElementById('carouselCaption');
    const kickerEl = document.getElementById('carouselKicker');
    const dotsWrap = document.getElementById('carouselDots');
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');

    let slideIdx = 0;
    let isHovered = false;
    let autoTimer = null;

    if (dotsWrap) {
      dotsWrap.innerHTML = slides
        .map((_, i) => `<button type="button" class="carousel-dot${i === 0 ? ' is-active' : ''}" data-slide="${i}" aria-label="Ver foto ${i + 1}"></button>`)
        .join('');
    }
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.carousel-dot')) : [];

    function goToSlide(nextIndex) {
      slideIdx = (nextIndex + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === slideIdx));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === slideIdx));

      const activeSlide = slides[slideIdx];
      if (counterEl) {
        counterEl.textContent = `${String(slideIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      }
      if (captionEl && activeSlide?.dataset.caption) captionEl.textContent = activeSlide.dataset.caption;
      if (kickerEl && activeSlide?.dataset.kicker) kickerEl.textContent = activeSlide.dataset.kicker;
    }

    function resetAuto() {
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = setInterval(() => {
        if (!isHovered && !document.hidden) goToSlide(slideIdx + 1);
      }, 3200);
    }

    prevBtn?.addEventListener('click', () => {
      goToSlide(slideIdx - 1);
      resetAuto();
    });
    nextBtn?.addEventListener('click', () => {
      goToSlide(slideIdx + 1);
      resetAuto();
    });
    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        goToSlide(Number(dot.dataset.slide));
        resetAuto();
      });
    });

    clubCarousel.addEventListener('mouseenter', () => { isHovered = true; });
    clubCarousel.addEventListener('mouseleave', () => { isHovered = false; });

    resetAuto();
  }
});
