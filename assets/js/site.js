(function () {
  'use strict';

  var prefersReducedMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  /* ------------------------------------------------------------------
   * 1. Header scroll state
   * ------------------------------------------------------------------ */
  function initHeaderScroll() {
    var header = document.querySelector('.Header-module-scss-module__t7BEda__header');
    if (!header) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      header.classList.toggle('Header-module-scss-module__t7BEda__isScrolled', window.scrollY > 4);
    };
    update();
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
   * 2. Theme toggle (button + "T" shortcut + radial View Transition)
   * ------------------------------------------------------------------ */
  function initThemeToggle() {
    var btn = document.querySelector('.ThemeToggle-module-scss-module__dHZAwW__toggle');
    var root = document.documentElement;

    function syncLabel() {
      if (!btn) return;
      var current = root.getAttribute('data-theme') || 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' theme (T)');
    }

    function applyTheme(next) {
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('data-theme', next);
      } catch (e) {}
      syncLabel();
    }

    function toggleTheme() {
      var current = root.getAttribute('data-theme') || 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      if (!document.startViewTransition || prefersReducedMotion()) {
        applyTheme(next);
        return;
      }
      var rect = btn ? btn.getBoundingClientRect() : null;
      var x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      var y = rect ? rect.top + rect.height / 2 : 0;
      var radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      try {
        document.startViewTransition(function () {
          applyTheme(next);
        }).ready.then(function () {
          root.animate(
            {
              clipPath: [
                'circle(0px at ' + x + 'px ' + y + 'px)',
                'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'
              ]
            },
            {
              duration: 480,
              easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        }).catch(function () {});
      } catch (e) {
        applyTheme(next);
      }
    }

    syncLabel();
    if (btn) btn.addEventListener('click', toggleTheme);

    window.addEventListener('keydown', function (e) {
      if ((e.key !== 't' && e.key !== 'T') || e.metaKey || e.ctrlKey || e.altKey) return;
      var target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      toggleTheme();
    });
  }

  /* ------------------------------------------------------------------
   * 3. Live Hanoi Clock (Header Contact popover + Footer)
   * ------------------------------------------------------------------ */
  function initClocks() {
    var nodes = [];
    document.querySelectorAll('.Header-module-scss-module__t7BEda__panelHead .oi-xs > .oi-muted, .Footer-module-scss-module__DkSkqG__ctaBottom .oi-xs > .oi-muted').forEach(function (el) {
      nodes.push(el);
    });
    if (!nodes.length) return;

    function formatHanoi() {
      try {
        return new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }).format(new Date());
      } catch (e) {
        var now = new Date();
        return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      }
    }

    function tick() {
      var t = formatHanoi();
      nodes.forEach(function (el) {
        el.textContent = t;
      });
    }

    tick();
    setInterval(tick, 15000);
  }

  /* ------------------------------------------------------------------
   * 4. Header Contact Popover
   * ------------------------------------------------------------------ */
  function initContactPopover() {
    var header = document.querySelector('.Header-module-scss-module__t7BEda__header');
    var wrap = document.querySelector('.Header-module-scss-module__t7BEda__contactWrap');
    if (!wrap) return;
    var trigger = wrap.querySelector('button[aria-haspopup]');
    var panel = wrap.querySelector('.Header-module-scss-module__t7BEda__panel');
    if (!trigger || !panel) return;

    var open = false;
    function setOpen(next) {
      open = !!next;
      trigger.setAttribute('aria-expanded', String(open));
      trigger.classList.toggle('Header-module-scss-module__t7BEda__isActive', open);
      panel.classList.toggle('Header-module-scss-module__t7BEda__panelOpen', open);
      if (open) {
        panel.removeAttribute('inert');
      } else {
        panel.setAttribute('inert', '');
      }
      if (header) {
        header.classList.toggle('Header-module-scss-module__t7BEda__contactOpen', open);
      }
    }

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!open);
    });

    document.addEventListener('pointerdown', function (e) {
      if (open && !wrap.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (open && e.key === 'Escape') {
        setOpen(false);
        trigger.focus();
      }
    });

    window.__vtCloseContactPopover = function () { setOpen(false); };
  }

  /* ------------------------------------------------------------------
   * Interactive headline
   * ------------------------------------------------------------------ */
  function initCallDialog() {
    var selector = [
      'a[href^="mailto:"][href*="subject=Arrange"]',
      'a[href^="mailto:"][href*="subject=Portfolio"]',
      'a[href^="mailto:"][href*="subject=AI%20Workflow"]'
    ].join(',');
    var links = document.querySelectorAll(selector);
    if (!links.length) return;

    var TOPICS = ['Custom portfolio', 'AI workflow', 'General'];
    var activeTopic = 'General';
    var currentFallbackHref = links[0].href;

    var dialog = document.createElement('dialog');
    dialog.className = 'call-dialog';
    dialog.setAttribute('aria-labelledby', 'inquire-heading');
    dialog.innerHTML =
      '<div class="vt-dialog-head">' +
        '<span class="oi-xs oi-faint">Inquire / Direct</span>' +
        '<div class="vt-dialog-head-right">' +
          '<span class="oi-xs"><span class="oi-muted vt-dialog-clock"></span> <span style="font-weight:500">Hanoi</span></span>' +
          '<button type="button" class="vt-dialog-close" aria-label="Close inquiry dialog">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="vt-dialog-body">' +
        '<h2 id="inquire-heading" class="oi-h2 vt-dialog-title">Start a <span class="oi-serif">conversation</span>.</h2>' +
        '<p class="oi-sm vt-dialog-sub">Share a quick note on what you are building. Messages go straight to my inbox.</p>' +
        '<form class="vt-inquire-form" novalidate>' +
          '<div class="vt-inquire-topics" role="group" aria-label="Project topic">' +
            TOPICS.map(function (t) {
              return '<button type="button" class="oi-pill" data-topic="' + t + '" aria-pressed="false">' + t + '</button>';
            }).join('') +
          '</div>' +
          '<div class="vt-inquire-row">' +
            '<label class="vt-field">' +
              '<span class="oi-xs oi-faint">Name</span>' +
              '<input type="text" name="name" autocomplete="name" placeholder="Your name" required maxlength="100" />' +
            '</label>' +
            '<label class="vt-field">' +
              '<span class="oi-xs oi-faint">Email, Telegram or Zalo</span>' +
              '<input type="text" name="contact" autocomplete="email" placeholder="you@domain.com or @handle" required maxlength="160" />' +
            '</label>' +
          '</div>' +
          '<label class="vt-field">' +
            '<span class="oi-xs oi-faint">Project note</span>' +
            '<textarea name="message" rows="3" placeholder="What are you looking to build or automate?" required maxlength="2000"></textarea>' +
          '</label>' +
          '<input type="text" name="website" class="vt-hp" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
          '<p class="oi-xs vt-inquire-status" role="status" aria-live="polite"></p>' +
          '<div class="vt-dialog-foot">' +
            '<button type="submit" class="oi-btn is-white vt-inquire-submit"><span aria-hidden="true" class="oi-dot"></span><span>Send message</span></button>' +
            '<div class="vt-dialog-alt">' +
              '<a class="oi-xs vt-dialog-alt-link" data-email-fallback href="mailto:tqv2005tc@gmail.com">Email directly &#8599;&#65038;</a>' +
              '<a class="oi-xs vt-dialog-alt-link" href="tel:+84394497187">0394497187</a>' +
            '</div>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.body.append(dialog);

    var closeBtn = dialog.querySelector('.vt-dialog-close');
    var clockEl = dialog.querySelector('.vt-dialog-clock');
    var form = dialog.querySelector('.vt-inquire-form');
    var topicBtns = dialog.querySelectorAll('[data-topic]');
    var statusEl = dialog.querySelector('.vt-inquire-status');
    var submitBtn = dialog.querySelector('.vt-inquire-submit');
    var submitLabel = submitBtn.querySelector('span:last-child');
    var fallbackLink = dialog.querySelector('[data-email-fallback]');

    function syncClock() {
      if (!clockEl) return;
      try {
        clockEl.textContent = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }).format(new Date());
      } catch (e) {}
    }

    function setTopic(topic) {
      activeTopic = TOPICS.indexOf(topic) !== -1 ? topic : 'General';
      topicBtns.forEach(function (btn) {
        var on = btn.getAttribute('data-topic') === activeTopic;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }

    function setStatus(text, kind) {
      statusEl.textContent = text || '';
      statusEl.className = 'oi-xs vt-inquire-status' + (kind ? ' is-' + kind : '');
    }

    function detectTopicFromHref(href) {
      if (/subject=Portfolio/i.test(href)) return 'Custom portfolio';
      if (/subject=AI(%20|\+)Workflow/i.test(href)) return 'AI workflow';
      return 'General';
    }

    function openDialog(topic, fallbackHref) {
      setTopic(topic);
      currentFallbackHref = fallbackHref || 'mailto:tqv2005tc@gmail.com';
      fallbackLink.href = currentFallbackHref;
      setStatus('', '');
      submitBtn.disabled = false;
      submitLabel.textContent = 'Send message';
      syncClock();
      dialog.showModal();
      var nameInput = form.querySelector('input[name="name"]');
      if (nameInput) nameInput.focus();
    }

    topicBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTopic(btn.getAttribute('data-topic'));
      });
    });

    closeBtn.addEventListener('click', function () {
      dialog.close();
    });

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {
        topic: activeTopic,
        name: String(fd.get('name') || '').trim(),
        contact: String(fd.get('contact') || '').trim(),
        message: String(fd.get('message') || '').trim(),
        website: String(fd.get('website') || '').trim(),
        page: window.location.pathname + window.location.search
      };

      if (!payload.name || !payload.contact || !payload.message) {
        setStatus('Please fill in your name, contact and a short note.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitLabel.textContent = 'Sending...';
      setStatus('', '');

      fetch('/api/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return { ok: false }; }).then(function (data) {
            return { status: res.status, data: data };
          });
        })
        .then(function (result) {
          if (result.status >= 200 && result.status < 300 && result.data && result.data.ok) {
            form.reset();
            setStatus('Message sent. I will reply soon.', 'success');
            submitLabel.textContent = 'Sent';
            return;
          }
          var fallbackBody = encodeURIComponent(
            'Hi Viet,\n\nTopic: ' + payload.topic +
            '\nFrom: ' + payload.name + ' (' + payload.contact + ')' +
            '\n\n' + payload.message
          );
          fallbackLink.href = 'mailto:tqv2005tc@gmail.com?subject=' +
            encodeURIComponent(payload.topic + ' inquiry') + '&body=' + fallbackBody;

          var errMsg = (result.data && result.data.error)
            ? result.data.error
            : 'Direct inbox is unavailable here. Use "Email directly" below to send your note.';
          setStatus(errMsg, 'error');
          submitBtn.disabled = false;
          submitLabel.textContent = 'Send message';
        })
        .catch(function () {
          setStatus('Could not reach the server. Use "Email directly" below to send your note.', 'error');
          submitBtn.disabled = false;
          submitLabel.textContent = 'Send message';
        });
    });

    links.forEach(function (link) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openDialog(detectTopicFromHref(link.getAttribute('href') || ''), link.href);
      });
    });
  }

  function initHoverWords() {
    document.querySelectorAll('.viet-title [data-kind]').forEach(function (word) {
      var effect = document.createElement('span');
      effect.setAttribute('aria-hidden', 'true');
      effect.className = 'word-effect';
      var design = word.dataset.kind === 'design';
      const template = document.getElementById('peek-' + word.dataset.kind);
      if (!template) return;
      effect.append(template.content.cloneNode(true));
      if (word.dataset.kind !== 'code') {
        effect.querySelectorAll('svg [class]').forEach(node => {
          node.classList.add('HoverWord-module-scss-module__uiZ4-G__' + node.classList[0]);
        });
        if (design) {
          const cursor = effect.querySelector('[data-live]');
          word.addEventListener('pointermove', event => {
            const box = word.getBoundingClientRect();
            cursor.style.left = event.clientX - box.left + 'px';
            cursor.style.top = event.clientY - box.top + 'px';
          });
        } else {
          const prefix = word.closest('h1') ? 'hero-' : 'bio-';
          effect.querySelectorAll('[id]').forEach(node => {
            const id = node.id;
            effect.querySelectorAll('[fill], [mask]').forEach(shape => {
              for (const attr of ['fill', 'mask']) {
                if (shape.getAttribute(attr) === 'url(#' + id + ')') {
                  shape.setAttribute(attr, 'url(#' + prefix + id + ')');
                }
              }
            });
            node.id = prefix + id;
          });
        }
      }
      word.appendChild(effect);
      function show() {
        if (design) {
          effect.querySelector('.figDimsText').textContent = word.offsetWidth + ' \u00d7 ' + word.offsetHeight;
        }
        word.dataset.hot = '1';
        if (!design) {
          const peek = effect.firstElementChild;
          peek.style.setProperty('--shift', '0px');
          const box = peek.getBoundingClientRect();
          peek.style.setProperty('--shift', Math.max(8 - box.left, Math.min(0, document.documentElement.clientWidth - 8 - box.right)) + 'px');
        }
      }
      function hide() { word.dataset.hot = '0'; }
      word.addEventListener('pointerenter', show);
      word.addEventListener('pointerleave', hide);
      word.addEventListener('focus', show);
      word.addEventListener('blur', hide);
      word.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') hide();
      });
    });
  }

  /* ------------------------------------------------------------------
   * 8. IndexList Floating Cursor Preview (Home & Work)
   * ------------------------------------------------------------------ */
  function initIndexLists() {
    var canHover = window.matchMedia && window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
    if (!canHover) return;

    document.querySelectorAll('.IndexList-module-scss-module___iQeMq__list').forEach(function (list) {
      var rows = Array.prototype.slice.call(list.querySelectorAll('.IndexList-module-scss-module___iQeMq__row'));
      var uniqueImgs = [];
      rows.forEach(function (row) {
        var img = row.getAttribute('data-preview');
        if (img && uniqueImgs.indexOf(img) === -1) uniqueImgs.push(img);
      });
      if (!uniqueImgs.length) return;

      var preview = document.createElement('div');
      preview.className = 'IndexList-module-scss-module___iQeMq__preview';
      preview.setAttribute('aria-hidden', 'true');
      preview.setAttribute('data-on', '0');

      var inner = document.createElement('div');
      inner.className = 'IndexList-module-scss-module___iQeMq__previewInner';

      var imgMap = new Map();
      uniqueImgs.forEach(function (src) {
        var span = document.createElement('span');
        span.className = 'IndexList-module-scss-module___iQeMq__previewImg';
        var img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.style.position = 'absolute';
        img.style.inset = '0';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        span.appendChild(img);
        inner.appendChild(span);
        imgMap.set(src, span);
      });

      preview.appendChild(inner);
      list.appendChild(preview);

      var state = { x: 0, y: 0, tx: 0, ty: 0, rot: 0, w: 300, h: 225, raf: 0, last: 0, snapped: false };
      var activeSrc = null;
      var activeIdx = -1;
      var zTick = 1;

      function clamp(val, min, max) {
        return min > max ? (min + max) / 2 : Math.min(max, Math.max(min, val));
      }

      function targetPos() {
        return [
          clamp(state.tx + 156, 16 + state.w / 2, window.innerWidth - 16 - state.w / 2),
          clamp(state.ty, 16 + state.h / 2, window.innerHeight - 16 - state.h / 2)
        ];
      }

      function frame(now) {
        var dt = state.last ? Math.min(64, now - state.last) : 16.67;
        state.last = now;
        var ease = function (k) { return 1 - Math.pow(1 - k, (60 * dt) / 1000); };
        var tp = targetPos();
        var prevX = state.x;
        state.x += (tp[0] - state.x) * ease(0.16);
        state.y += (tp[1] - state.y) * ease(0.13);
        var vx = ((state.x - prevX) * 16.67) / dt;
        state.rot += (clamp(0.55 * vx, -12, 12) - state.rot) * ease(0.11);
        preview.style.transform = 'translate3d(' + state.x + 'px, ' + state.y + 'px, 0) rotate(' + state.rot + 'deg)';
        var done = Math.abs(tp[0] - state.x) < 0.2 && Math.abs(tp[1] - state.y) < 0.2 && Math.abs(state.rot) < 0.05;
        if (done) {
          state.raf = 0;
          state.last = 0;
        } else {
          state.raf = requestAnimationFrame(frame);
        }
      }

      list.addEventListener('pointermove', function (e) {
        state.tx = e.clientX;
        state.ty = e.clientY;
        if (!state.snapped) {
          state.w = inner.offsetWidth || 300;
          state.h = inner.offsetHeight || 225;
          var tp = targetPos();
          state.x = tp[0];
          state.y = tp[1];
          state.rot = 0;
          state.snapped = true;
        }
        if (!state.raf) state.raf = requestAnimationFrame(frame);
      });

      list.addEventListener('pointerleave', function () {
        preview.setAttribute('data-on', '0');
        state.snapped = false;
        activeIdx = -1;
      });

      rows.forEach(function (row, idx) {
        row.addEventListener('pointerenter', function () {
          var src = row.getAttribute('data-preview');
          preview.setAttribute('data-on', src ? '1' : '0');
          var dir = activeIdx < 0 || idx >= activeIdx ? '1' : '-1';
          activeIdx = idx;
          if (!src || src === activeSrc) return;
          activeSrc = src;
          zTick += 1;
          imgMap.forEach(function (span, key) {
            if (key === src) {
              span.style.zIndex = String(zTick);
              span.setAttribute('data-dir', dir);
              span.classList.add('IndexList-module-scss-module___iQeMq__isActive');
            } else {
              span.classList.remove('IndexList-module-scss-module___iQeMq__isActive');
              span.removeAttribute('data-dir');
            }
          });
        });
      });
    });
  }

  /* ------------------------------------------------------------------
   * 9. Work Index Filtering & List/Grid View Switcher
   * ------------------------------------------------------------------ */
  function initWorkIndex() {
    var indexEl = document.querySelector('.WorkIndex-module-scss-module__GlJk1q__index');
    if (!indexEl) return;

    var filterGroup = indexEl.querySelector('[aria-label="Filter projects"]');
    var viewGroup = indexEl.querySelector('[aria-label="View"]');
    var countEl = indexEl.querySelector('.oi-section-head .oi-xs');
    var noteEl = indexEl.querySelector('.WorkIndex-module-scss-module__GlJk1q__note');
    var root = document.documentElement;
    var mobileMQ = window.matchMedia('(max-width: 767px)');

    var validCats = ['fullstack', 'lab', 'portfolios'];
    var validViews = ['list', 'grid'];

    var params = new URLSearchParams(window.location.search);
    var initCat = params.get('category');
    if (initCat === 'client') initCat = 'fullstack';
    if (initCat === 'workflows') initCat = 'lab';
    var currentCat = validCats.indexOf(initCat) !== -1 ? initCat : 'fullstack';
    var initView = params.get('view');
    var currentView = validViews.indexOf(initView) !== -1 ? initView : null;

    function getFilterKey(btn) {
      return (btn.getAttribute('data-filter') || btn.textContent || '').trim().toLowerCase();
    }

    function syncURL() {
      try {
        var nextParams = new URLSearchParams(window.location.search);
        if (currentCat === 'all') nextParams.delete('category');
        else nextParams.set('category', currentCat);
        if (currentView) nextParams.set('view', currentView);
        else nextParams.delete('view');
        var qs = nextParams.toString();
        var nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
        window.history.replaceState(null, '', nextUrl);
      } catch (e) {}
    }

    function applyState() {
      var effectiveView = currentView || (mobileMQ.matches ? 'grid' : 'list');

      if (currentCat === 'all') root.removeAttribute('data-oi-filter');
      else root.setAttribute('data-oi-filter', currentCat);

      if (currentView) {
        root.setAttribute('data-oi-view', currentView);
        indexEl.setAttribute('data-view', currentView);
      } else {
        root.removeAttribute('data-oi-view');
        indexEl.setAttribute('data-view', 'auto');
      }

      if (filterGroup) {
        filterGroup.querySelectorAll('button').forEach(function (btn) {
          var key = getFilterKey(btn);
          var active = key === currentCat;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }

      if (viewGroup) {
        viewGroup.querySelectorAll('button').forEach(function (btn) {
          var key = (btn.textContent || '').trim().toLowerCase();
          var active = key === effectiveView;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }

      if (noteEl) {
        noteEl.classList.toggle('WorkIndex-module-scss-module__GlJk1q__noteShown', currentCat === 'university');
      }

      var cells = indexEl.querySelectorAll('.WorkIndex-module-scss-module__GlJk1q__mosaic [data-cat]');
      var rows = indexEl.querySelectorAll('.IndexList-module-scss-module___iQeMq__list [data-cat]');
      var mosaicCount = 0;
      var listCount = 0;
      cells.forEach(function (cell) {
        if (currentCat === 'all' || cell.getAttribute('data-cat') === currentCat) mosaicCount++;
      });
      rows.forEach(function (row) {
        if (currentCat === 'all' || row.getAttribute('data-cat') === currentCat) listCount++;
      });
      var visibleCount = Math.max(mosaicCount, listCount);
      if (countEl) {
        countEl.textContent = (currentCat === 'lab' && visibleCount === 0)
          ? 'AI Workflows / Available'
          : 'Index / ' + String(visibleCount).padStart(2, '0');
      }
    }

    function transitionAndApply(mutate) {
      var run = function () {
        mutate();
        applyState();
        syncURL();
      };
      if (!document.startViewTransition || prefersReducedMotion()) {
        run();
        return;
      }
      root.dataset.vt = 'work';
      try {
        document.startViewTransition(run).finished.finally(function () {
          delete root.dataset.vt;
        });
      } catch (e) {
        delete root.dataset.vt;
        run();
      }
    }

    if (filterGroup) {
      filterGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var key = getFilterKey(btn);
        if (validCats.indexOf(key) === -1 || key === currentCat) return;
        transitionAndApply(function () { currentCat = key; });
      });
    }

    if (viewGroup) {
      viewGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var key = (btn.textContent || '').trim().toLowerCase();
        if (validViews.indexOf(key) === -1) return;
        transitionAndApply(function () { currentView = key; });
      });
    }

    if (mobileMQ.addEventListener) {
      mobileMQ.addEventListener('change', applyState);
    }

    applyState();
  }

  /* ------------------------------------------------------------------
   * 10. ProjectRiver Image Lightbox
   * ------------------------------------------------------------------ */
  function initLightbox() {
    var tiles = Array.prototype.slice.call(document.querySelectorAll('.ProjectRiver-module-scss-module__4nXYKG__tile:has(img), button.vt-clock-card'));
    if (!tiles.length) return;

    var items = tiles.map(function (tile) {
      var img = tile.querySelector('img');
      return {
        src: img ? (img.dataset.full || img.getAttribute('src')) : '',
        alt: img ? (img.getAttribute('alt') || '') : ''
      };
    }).filter(function (item) { return !!item.src; });

    if (!items.length) return;

    var overlay = null;
    var activeIndex = 0;
    var opener;

    function close() {
      if (!overlay) return;
      var el = overlay;
      overlay = null;
      opener.focus({ preventScroll: true });
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      if (prefersReducedMotion()) {
        el.remove();
      } else {
        el.setAttribute('data-closing', 'true');
        setTimeout(function () { el.remove(); }, 170);
      }
    }

    function renderImage() {
      if (!overlay) return;
      var item = items[activeIndex];
      var imgEl = overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__image');
      var scrollEl = overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__scroll');
      var counterEl = overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__counter');
      var prevBtn = overlay.querySelector('[data-lb-prev]');
      var nextBtn = overlay.querySelector('[data-lb-next]');

      if (imgEl) {
        imgEl.src = item.src;
        imgEl.alt = item.alt || ('Image ' + (activeIndex + 1));
      }
      if (scrollEl) scrollEl.scrollTop = 0;
      if (counterEl) counterEl.textContent = (activeIndex + 1) + ' / ' + items.length;
      if (prevBtn) prevBtn.disabled = activeIndex === 0;
      if (nextBtn) nextBtn.disabled = activeIndex === items.length - 1;
    }

    function prev() {
      if (activeIndex > 0) {
        activeIndex -= 1;
        renderImage();
      }
    }

    function next() {
      if (activeIndex < items.length - 1) {
        activeIndex += 1;
        renderImage();
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
    }

    function openAt(idx) {
      activeIndex = idx;
      if (overlay) overlay.remove();
      overlay = document.createElement('div');
      overlay.className = 'Lightbox-module-scss-module__fwuEaq__overlay';
      overlay.innerHTML = [
        '<div class="Lightbox-module-scss-module__fwuEaq__closeGroup">',
        '  <button type="button" class="Lightbox-module-scss-module__fwuEaq__close" aria-label="Close">',
        '    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg>',
        '  </button>',
        '  <span class="Lightbox-module-scss-module__fwuEaq__escHint">ESC</span>',
        '</div>',
        '<div class="Lightbox-module-scss-module__fwuEaq__scroll">',
        '  <div class="Lightbox-module-scss-module__fwuEaq__frame">',
        '    <img class="Lightbox-module-scss-module__fwuEaq__image" draggable="false" alt="" />',
        '  </div>',
        '</div>',
        items.length > 1 ? [
          '<div class="Lightbox-module-scss-module__fwuEaq__pager">',
          '  <button type="button" class="Lightbox-module-scss-module__fwuEaq__pagerButton" data-lb-prev aria-label="Previous image">←</button>',
          '  <span class="Lightbox-module-scss-module__fwuEaq__counter"></span>',
          '  <button type="button" class="Lightbox-module-scss-module__fwuEaq__pagerButton" data-lb-next aria-label="Next image">→</button>',
          '</div>'
        ].join('') : ''
      ].join('');

      overlay.addEventListener('click', close);
      overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__close').addEventListener('click', function (e) {
        e.stopPropagation();
        close();
      });
      overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__image').addEventListener('click', function (e) {
        e.stopPropagation();
      });
      var pager = overlay.querySelector('.Lightbox-module-scss-module__fwuEaq__pager');
      if (pager) {
        pager.addEventListener('click', function (e) { e.stopPropagation(); });
        pager.querySelector('[data-lb-prev]').addEventListener('click', prev);
        pager.querySelector('[data-lb-next]').addEventListener('click', next);
      }

      opener = tiles[idx];
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-label', 'Image viewer');
      if (opener.classList.contains('vt-clock-card')) overlay.classList.add('photo-viewer');
      document.body.appendChild(overlay);
      overlay.querySelector('button').focus({ preventScroll: true });
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKeyDown);
      renderImage();
    }

    tiles.forEach(function (tile, idx) {
      tile.addEventListener('click', function () {
        openAt(idx);
      });
    });
  }

  /* ------------------------------------------------------------------
   * 11. Resume Print & Share Actions
   * ------------------------------------------------------------------ */
  function initResumeActions() {
    var printBtn = document.querySelector('[data-vt-print]');
    var shareBtn = document.querySelector('[data-vt-share]');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var url = window.location.href;
        if (navigator.share) {
          navigator.share({ title: document.title, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            var orig = shareBtn.textContent;
            shareBtn.textContent = 'Copied link';
            setTimeout(function () { shareBtn.textContent = orig; }, 1800);
          }).catch(function () {});
        }
      });
    }
  }

  /* ------------------------------------------------------------------
   * 12. Interactive Lab Mockup Canvases (Aeruk & Dennis Studies)
   * ------------------------------------------------------------------ */
  function initLabDemos() {
    // Aeruk-style Interactive Chrome Shader / Pixel Grid Demo inside hardware mockup
    var pixelCanvas = document.querySelector('[data-vt-pixel-canvas]');
    if (pixelCanvas && pixelCanvas.getContext) {
      var ctx = pixelCanvas.getContext('2d');
      var modeBtn = document.querySelector('[data-vt-pixel-mode]');
      var pointer = { x: 0.5, y: 0.5, hot: false };
      var gridSize = 18;
      var t = 0;

      function resizeCanvas() {
        var rect = pixelCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        pixelCanvas.width = Math.round(rect.width * dpr);
        pixelCanvas.height = Math.round(rect.height * dpr);
      }

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);

      pixelCanvas.addEventListener('pointermove', function (e) {
        var rect = pixelCanvas.getBoundingClientRect();
        pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
        pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
        pointer.hot = true;
      });
      pixelCanvas.addEventListener('pointerleave', function () {
        pointer.hot = false;
      });

      if (modeBtn) {
        modeBtn.addEventListener('click', function () {
          gridSize = gridSize === 18 ? 10 : (gridSize === 10 ? 28 : 18);
          modeBtn.textContent = 'Grid: ' + gridSize + 'px';
        });
      }

      function draw() {
        t += prefersReducedMotion() ? 0 : 0.025;
        var w = pixelCanvas.width;
        var h = pixelCanvas.height;
        if (w && h) {
          ctx.fillStyle = '#09090b';
          ctx.fillRect(0, 0, w, h);

          // Procedural metallic chrome torus-like lighting field quantized by gridSize
          var cell = Math.max(8, Math.round(gridSize * (w / 640)));
          var cx = w * (pointer.hot ? pointer.x : 0.5 + Math.cos(t * 0.7) * 0.14);
          var cy = h * (pointer.hot ? pointer.y : 0.5 + Math.sin(t * 0.9) * 0.1);

          for (var y = 0; y < h; y += cell) {
            for (var x = 0; x < w; x += cell) {
              var dx = (x + cell * 0.5 - cx) / w;
              var dy = (y + cell * 0.5 - cy) / h;
              var dist = Math.sqrt(dx * dx + dy * dy);
              var ring = Math.sin(dist * 24 - t * 2.2) * 0.5 + 0.5;
              var glow = Math.max(0, 1 - dist * 2.1);
              var lum = Math.round(16 + (ring * 70 + glow * 165));
              ctx.fillStyle = 'rgb(' + lum + ',' + lum + ',' + Math.min(255, lum + 8) + ')';
              ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            }
          }

          ctx.fillStyle = '#f4f3f0';
          ctx.font = '500 ' + Math.max(12, Math.round(w * 0.028)) + 'px monospace';
          ctx.fillText('GLSL // CHROME DISPLACEMENT', Math.round(w * 0.05), Math.round(h * 0.9));
        }
        if (!prefersReducedMotion()) {
          requestAnimationFrame(draw);
        }
      }
      draw();
    }

    // Dennis-style Interactive Magnetic Pill Demo inside hardware mockup
    var magBtn = document.querySelector('[data-vt-magnetic]');
    if (magBtn && !prefersReducedMotion()) {
      magBtn.addEventListener('pointermove', function (e) {
        var r = magBtn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        magBtn.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0)';
      });
      magBtn.addEventListener('pointerleave', function () {
        magBtn.style.transform = '';
      });
    }
  }

  /* ------------------------------------------------------------------
   * Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initHeaderScroll();
    initThemeToggle();
    initClocks();
    initContactPopover();
    initHoverWords();
    const video = document.querySelector('.promo video');
    if (video) {
      const toggle = video.parentElement.querySelector('button');
      function syncPlayback() {
        toggle.textContent = video.paused ? 'Play' : 'Pause';
        toggle.setAttribute('aria-label', toggle.textContent + ' showreel');
      }
      function play() {
        video.play().catch(syncPlayback);
      }
      video.addEventListener('play', syncPlayback);
      video.addEventListener('pause', syncPlayback);
      toggle.addEventListener('click', () => video.paused ? play() : video.pause());
      if (!prefersReducedMotion()) play();
    }
    initCallDialog();
    initIndexLists();
    initWorkIndex();
    initLightbox();
    initResumeActions();
    initLabDemos();
    initFooterLoops();
  }

  function initFooterLoops() {
    var loops = document.querySelectorAll('.Footer-module-scss-module__DkSkqG__loop');
    loops.forEach(function (wrap) {
      var video = wrap.querySelector('video');
      var poster = wrap.querySelector('.Footer-module-scss-module__DkSkqG__loopPoster');
      var toggle = wrap.querySelector('.Footer-module-scss-module__DkSkqG__loopToggle');
      if (!video) return;
      var playIcon = toggle ? toggle.querySelector('.vt-loop-play') : null;
      var pauseIcon = toggle ? toggle.querySelector('.vt-loop-pause') : null;

      function sync() {
        var paused = video.paused;
        if (poster) {
          if (paused && video.currentTime === 0) poster.removeAttribute('data-hidden');
          else poster.setAttribute('data-hidden', 'true');
        }
        if (playIcon) playIcon.toggleAttribute('data-on', paused);
        if (pauseIcon) pauseIcon.toggleAttribute('data-on', !paused);
        if (toggle) toggle.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' video');
      }

      video.addEventListener('play', sync);
      video.addEventListener('playing', sync);
      video.addEventListener('pause', sync);

      if (toggle) {
        toggle.addEventListener('click', function () {
          if (video.paused) video.play().catch(sync);
          else video.pause();
        });
      }

      sync();
      if (!prefersReducedMotion()) {
        video.play().catch(sync);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

;(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
  const glow = document.createElement('div');
  glow.className = 'pointer-light';
  glow.setAttribute('aria-hidden','true');
  document.body.append(glow);
  let dimTimer;
  window.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType === 'touch') return;
    clearTimeout(dimTimer);
    glow.style.transform = 'translate3d('+event.clientX+'px,'+event.clientY+'px,0) translate(-50%,-50%)';
    glow.style.opacity = 1;
    dimTimer = setTimeout(() => { glow.style.opacity = 0; }, 90);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', () => glow.style.opacity = 0);

  window.addEventListener('blur', () => glow.style.opacity = 0);
  motion.addEventListener('change', () => glow.style.opacity = 0);

  document.querySelectorAll('.current, .ripple-portrait').forEach(art => {
    const image = art.querySelector('img');
    const canvas = art.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let source, waves = [], frame = 0;

    function draw(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      waves = waves.filter(w => !reduced.matches && now - w.start < 1150);
      for (const wave of waves) {
        const t = Math.max(0, (now - wave.start) / 1150);
        const radius = wave.reach * (.28 + .72 * t);
        const left = Math.max(0, Math.floor(wave.x - radius));
        const top = Math.max(0, Math.floor(wave.y - radius));
        const right = Math.min(canvas.width, Math.ceil(wave.x + radius));
        const bottom = Math.min(canvas.height, Math.ceil(wave.y + radius));
        if (right <= left || bottom <= top) continue;
        const patch = ctx.createImageData(right - left, bottom - top);
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const dx = x - wave.x, dy = y - wave.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance >= radius) continue;
            const depth = (radius - distance) / radius;
            const bend = Math.sin((radius - distance) * .13) * Math.sin(depth * Math.PI) * (1 - t) * 12;
            const offset = bend / Math.max(distance, 1);
            const sx = Math.max(0, Math.min(canvas.width - 1, Math.round(x + dx * offset)));
            const sy = Math.max(0, Math.min(canvas.height - 1, Math.round(y + dy * offset)));
            const from = (sy * canvas.width + sx) * 4;
            const to = ((y - top) * patch.width + x - left) * 4;
            patch.data[to] = source[from];
            patch.data[to + 1] = source[from + 1];
            patch.data[to + 2] = source[from + 2];
            patch.data[to + 3] = 255;
          }
        }
        // Composite transparent corners without erasing an earlier wave.
        tile.width = patch.width;
        tile.height = patch.height;
        tileCtx.putImageData(patch, 0, 0);
        ctx.drawImage(tile, left, top);
      }
      frame = waves.length ? requestAnimationFrame(draw) : 0;
    }

    const tile = document.createElement('canvas');
    const tileCtx = tile.getContext('2d');
    function disturb(event) {
      if (reduced.matches || !image.naturalWidth) return;
      const now = performance.now();
      const last = waves[waves.length - 1];
      if (last && now - last.start < 65) return;
      const box = art.getBoundingClientRect();
      const width = Math.round(box.width), height = Math.round(box.height);
      if (!width || !height) return;
      if (!source || canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        waves = [];
        const bounds = image.getBoundingClientRect();
        const fit = Math.max(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
        const w = image.naturalWidth * fit, h = image.naturalHeight * fit;
        ctx.drawImage(image, bounds.left - box.left + (bounds.width - w) / 2,
          bounds.top - box.top + (bounds.height - h) / 2, w, h);
        source = ctx.getImageData(0, 0, width, height).data;
        ctx.clearRect(0, 0, width, height);
      }
      waves = waves.slice(-3);
      waves.push({x:event.clientX - box.left, y:event.clientY - box.top,
        reach:Math.min(240, Math.max(width, height) * .62), start:now});
      if (!frame) frame = requestAnimationFrame(draw);
    }
    art.addEventListener('pointerdown', disturb, {passive:true});
    art.addEventListener('pointermove', disturb, {passive:true});
  });
})();
