/* ==========================================================================
   Dennis Snellenberg Portfolio — Standalone Interactive Prototype Script
   Zero external CDN dependencies; pure vanilla ES6+ with reduced-motion support.
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = () =>
    'ontouchstart' in window || navigator.maxTouchPoints > 0;

  const mainEl = document.querySelector('main');

  const HOME_TRANSITION_KEY = 'od_return_home_transition';

  function consumeHomeTransitionFlag() {
    try {
      const raw = window.sessionStorage.getItem(HOME_TRANSITION_KEY);
      if (!raw) return false;
      window.sessionStorage.removeItem(HOME_TRANSITION_KEY);
      const ts = parseInt(raw, 10);
      return Number.isFinite(ts) && Date.now() - ts < 5000;
    } catch (_) {
      return false;
    }
  }

  function setHomeTransitionFlag() {
    try {
      window.sessionStorage.setItem(HOME_TRANSITION_KEY, String(Date.now()));
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  /* --------------------------------------------------------------------------
     1. Multilingual Greeting Preloader Curtain & Return-Home Arrival
     -------------------------------------------------------------------------- */
  function initPreloader() {
    const loader = document.querySelector('.loading-container');
    if (!loader) return;

    if (prefersReducedMotion) {
      consumeHomeTransitionFlag();
      loader.classList.add('is-done');
      mainEl.classList.remove('is-preloading');
      return;
    }

    const allWords = Array.from(loader.querySelectorAll('.loading-words h2'));
    const homeWord = loader.querySelector('.loading-words h2.home-transition-word');
    const isHomePage = mainEl && mainEl.id === 'home';
    const returningHome = isHomePage && consumeHomeTransitionFlag();

    if (returningHome && homeWord) {
      document.body.classList.add('modal-locked');
      allWords.forEach((w) => w.classList.remove('is-visible'));
      homeWord.classList.add('is-visible');
      loader.classList.add('is-showing-words');

      setTimeout(() => {
        loader.classList.add('is-leaving');
        mainEl.classList.remove('is-preloading');
        document.body.classList.remove('modal-locked');
        setTimeout(() => {
          loader.classList.remove('is-leaving', 'is-showing-words');
          loader.classList.add('is-done');
        }, 900);
      }, 280);
      return;
    }

    const words = allWords.filter((w) => !w.classList.contains('home-transition-word'));
    if (!words.length) {
      loader.classList.add('is-done');
      mainEl.classList.remove('is-preloading');
      return;
    }

    document.body.classList.add('modal-locked');
    allWords.forEach((w) => w.classList.remove('is-visible'));
    words[0].classList.add('is-visible');

    // Fade word container in
    requestAnimationFrame(() => {
      setTimeout(() => {
        loader.classList.add('is-showing-words');
      }, 120);
    });

    // Single-word subpage curtain (e.g., Work, About, Contact) sweeps quickly after a short beat
    if (words.length === 1) {
      setTimeout(() => {
        loader.classList.add('is-leaving');
        mainEl.classList.remove('is-preloading');
        document.body.classList.remove('modal-locked');
        setTimeout(() => {
          loader.classList.remove('is-leaving', 'is-showing-words');
          loader.classList.add('is-done');
        }, 900);
      }, 420);
      return;
    }

    // Step through greetings (Hello -> Bonjour -> स्वागत हे -> Ciao -> Olá -> おい -> Hallå -> Guten tag -> Hallo)
    let index = 0;
    const initialHold = 520;
    const stepMs = 155;

    setTimeout(() => {
      const interval = setInterval(() => {
        words[index].classList.remove('is-visible');
        index += 1;
        if (index < words.length) {
          words[index].classList.add('is-visible');
        }
        if (index >= words.length - 1) {
          clearInterval(interval);
          // Sweep curtain upward and reveal hero
          setTimeout(() => {
            loader.classList.add('is-leaving');
            mainEl.classList.remove('is-preloading');
            document.body.classList.remove('modal-locked');
            setTimeout(() => {
              loader.classList.remove('is-leaving', 'is-showing-words');
              loader.classList.add('is-done');
            }, 950);
          }, 260);
        }
      }, stepMs);
    }, initialHold);
  }

  /* --------------------------------------------------------------------------
     1b. Return Home Curved Curtain Transition ("© Code by Dennis" & Home links)
     -------------------------------------------------------------------------- */
  function initHomeTransition() {
    const loader = document.querySelector('.loading-container');
    const triggers = document.querySelectorAll('[data-home-transition]');
    if (!triggers.length) return;

    let isTransitioning = false;

    function resetCurtainAfterBfcache() {
      isTransitioning = false;
      if (!loader) return;
      loader.classList.remove('is-preparing', 'is-entering', 'is-leaving', 'is-showing-words');
      loader.classList.add('is-done');
      if (mainEl) mainEl.classList.remove('is-preloading', 'is-restaging');
      document.body.classList.remove('modal-locked');
    }

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        resetCurtainAfterBfcache();
      }
    });

    function runReturnHomeTransition(targetHref) {
      if (isTransitioning) return;

      const isHomePage = mainEl && mainEl.id === 'home';
      const isCrossPage = Boolean(targetHref && !targetHref.startsWith('#') && !isHomePage);

      if (typeof window.__closeFixedNav === 'function') {
        window.__closeFixedNav();
      }
      if (typeof window.__closePrototypePreview === 'function') {
        window.__closePrototypePreview();
      }
      if (typeof window.__hideCursorPreview === 'function') {
        window.__hideCursorPreview();
      }

      if (prefersReducedMotion || !loader) {
        if (isCrossPage) {
          window.location.href = targetHref;
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return;
      }

      isTransitioning = true;

      const allWords = Array.from(loader.querySelectorAll('.loading-words h2'));
      const homeWord = loader.querySelector('.loading-words h2.home-transition-word');

      allWords.forEach((w) => w.classList.remove('is-visible'));
      if (homeWord) {
        homeWord.classList.add('is-visible');
      }

      document.body.classList.add('modal-locked');
      loader.classList.remove('is-done', 'is-leaving', 'is-entering', 'is-showing-words');
      loader.classList.add('is-preparing');

      // Force synchronous layout so the curtain starts offscreen below the viewport
      void loader.offsetHeight;

      requestAnimationFrame(() => {
        loader.classList.remove('is-preparing');
        loader.classList.add('is-entering');

        setTimeout(() => {
          loader.classList.add('is-showing-words');
        }, 160);

        // Wait until the curved curtain fully covers the viewport
        setTimeout(() => {
          if (isCrossPage) {
            setHomeTransitionFlag();
            window.location.href = targetHref;
            return;
          }

          // Already on Home: restage hero beneath the opaque curtain and scroll to top
          window.scrollTo(0, 0);
          if (mainEl) {
            mainEl.classList.remove('scrolled');
            mainEl.classList.add('is-restaging', 'is-preloading');
            void mainEl.offsetHeight;
            mainEl.classList.remove('is-restaging');
          }
          window.dispatchEvent(new Event('scroll'));

          // Hold "Home" briefly, then sweep the curtain upward off the top
          setTimeout(() => {
            loader.classList.remove('is-entering');
            loader.classList.add('is-leaving');
            if (mainEl) mainEl.classList.remove('is-preloading');
            document.body.classList.remove('modal-locked');

            setTimeout(() => {
              loader.classList.remove('is-leaving', 'is-showing-words');
              loader.classList.add('is-done');
              isTransitioning = false;
            }, 900);
          }, 260);
        }, 680);
      });
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        // Preserve native open-in-new-tab / modified clicks
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        runReturnHomeTransition(trigger.getAttribute('href') || '#home');
      });
    });
  }

  /* --------------------------------------------------------------------------
     2. Elastic Curved Navigation Drawer & Floating Hamburger
     -------------------------------------------------------------------------- */
  function initNavigation() {
    const hamburgerWrap = document.querySelector('.btn-hamburger');
    const hamburgerBtn = document.querySelector('.btn-hamburger .btn-click');
    const mobileMenuBtn = document.querySelector('.btn-menu .btn-click');
    const navBack = document.querySelector('.fixed-nav-back');
    const fixedNav = document.querySelector('.fixed-nav');

    let lastTrigger = null;

    function setNavOpen(open) {
      if (open) {
        lastTrigger = document.activeElement;
        mainEl.classList.add('nav-active');
        if (hamburgerWrap) hamburgerWrap.classList.add('active');
        if (hamburgerBtn) hamburgerBtn.setAttribute('aria-expanded', 'true');
        if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
        if (fixedNav) fixedNav.setAttribute('aria-hidden', 'false');
        document.body.classList.add('nav-locked');
      } else {
        mainEl.classList.remove('nav-active');
        if (hamburgerWrap) hamburgerWrap.classList.remove('active');
        if (hamburgerBtn) hamburgerBtn.setAttribute('aria-expanded', 'false');
        if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
        if (fixedNav) fixedNav.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('nav-locked');
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
          lastTrigger.focus({ preventScroll: true });
          lastTrigger = null;
        }
      }
    }

    function toggleNav() {
      setNavOpen(!mainEl.classList.contains('nav-active'));
    }

    if (hamburgerBtn) hamburgerBtn.addEventListener('click', toggleNav);
    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleNav);
    if (navBack) navBack.addEventListener('click', () => setNavOpen(false));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainEl.classList.contains('nav-active')) {
        setNavOpen(false);
      }
    });

    // Expose close helper for links inside the drawer
    window.__closeFixedNav = () => setNavOpen(false);
  }

  /* --------------------------------------------------------------------------
     3. Magnetic Buttons & Rising Fill Wave
     -------------------------------------------------------------------------- */
  function initMagneticButtons() {
    const magnets = document.querySelectorAll('.magnetic');
    if (!magnets.length) return;

    magnets.forEach((btn) => {
      const textEl = btn.querySelector('.btn-text');
      const fillEl = btn.querySelector('.btn-fill');
      const textInnerChange = btn.querySelector('.btn-text-inner.change');
      const strength = parseFloat(btn.getAttribute('data-strength') || '25');
      const strengthText = parseFloat(btn.getAttribute('data-strength-text') || '12');

      let animFrame = null;
      let targetX = 0;
      let targetY = 0;
      let targetTextX = 0;
      let targetTextY = 0;
      let currX = 0;
      let currY = 0;
      let currTextX = 0;
      let currTextY = 0;
      let velX = 0;
      let velY = 0;
      let velTextX = 0;
      let velTextY = 0;
      let isHovering = false;

      function tick() {
        if (isHovering) {
          // Smooth follow while hovering
          currX += (targetX - currX) * 0.16;
          currY += (targetY - currY) * 0.16;
          currTextX += (targetTextX - currTextX) * 0.16;
          currTextY += (targetTextY - currTextY) * 0.16;
        } else {
          // Elastic spring snap-back on mouseleave
          const k = 0.085;
          const damp = 0.78;
          velX = (velX + (0 - currX) * k) * damp;
          velY = (velY + (0 - currY) * k) * damp;
          velTextX = (velTextX + (0 - currTextX) * k) * damp;
          velTextY = (velTextY + (0 - currTextY) * k) * damp;
          currX += velX;
          currY += velY;
          currTextX += velTextX;
          currTextY += velTextY;
        }

        btn.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0) rotate(0.001deg)`;
        if (textEl) {
          textEl.style.transform = `translate3d(${currTextX.toFixed(2)}px, ${currTextY.toFixed(2)}px, 0) rotate(0.001deg)`;
        }

        const settled =
          !isHovering &&
          Math.abs(currX) < 0.08 &&
          Math.abs(currY) < 0.08 &&
          Math.abs(velX) < 0.08 &&
          Math.abs(velY) < 0.08;

        if (settled) {
          btn.style.transform = 'translate3d(0, 0, 0) rotate(0.001deg)';
          if (textEl) textEl.style.transform = 'translate3d(0, 0, 0) rotate(0.001deg)';
          animFrame = null;
        } else {
          animFrame = requestAnimationFrame(tick);
        }
      }

      function startLoop() {
        if (!animFrame && !prefersReducedMotion) {
          animFrame = requestAnimationFrame(tick);
        }
      }

      btn.addEventListener('mousemove', (e) => {
        if (window.innerWidth <= 540 || prefersReducedMotion || isTouchDevice()) return;
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        targetX = relX * strength;
        targetY = relY * strength;
        targetTextX = relX * strengthText;
        targetTextY = relY * strengthText;
        isHovering = true;
        startLoop();
      });

      btn.addEventListener('mouseenter', () => {
        if (fillEl) {
          fillEl.style.transition = 'none';
          fillEl.style.transform = 'translate3d(0, 76%, 0)';
          // Force reflow
          void fillEl.offsetHeight;
          fillEl.style.transition = prefersReducedMotion
            ? 'none'
            : 'transform 0.55s cubic-bezier(0.65, 0, 0.35, 1), background-color 0.25s ease';
          fillEl.style.transform = 'translate3d(0, 0%, 0)';
        }
        if (textInnerChange) {
          textInnerChange.style.color = '#FFFFFF';
        }
      });

      btn.addEventListener('mouseleave', () => {
        isHovering = false;
        targetX = 0;
        targetY = 0;
        targetTextX = 0;
        targetTextY = 0;
        startLoop();

        if (fillEl) {
          fillEl.style.transition = prefersReducedMotion
            ? 'none'
            : 'transform 0.55s cubic-bezier(0.65, 0, 0.35, 1), background-color 0.25s ease';
          fillEl.style.transform = 'translate3d(0, -76%, 0)';
        }
        if (textInnerChange) {
          textInnerChange.style.color = '';
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. Continuous Horizontal Hero Marquee (Scroll-Direction Reactive)
     -------------------------------------------------------------------------- */
  function initHeroMarquee() {
    const track = document.querySelector('.home-header .name-h1');
    const firstWrap = track ? track.querySelector('.name-wrap') : null;
    if (!track || !firstWrap) return;

    // Clone once so two identical spans form a seamless 0 -> -50% loop
    const clone = firstWrap.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    const cloneH1 = clone.querySelector('h1');
    if (cloneH1) {
      // Avoid duplicate H1 in DOM for accessibility
      const spanHeading = document.createElement('span');
      spanHeading.className = 'marquee-item no-select';
      spanHeading.innerHTML = cloneH1.innerHTML;
      cloneH1.replaceWith(spanHeading);
    }
    track.appendChild(clone);

    if (prefersReducedMotion) return;

    let offsetPx = 0;
    let direction = -1; // -1 moves left (scrolling down), +1 moves right (scrolling up)
    let currentSpeed = -1;
    let lastScrollY = window.scrollY;
    let scrollBoost = 0;

    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        const delta = y - lastScrollY;
        lastScrollY = y;
        if (delta > 0.5) {
          direction = -1;
          scrollBoost = Math.min(scrollBoost + Math.abs(delta) * 0.14, 7);
        } else if (delta < -0.5) {
          direction = 1;
          scrollBoost = Math.min(scrollBoost + Math.abs(delta) * 0.14, 7);
        }
      },
      { passive: true }
    );

    let lastTime = performance.now();

    function animate(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const wrapWidth = firstWrap.offsetWidth || 1600;
      const basePxPerSec = wrapWidth / 18; // Matches original 18s cycle

      currentSpeed += (direction - currentSpeed) * 0.08;
      scrollBoost *= 0.92;

      offsetPx += currentSpeed * (basePxPerSec + scrollBoost * 65) * dt;

      // Wrap seamlessly in [-wrapWidth, 0]
      if (offsetPx <= -wrapWidth) {
        offsetPx += wrapWidth;
      } else if (offsetPx > 0) {
        offsetPx -= wrapWidth;
      }

      track.style.transform = `translate3d(${offsetPx.toFixed(2)}px, 0, 0)`;
      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  /* --------------------------------------------------------------------------
     5. Floating Cursor Image Preview & Cobalt "View" Pill
     -------------------------------------------------------------------------- */
  function initWorkCursorPreview() {
    const cursorImage = document.querySelector('.mouse-pos-list-image');
    const cursorBtn = document.querySelector('.mouse-pos-list-btn');
    const cursorSpan = document.querySelector('.mouse-pos-list-span');
    const floatWrap = document.querySelector('.float-image-wrap');
    const listWrap = document.querySelector('.mouse-pos-list-image-wrap');
    const listLinks = document.querySelectorAll('.mouse-pos-list-image-wrap li');
    const tileLinks = document.querySelectorAll('.work-tiles-archive a.row');

    if (!cursorImage || !cursorBtn || !cursorSpan || (!listLinks.length && !tileLinks.length)) return;
    if (isTouchDevice()) return;

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let posXImage = mouseX;
    let posYImage = mouseY;
    let posXBtn = mouseX;
    let posYBtn = mouseY;
    let posXSpan = mouseX;
    let posYSpan = mouseY;
    let isActive = false;

    function hideCursorPreview() {
      isActive = false;
      cursorImage.classList.remove('active');
      cursorBtn.classList.remove('active', 'active-big', 'pressed');
      cursorSpan.classList.remove('active', 'active-big', 'pressed');
    }

    window.__hideCursorPreview = hideCursorPreview;

    document.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
      },
      { passive: true }
    );

    function renderCursor() {
      if (window.innerWidth > 1024) {
        posXImage += (mouseX - posXImage) / (prefersReducedMotion ? 1 : 11);
        posYImage += (mouseY - posYImage) / (prefersReducedMotion ? 1 : 11);
        posXBtn += (mouseX - posXBtn) / (prefersReducedMotion ? 1 : 6.5);
        posYBtn += (mouseY - posYBtn) / (prefersReducedMotion ? 1 : 6.5);
        posXSpan += (mouseX - posXSpan) / (prefersReducedMotion ? 1 : 5.5);
        posYSpan += (mouseY - posYSpan) / (prefersReducedMotion ? 1 : 5.5);

        cursorImage.style.left = `${posXImage.toFixed(1)}px`;
        cursorImage.style.top = `${posYImage.toFixed(1)}px`;
        cursorBtn.style.left = `${posXBtn.toFixed(1)}px`;
        cursorBtn.style.top = `${posYBtn.toFixed(1)}px`;
        cursorSpan.style.left = `${posXSpan.toFixed(1)}px`;
        cursorSpan.style.top = `${posYSpan.toFixed(1)}px`;
      }
      requestAnimationFrame(renderCursor);
    }
    requestAnimationFrame(renderCursor);

    listLinks.forEach((li) => {
      const link = li.querySelector('a');
      if (!link) return;

      link.addEventListener('mouseenter', () => {
        if (li.hidden || !li.classList.contains('visible')) return;
        const visibleRows = listWrap
          ? Array.from(listWrap.querySelectorAll('li.visible:not([hidden])'))
          : Array.from(listLinks);
        const visibleIndex = visibleRows.indexOf(li);
        const totalVisible = Math.max(visibleRows.length, 1);

        isActive = true;
        cursorImage.classList.add('active');
        cursorBtn.classList.remove('active-big');
        cursorSpan.classList.remove('active-big');
        cursorBtn.classList.add('active');
        cursorSpan.classList.add('active');

        if (floatWrap && visibleIndex >= 0) {
          const pct = (visibleIndex * 100) / -totalVisible;
          floatWrap.style.transform = `translate3d(0, ${pct}%, 0)`;
        }
      });

      link.addEventListener('mouseleave', () => {
        hideCursorPreview();
      });
    });

    // Show cobalt "View" pill over visual grid cards on desktop
    tileLinks.forEach((link) => {
      link.addEventListener('mouseenter', () => {
        if (window.innerWidth <= 1024) return;
        isActive = true;
        cursorImage.classList.remove('active');
        cursorBtn.classList.remove('active');
        cursorSpan.classList.remove('active');
        cursorBtn.classList.add('active-big');
        cursorSpan.classList.add('active-big');
      });

      link.addEventListener('mouseleave', () => {
        hideCursorPreview();
      });
    });

    mainEl.addEventListener('mousedown', () => {
      if (isActive) {
        cursorBtn.classList.add('pressed');
        cursorSpan.classList.add('pressed');
      }
    });

    window.addEventListener('mouseup', () => {
      cursorBtn.classList.remove('pressed');
      cursorSpan.classList.remove('pressed');
    });
  }

  /* --------------------------------------------------------------------------
     5b. Work Archive Category Filters & List/Grid View Switcher
     -------------------------------------------------------------------------- */
  function initWorkArchiveControls() {
    const filtersSection = document.querySelector('.work-filters');
    if (!filtersSection) return;

    const filterBtns = Array.from(filtersSection.querySelectorAll('[data-filter]'));
    const viewBtns = Array.from(filtersSection.querySelectorAll('[data-view]'));
    const rowsSection = document.querySelector('.grid-rows-part');
    const columnsSection = document.querySelector('.grid-columns-part');
    const listItems = Array.from(document.querySelectorAll('.small-work-grid .work-items li'));
    const tileItems = Array.from(document.querySelectorAll('.work-tiles-archive ul li'));
    const floatImages = Array.from(document.querySelectorAll('.float-image-wrap .mouse-pos-list-image-inner'));
    const floatWrap = document.querySelector('.float-image-wrap');
    const statusEl = document.getElementById('workFilterStatus');

    let currentFilter = 'all';
    let currentView = 'rows';
    let filterTimer = null;
    let viewTimer = null;

    function resetButtonFill(btn) {
      const fillEl = btn.querySelector('.btn-fill');
      const textInner = btn.querySelector('.btn-text-inner.change');
      if (fillEl) {
        fillEl.style.transform = 'translate3d(0, -76%, 0)';
      }
      if (textInner) {
        textInner.style.color = '';
      }
    }

    function applyFilterToElements(category) {
      let visibleCount = 0;

      const updateCollection = (items, countVisible) => {
        items.forEach((item) => {
          const cats = (item.getAttribute('data-categories') || '').split(/\s+/);
          const match = category === 'all' || cats.includes(category);
          item.classList.toggle('visible', match);
          item.hidden = !match;
          if (countVisible && match) visibleCount += 1;
        });
      };

      updateCollection(listItems, true);
      updateCollection(tileItems, false);
      updateCollection(floatImages, false);

      if (floatWrap) {
        floatWrap.style.transform = 'translate3d(0, 0%, 0)';
      }

      if (statusEl) {
        const label =
          category === 'all'
            ? `Showing all ${visibleCount} projects`
            : `Showing ${visibleCount} ${category} projects`;
        statusEl.textContent = label;
      }
    }

    function setActiveFilter(category) {
      if (category === currentFilter) return;
      currentFilter = category;

      if (typeof window.__hideCursorPreview === 'function') {
        window.__hideCursorPreview();
      }

      filterBtns.forEach((btn) => {
        const isTarget = btn.getAttribute('data-filter') === category;
        const wrap = btn.closest('.btn');
        if (wrap) wrap.classList.toggle('active', isTarget);
        btn.setAttribute('aria-pressed', isTarget ? 'true' : 'false');
        if (!isTarget) resetButtonFill(btn);
      });

      const activeSection =
        window.innerWidth <= 1024
          ? columnsSection
          : currentView === 'rows'
          ? rowsSection
          : columnsSection;

      if (filterTimer) clearTimeout(filterTimer);

      if (prefersReducedMotion || !activeSection) {
        applyFilterToElements(category);
        return;
      }

      activeSection.classList.add('grid-fade-out');
      filterTimer = setTimeout(() => {
        applyFilterToElements(category);
        // Trigger reflow before fading back in
        void activeSection.offsetHeight;
        activeSection.classList.remove('grid-fade-out');
      }, 220);
    }

    function setActiveView(view) {
      if (view === currentView || !rowsSection || !columnsSection) return;
      currentView = view;

      if (typeof window.__hideCursorPreview === 'function') {
        window.__hideCursorPreview();
      }

      viewBtns.forEach((btn) => {
        const isTarget = btn.getAttribute('data-view') === view;
        const wrap = btn.closest('.btn');
        if (wrap) wrap.classList.toggle('active', isTarget);
        btn.setAttribute('aria-pressed', isTarget ? 'true' : 'false');
        if (!isTarget) resetButtonFill(btn);
      });

      const outgoing = view === 'rows' ? columnsSection : rowsSection;
      const incoming = view === 'rows' ? rowsSection : columnsSection;

      if (viewTimer) clearTimeout(viewTimer);

      if (prefersReducedMotion) {
        outgoing.classList.remove('visible', 'grid-fade-out');
        incoming.classList.add('visible');
        return;
      }

      outgoing.classList.add('grid-fade-out');
      viewTimer = setTimeout(() => {
        outgoing.classList.remove('visible', 'grid-fade-out');
        incoming.classList.add('visible', 'grid-fade-out');
        void incoming.offsetHeight;
        incoming.classList.remove('grid-fade-out');
      }, 220);
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveFilter(btn.getAttribute('data-filter'));
      });
    });

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveView(btn.getAttribute('data-view'));
      });
    });
  }

  /* --------------------------------------------------------------------------
     6. Intro Word-Mask Reveal & Scroll-Linked Motion
     -------------------------------------------------------------------------- */
  function initWordRevealAndScroll() {
    // Wrap each word inside .span-lines.animate
    const spanTargets = document.querySelectorAll('.span-lines.animate');
    spanTargets.forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words
        .map(
          (w, i) =>
            `<span class="span-line"><span class="span-line-inner" style="transition-delay:${Math.min(
              i * 22,
              420
            )}ms">${w}</span></span>`
        )
        .join(' ');
    });

    // Observe reveal blocks
    const revealEls = document.querySelectorAll('.span-lines.animate, .fade-in.animate');
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-inview');
            }
          });
        },
        { threshold: 0.15 }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-inview'));
    }

    // Scroll-linked parallax & curved footer transition
    const heroHeader = document.querySelector('.home-header');
    const heroImgWrap = document.querySelector('.home-header .personal-image-parallax');
    const heroArrow = document.querySelector('.home-header .arrow');
    const globe = document.querySelector('.home-header .digital-ball .globe');
    const lineGlobe = document.querySelector('.line-globe .digital-ball .globe');
    const aboutArrow = document.querySelector('.about-image .arrow');
    const aboutPortrait = document.querySelector('.about-parallax-media');
    const awwwardsPhoto = document.querySelector('.awwwards-parallax-media');
    const introBtnWrap = document.querySelector('.home-intro .btn-parallax-wrap');
    const footerWrap = document.querySelector('.footer-footer-wrap');
    const footerRounded = document.querySelector('.footer-rounded-div .rounded-div-wrap');
    const footerInner = document.querySelector('.footer-footer-wrap .footer');
    const footerArrow = document.querySelector('.footer .arrow');
    const footerCtaBtn = document.querySelector('.footer .btn-fixed .btn');

    let ticking = false;

    function updateOnScroll() {
      ticking = false;
      const scrollY = window.scrollY;
      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 1200;

      // Toggle floating hamburger past 30% viewport scroll
      if (scrollY > vh * 0.3) {
        mainEl.classList.add('scrolled');
      } else {
        mainEl.classList.remove('scrolled');
      }

      if (prefersReducedMotion) return;

      // Hero parallax & arrow / globe rotation
      if (heroHeader) {
        const heroHeight = heroHeader.offsetHeight || vh;
        const heroProgress = Math.max(0, Math.min(1.4, scrollY / heroHeight));

        if (heroImgWrap) {
          heroImgWrap.style.transform = `translate3d(0, ${(heroProgress * 120).toFixed(1)}px, 0)`;
        }
        if (heroArrow && vw > 720) {
          heroArrow.style.transform = `rotate(${(heroProgress * 90).toFixed(1)}deg)`;
        }
        if (globe && vw > 720) {
          globe.style.transform = `translate(-50%, -50%) rotate(${(heroProgress * 90).toFixed(1)}deg)`;
        }
      }

      // About page scroll-linked globe, arrow & editorial photography parallax
      if (lineGlobe) {
        const rot = Math.min(180, scrollY * 0.14);
        lineGlobe.style.transform = `translate(-50%, -50%) rotate(${rot.toFixed(1)}deg)`;
      }

      if (aboutArrow && vw > 840) {
        const rot = -45 + Math.min(45, scrollY * 0.08);
        aboutArrow.style.transform = `rotate(${rot.toFixed(1)}deg)`;
      } else if (aboutArrow) {
        aboutArrow.style.transform = '';
      }

      if (aboutPortrait) {
        const box = aboutPortrait.parentElement.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (vh * 0.5 - (box.top + box.height * 0.5)) / vh));
        aboutPortrait.style.transform = `translate3d(0, ${(progress * 34).toFixed(1)}px, 0)`;
      }

      if (awwwardsPhoto) {
        const box = awwwardsPhoto.parentElement.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (vh * 0.5 - (box.top + box.height * 0.5)) / vh));
        awwwardsPhoto.style.transform = `translate3d(0, ${(progress * 28).toFixed(1)}px, 0)`;
      }

      // Intro "About me" circle vertical float
      if (introBtnWrap && vw > 720) {
        const rect = introBtnWrap.parentElement.getBoundingClientRect();
        const centerProgress = (vh * 0.5 - rect.top) / vh;
        const clamped = Math.max(-0.6, Math.min(0.8, centerProgress));
        introBtnWrap.style.transform = `translate3d(0, ${(-clamped * 42).toFixed(1)}px, 0)`;
      } else if (introBtnWrap) {
        introBtnWrap.style.transform = '';
      }

      // Convex white-to-dark footer transition
      if (footerWrap && footerRounded) {
        const rect = footerWrap.getBoundingClientRect();
        const footerH = Math.max(footerWrap.offsetHeight, 1);
        // Progress: 0 when footer top hits viewport bottom, 1 when footer bottom reaches viewport bottom
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / footerH));
        const maxCurveVh = vw <= 720 ? 7.5 : 10;
        const curveHeight = maxCurveVh * (1 - progress);
        footerRounded.style.height = `${curveHeight.toFixed(2)}vh`;

        if (footerInner && vw > 720) {
          const liftY = (1 - progress) * -65;
          footerInner.style.transform = `translate3d(0, ${liftY.toFixed(1)}px, 0)`;
        } else if (footerInner) {
          footerInner.style.transform = '';
        }

        if (footerArrow && vw > 720) {
          const rot = 15 * (1 - progress);
          footerArrow.style.transform = `rotate(${rot.toFixed(1)}deg)`;
        }

        if (footerCtaBtn && vw > 720) {
          const shiftX = (1 - progress) * -45;
          footerCtaBtn.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
        } else if (footerCtaBtn) {
          footerCtaBtn.style.transform = '';
        }
      }
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateOnScroll);
      }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    updateOnScroll();
  }

  /* --------------------------------------------------------------------------
     7. Live Europe/Amsterdam Local Time Clock
     -------------------------------------------------------------------------- */
  function initAmsterdamClock() {
    const timeSpan = document.getElementById('timeSpan');
    if (!timeSpan) return;

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Amsterdam',
      timeZoneName: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    function update() {
      timeSpan.textContent = formatter.format(new Date());
    }

    update();
    setInterval(update, 1000);
  }

  /* --------------------------------------------------------------------------
     8. Prototype Subpage Preview Panel (Work / About / Contact / Projects)
     -------------------------------------------------------------------------- */
  function initPrototypePreview() {
    const backdrop = document.getElementById('protoBackdrop');
    const panel = document.getElementById('protoPanel');
    const closeBtn = document.getElementById('protoClose');
    const closeSecondaryBtn = document.getElementById('protoBackHome');
    const thumbWrap = document.getElementById('protoThumbWrap');
    const thumbImg = document.getElementById('protoThumbImg');
    const eyebrowEl = document.getElementById('protoEyebrow');
    const titleEl = document.getElementById('protoTitle');
    const metaEl = document.getElementById('protoMeta');
    const descEl = document.getElementById('protoDesc');
    const liveLinkEl = document.getElementById('protoLiveLink');

    if (!backdrop || !panel) return;

    const CATALOG = {
      twice: {
        eyebrow: 'Selected Case Study',
        title: 'TWICE',
        location: 'Spain',
        role: 'Interaction & Development',
        year: '2024',
        image: 'assets/img/thumbnail-twice.jpg',
        swatch: '#F1F1F1',
        description:
          'Interactive web experience crafted with fluid motion, tactile transitions, and bespoke front-end development.',
        liveUrl: 'https://dennissnellenberg.com/work/twice',
      },
      'the-damai': {
        eyebrow: 'Selected Case Study',
        title: 'The Damai',
        location: 'Bali, Indonesia',
        role: 'Design & Development',
        year: '2024',
        image: 'assets/img/thumbnail-thedamai.jpg',
        swatch: '#E0D9D1',
        description:
          'Editorial hospitality website pairing serene atmospheric photography with calm, responsive typography and custom interactions.',
        liveUrl: 'https://dennissnellenberg.com/work/the-damai',
      },
      fabric: {
        eyebrow: 'Selected Case Study',
        title: 'FABRIC™',
        location: 'United Kingdom',
        role: 'Design & Development',
        year: '2023',
        image: 'assets/img/thumbnail-fabric.jpg',
        swatch: '#48494A',
        description:
          'Bold digital identity and interactive web platform built from scratch with custom visual systems and motion choreography.',
        liveUrl: 'https://dennissnellenberg.com/work/fabric',
      },
      aanstekelijk: {
        eyebrow: 'Selected Case Study',
        title: 'Aanstekelijk',
        location: 'The Netherlands',
        role: 'Design & Development',
        year: '2023',
        image: 'assets/img/thumbnail-aanstekelijk.jpg',
        swatch: '#101010',
        description:
          'High-contrast agency showcase blending playful micro-interactions, clean Swiss grid structure, and crisp front-end craft.',
        liveUrl: 'https://dennissnellenberg.com/work/aanstekelijk',
      },
      'base-create': {
        eyebrow: 'Selected Case Study',
        title: 'Base Create',
        location: 'Hong Kong',
        role: 'Design & Development',
        year: '2023',
        image: 'assets/img/thumbnail-base-create.jpg',
        swatch: '#363637',
        description:
          'Architectural brand studio showcase featuring refined editorial grids, crisp motion choreography, and responsive front-end engineering.',
        liveUrl: 'https://dennissnellenberg.com/work/base-create',
      },
      avvr: {
        eyebrow: 'Selected Case Study',
        title: 'AVVR',
        location: 'The Netherlands',
        role: 'Design & Development',
        year: '2023',
        image: 'assets/img/thumbnail-avvr.jpg',
        swatch: '#D8D3CD',
        description:
          'Tactile digital flagship pairing understated tonal warmth with fluid page transitions and custom interaction design.',
        liveUrl: 'https://dennissnellenberg.com/work/avvr',
      },
      graphichunters: {
        eyebrow: 'Selected Case Study',
        title: 'GraphicHunters',
        location: 'The Netherlands',
        role: 'Design & Development',
        year: '2022',
        image: 'assets/img/thumbnail-graphichunters.jpg',
        swatch: '#7E7E7E',
        description:
          'Design-forward portfolio and agency presence built around bold monochrome contrast, modular layouts, and clean motion.',
        liveUrl: 'https://dennissnellenberg.com/work/graphichunters',
      },
      'future-goals': {
        eyebrow: 'Selected Case Study',
        title: 'Future Goals',
        location: 'Curaçao',
        role: 'Interaction & Development',
        year: '2022',
        image: 'assets/img/thumbnail-futuregoals.jpg',
        swatch: '#DCD0C2',
        description:
          'Story-driven digital campaign website engineered with expressive scroll choreography and lightweight interactive components.',
        liveUrl: 'https://dennissnellenberg.com/work/future-goals',
      },
      atypikal: {
        eyebrow: 'Selected Case Study',
        title: 'Atypikal',
        location: 'United States',
        role: 'Interaction & Development',
        year: '2021',
        image: 'assets/img/thumbnail-atypikal.jpg',
        swatch: '#B1A994',
        description:
          'Creative studio website emphasizing fluid editorial pacing, custom cursor feedback, and seamless responsive interactions.',
        liveUrl: 'https://dennissnellenberg.com/work/atypikal',
      },
      'one-nil': {
        eyebrow: 'Selected Case Study',
        title: 'One:Nil',
        location: 'The Netherlands',
        role: 'Interaction & Development',
        year: '2021',
        image: 'assets/img/thumbnail-onenil.jpg',
        swatch: '#E9EAEB',
        description:
          'High-energy sports agency digital experience featuring kinetic typography, crisp transitions, and custom front-end architecture.',
        liveUrl: 'https://dennissnellenberg.com/work/one-nil',
      },
      'andy-hardy': {
        eyebrow: 'Selected Case Study',
        title: 'Andy Hardy',
        location: 'Australia',
        role: 'Design & Development',
        year: '2020',
        image: 'assets/img/thumbnail-andyhardy.jpg',
        swatch: '#626D6E',
        description:
          'Cinematic filmmaker portfolio balancing immersive full-bleed visuals with restrained Swiss typography and smooth navigation.',
        liveUrl: 'https://dennissnellenberg.com/work/andy-hardy',
      },
      archive: {
        eyebrow: 'Subpage Preview',
        title: 'Archive (66 Projects)',
        role: 'Complete Client Index',
        year: '2016 — 2024',
        image: '',
        swatch: '',
        description:
          'Extended chronological index of 66 additional websites, experiments, and client collaborations delivered across Europe, North America, Asia, and Australia.',
        liveUrl: 'https://dennissnellenberg.com/archive',
      },
      work: {
        eyebrow: 'Subpage Preview',
        title: 'Work (11 Projects)',
        role: 'Portfolio Archive',
        year: '2020 — 2024',
        image: '',
        swatch: '',
        description:
          'Full filterable showcase of 11 client projects spanning Design, Development, and Interaction.',
        liveUrl: 'https://dennissnellenberg.com/work',
      },
      about: {
        eyebrow: 'Subpage Preview',
        title: 'About Dennis',
        role: 'Freelance Designer & Developer',
        year: 'The Netherlands',
        image: 'assets/img/DSC07033-Cut-Color-1080.jpg',
        swatch: '#999D9E',
        description:
          'Helping brands thrive in the digital world from The Netherlands — combining digital design, bespoke front-end engineering, and tactile interaction design.',
        liveUrl: 'https://dennissnellenberg.com/about',
      },
      contact: {
        eyebrow: 'Subpage Preview',
        title: 'Get in touch',
        role: 'Project Inquiries',
        year: 'info@dennissnellenberg.com',
        image: '',
        swatch: '',
        description:
          'Direct contact form and availability details for new freelance design and development collaborations. You can also reach Dennis directly via the email and phone buttons in the footer.',
        liveUrl: 'https://dennissnellenberg.com/contact',
      },
    };

    let lastFocus = null;

    function openPreview(key) {
      const item = CATALOG[key];
      if (!item) return;

      if (typeof window.__closeFixedNav === 'function') {
        window.__closeFixedNav();
      }

      lastFocus = document.activeElement;
      eyebrowEl.textContent = item.eyebrow;
      titleEl.textContent = item.title;
      descEl.textContent = item.description;
      liveLinkEl.href = item.liveUrl;

      if (item.location) {
        metaEl.innerHTML = `
          <div class="proto-meta-item">
            <span class="proto-meta-label">Location</span>
            <span class="proto-meta-value">${item.location}</span>
          </div>
          <div class="proto-meta-item">
            <span class="proto-meta-label">Services</span>
            <span class="proto-meta-value">${item.role}</span>
          </div>
          <div class="proto-meta-item">
            <span class="proto-meta-label">Year</span>
            <span class="proto-meta-value">${item.year}</span>
          </div>
        `;
      } else {
        metaEl.innerHTML = `
          <div class="proto-meta-item">
            <span class="proto-meta-label">Scope</span>
            <span class="proto-meta-value">${item.role}</span>
          </div>
          <div class="proto-meta-item">
            <span class="proto-meta-label">Detail</span>
            <span class="proto-meta-value">${item.year}</span>
          </div>
        `;
      }

      if (item.image) {
        thumbImg.src = item.image;
        thumbImg.alt = `${item.title} preview`;
        thumbWrap.style.backgroundColor = item.swatch || '#141517';
        thumbWrap.classList.add('has-image');
      } else {
        thumbImg.removeAttribute('src');
        thumbWrap.classList.remove('has-image');
      }

      backdrop.classList.add('is-open');
      panel.classList.add('is-open');
      panel.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-locked');
      closeBtn.focus();
    }

    function closePreview() {
      backdrop.classList.remove('is-open');
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-locked');
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus({ preventScroll: true });
        lastFocus = null;
      }
    }

    window.__closePrototypePreview = closePreview;

    document.querySelectorAll('[data-preview]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openPreview(trigger.getAttribute('data-preview'));
      });
    });

    document.querySelectorAll('[data-scroll-top]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.__closeFixedNav === 'function') {
          window.__closeFixedNav();
        }
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      });
    });

    backdrop.addEventListener('click', closePreview);
    closeBtn.addEventListener('click', closePreview);
    if (closeSecondaryBtn) closeSecondaryBtn.addEventListener('click', closePreview);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) {
        closePreview();
      }
    });
  }

  /* --------------------------------------------------------------------------
     9. Contact Page Interactive Project Inquiry Form (Demo Validation)
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const confirmation = document.getElementById('contactSuccess');
    const errorSummary = document.getElementById('formErrorSummary');
    const mailtoLink = document.getElementById('contactMailtoLink');
    const resetBtn = document.getElementById('contactResetBtn');
    const confirmHeading = document.getElementById('contactSuccessTitle');

    const fields = {
      name: document.getElementById('form-name'),
      email: document.getElementById('form-email'),
      company: document.getElementById('form-company'),
      service: document.getElementById('form-service'),
      message: document.getElementById('form-message'),
      honeypot: document.getElementById('form-tel'),
    };

    const errors = {
      name: document.getElementById('error-name'),
      email: document.getElementById('error-email'),
      message: document.getElementById('error-message'),
    };

    const summaryOutputs = {
      name: document.getElementById('summaryName'),
      email: document.getElementById('summaryEmail'),
      company: document.getElementById('summaryCompany'),
      service: document.getElementById('summaryService'),
      message: document.getElementById('summaryMessage'),
    };

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function syncNotEmpty(input) {
      if (!input) return;
      const col = input.closest('.form-col');
      if (!col) return;
      col.classList.toggle('not-empty', input.value.trim().length > 0);
    }

    function setFieldError(key, msg) {
      const input = fields[key];
      const errEl = errors[key];
      if (!input || !errEl) return;
      const col = input.closest('.form-col');

      if (msg) {
        errEl.textContent = msg;
        errEl.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        if (col) col.classList.add('has-error');
      } else {
        errEl.textContent = '';
        errEl.hidden = true;
        input.removeAttribute('aria-invalid');
        if (col) col.classList.remove('has-error');
      }
    }

    function validateField(key) {
      const input = fields[key];
      if (!input) return true;
      const val = input.value.trim();

      if (key === 'name') {
        if (!val) {
          setFieldError('name', 'Please enter your name.');
          return false;
        }
        setFieldError('name', '');
        return true;
      }

      if (key === 'email') {
        if (!val) {
          setFieldError('email', 'Please enter your email address.');
          return false;
        }
        if (!emailRegex.test(val)) {
          setFieldError('email', 'Please enter a valid email address (e.g. name@company.com).');
          return false;
        }
        setFieldError('email', '');
        return true;
      }

      if (key === 'message') {
        if (!val || val.length < 5) {
          setFieldError('message', 'Please include a short note about your project or question.');
          return false;
        }
        setFieldError('message', '');
        return true;
      }

      return true;
    }

    Object.entries(fields).forEach(([key, input]) => {
      if (!input || key === 'honeypot') return;
      syncNotEmpty(input);
      input.addEventListener('input', () => {
        syncNotEmpty(input);
        if (errors[key] && !errors[key].hidden) {
          validateField(key);
        }
        if (errorSummary && !errorSummary.hidden) {
          errorSummary.hidden = true;
        }
      });
      input.addEventListener('blur', () => {
        syncNotEmpty(input);
        if (errors[key] && input.value.trim().length > 0) {
          validateField(key);
        }
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Silently ignore bots filling hidden honeypot
      if (fields.honeypot && fields.honeypot.value.trim() !== '') {
        return;
      }

      const validName = validateField('name');
      const validEmail = validateField('email');
      const validMessage = validateField('message');

      if (!validName || !validEmail || !validMessage) {
        const missing = [];
        if (!validName) missing.push('Name');
        if (!validEmail) missing.push('Email');
        if (!validMessage) missing.push('Message');

        if (errorSummary) {
          errorSummary.textContent = `Please check the required fields before continuing: ${missing.join(', ')}.`;
          errorSummary.hidden = false;
        }

        const firstInvalid = !validName
          ? fields.name
          : !validEmail
          ? fields.email
          : fields.message;
        if (firstInvalid) {
          firstInvalid.focus();
        }
        return;
      }

      if (errorSummary) {
        errorSummary.hidden = true;
      }

      const data = {
        name: fields.name.value.trim(),
        email: fields.email.value.trim(),
        company: fields.company ? fields.company.value.trim() : '',
        service: fields.service ? fields.service.value.trim() : '',
        message: fields.message.value.trim(),
      };

      if (summaryOutputs.name) summaryOutputs.name.textContent = data.name;
      if (summaryOutputs.email) summaryOutputs.email.textContent = data.email;
      if (summaryOutputs.company) summaryOutputs.company.textContent = data.company || 'Not specified';
      if (summaryOutputs.service) summaryOutputs.service.textContent = data.service || 'Not specified';
      if (summaryOutputs.message) summaryOutputs.message.textContent = data.message;

      if (mailtoLink) {
        const subject = `Project inquiry from ${data.name}${data.company ? ` (${data.company})` : ''}`;
        const bodyLines = [
          `Name: ${data.name}`,
          `Email: ${data.email}`,
          `Organization: ${data.company || 'Not specified'}`,
          `Services: ${data.service || 'Not specified'}`,
          '',
          'Message:',
          data.message,
        ];
        mailtoLink.href = `mailto:info@dennissnellenberg.com?subject=${encodeURIComponent(
          subject
        )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      }

      form.hidden = true;
      if (confirmation) {
        confirmation.hidden = false;
        confirmation.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        if (confirmHeading) {
          confirmHeading.focus({ preventScroll: true });
        }
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        Object.entries(fields).forEach(([key, input]) => {
          if (!input || key === 'honeypot') return;
          syncNotEmpty(input);
          if (errors[key]) setFieldError(key, '');
        });
        if (errorSummary) errorSummary.hidden = true;
        if (confirmation) confirmation.hidden = true;
        form.hidden = false;
        if (fields.name) fields.name.focus();
      });
    }
  }

  /* --------------------------------------------------------------------------
     Initialize All Modules
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initHomeTransition();
    initNavigation();
    initMagneticButtons();
    initHeroMarquee();
    initWorkCursorPreview();
    initWorkArchiveControls();
    initWordRevealAndScroll();
    initAmsterdamClock();
    initPrototypePreview();
    initContactForm();
  });
})();
