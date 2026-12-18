/* Portfolio Case Preview — opens project previews in place while preserving direct navigation across Home, Work, About, and Contact */
(function () {
  "use strict";

  var SITE_ROOT = document.documentElement.getAttribute("data-site-root") || "";

  function assetUrl(relPath) {
    return SITE_ROOT + relPath;
  }

  function makeFrame(slug, filename, width, height, alt, caption) {
    return {
      src: assetUrl("images/work/" + slug + "/" + filename),
      width: width,
      height: height,
      alt: alt,
      caption: caption
    };
  }

  var CASES = {
    vietwear: {
      slug: "vietwear",
      name: "VietWear",
      sector: "E-commerce / Footwear",
      year: "2025–Present",
      tone: "#1c1917",
      tagline:
        "An online sneaker store with a built-in dashboard for stock and orders.",
      spec: "Web / 1440 / Storefront & Admin",
      surfaces: "Storefront, Cart & Checkout, Order Tracking, Store Admin Panel",
      role: "Solo Project (Design, Storefront, Checkout, Admin Panel)",
      summary:
        "Built to handle a large catalog of shoes and sizes without feeling sluggish. Shoppers can filter styles, pick their size, pay online, and track deliveries, while the store owner updates products, stock, and order statuses in one place.",
      liveUrl: "https://vietwear.pro.vn/",
      liveLabel: "Visit VietWear →",
      images: [
        makeFrame(
          "vietwear",
          "vietwear-01-storefront.png",
          1600,
          1200,
          "VietWear storefront homepage",
          "01 — Storefront Homepage"
        ),
        makeFrame(
          "vietwear",
          "vietwear-02-product.png",
          1600,
          1200,
          "VietWear product and size selection",
          "02 — Product & Size Selection"
        ),
        makeFrame(
          "vietwear",
          "vietwear-03-checkout.png",
          1600,
          1200,
          "VietWear cart and checkout",
          "03 — Cart & Checkout"
        ),
        makeFrame(
          "vietwear",
          "vietwear-04-tracking.png",
          1600,
          1200,
          "VietWear order tracking",
          "04 — Order Tracking"
        ),
        makeFrame(
          "vietwear",
          "vietwear-05-admin.png",
          1600,
          1200,
          "VietWear store admin panel",
          "05 — Store Admin Panel"
        )
      ]
    },
    "mini-leetcode": {
      slug: "mini-leetcode",
      name: "Mini LeetCode",
      sector: "Education / Learning",
      year: "2026",
      tone: "#18181b",
      tagline:
        "Browser-based coding practice with instant grading and guided study plans.",
      spec: "Web / 1440 / Learning App",
      surfaces:
        "Practice Workspace, Study Plans, Submission History, Instructor Problem Editor",
      role: "Product & Platform Development (Team of 2)",
      summary:
        "Made for students who need immediate feedback instead of waiting on manual review. Learners follow step-by-step study plans and test answers in the browser, while instructors can create and update exercises for the whole class.",
      liveUrl: "https://github.com/supaFrik/mini-leetcode",
      liveLabel: "View on GitHub →",
      images: [
        makeFrame(
          "mini-leetcode",
          "mini-leetcode-01-workspace.png",
          1600,
          1200,
          "Mini LeetCode practice workspace",
          "01 — Practice Workspace"
        ),
        makeFrame(
          "mini-leetcode",
          "mini-leetcode-02-results.png",
          1600,
          1200,
          "Mini LeetCode instant result view",
          "02 — Instant Result View"
        ),
        makeFrame(
          "mini-leetcode",
          "mini-leetcode-03-study-plan.png",
          1600,
          1200,
          "Mini LeetCode guided study plan",
          "03 — Guided Study Plan"
        ),
        makeFrame(
          "mini-leetcode",
          "mini-leetcode-04-history.png",
          1600,
          1200,
          "Mini LeetCode submission history",
          "04 — Submission History"
        ),
        makeFrame(
          "mini-leetcode",
          "mini-leetcode-05-editor.png",
          1600,
          1200,
          "Mini LeetCode instructor problem editor",
          "05 — Instructor Problem Editor"
        )
      ]
    },
    portfolio: {
      slug: "portfolio",
      name: "Portfolio",
      sector: "Personal Brand / Portfolio",
      year: "2026",
      tone: "#292524",
      tagline:
        "A personal site with quick project previews and a simple contact brief.",
      spec: "Web / 1440 / 4-Page Site",
      surfaces: "Home, Work Archive & Overlay, About, Guided Contact Form",
      role: "Web Design & Interactive Build",
      summary:
        "A personal site built to keep browsing simple. Visitors can preview work without leaving the page, see when I'm available, and send a quick brief.",
      liveUrl: "",
      liveLabel: "",
      images: [
        makeFrame(
          "portfolio",
          "portfolio-01-home.png",
          1600,
          1200,
          "Portfolio homepage",
          "01 — Homepage Hero"
        ),
        makeFrame(
          "portfolio",
          "portfolio-02-work-preview.png",
          1600,
          1200,
          "Portfolio work archive and overlay",
          "02 — Work Archive & Overlay"
        ),
        makeFrame(
          "portfolio",
          "portfolio-03-about.png",
          1600,
          1200,
          "Portfolio about page",
          "03 — About Page"
        ),
        makeFrame(
          "portfolio",
          "portfolio-04-contact.png",
          1600,
          1200,
          "Portfolio guided contact brief",
          "04 — Guided Contact Brief"
        )
      ]
    }
  };

  var activeCloseFn = null;
  var activePanel = null;
  var lastFocusedEl = null;

  function getCurrentPage() {
    var main = document.querySelector('[data-barba="container"]');
    return (main && main.getAttribute("data-barba-namespace")) || "home";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function extractCaseSlug(href) {
    if (!href) return null;
    var str = String(href).trim();
    var hashMatch = str.match(/#case=([a-z0-9-]+)/i);
    if (hashMatch) {
      var hashSlug = hashMatch[1].toLowerCase();
      return CASES[hashSlug] ? hashSlug : null;
    }
    var match = str.match(/(?:^|\/|\.\.\/|\.\//)work\/([a-z0-9-]+)(?:\/(?:index\.html)?)?$/i);
    if (!match) {
      match = str.match(/^\.\/([a-z0-9-]+)(?:\/(?:index\.html)?)?$/i);
    }
    if (!match) return null;
    var slug = match[1].toLowerCase();
    return slug === "index.html" ? null : CASES[slug] ? slug : null;
  }

  function extractRoute(href) {
    if (!href) return null;
    var clean = String(href).trim();
    if (/^(mailto:|tel:|https?:\/\/)/i.test(clean)) return null;
    if (clean === "#" || clean === "#main" || clean === "#hero") {
      return getCurrentPage();
    }
    var caseSlug = extractCaseSlug(clean);
    if (caseSlug && CASES[caseSlug]) return "case:" + caseSlug;

    var currentPage = getCurrentPage();
    if (
      clean === "./" ||
      clean === "./index.html" ||
      clean === "index.html"
    ) {
      return currentPage;
    }
    if (clean === "/" || clean === "../" || clean === "../index.html") {
      return "home";
    }
    if (/^(?:\.\.\/|\/)?work(?:\/(?:index\.html)?)?$/i.test(clean)) {
      return "work";
    }
    if (/^(?:\.\.\/|\/)?about(?:\/(?:index\.html)?)?$/i.test(clean)) {
      return "about";
    }
    if (/^(?:\.\.\/|\/)?contact(?:\/(?:index\.html)?)?$/i.test(clean)) {
      return "contact";
    }
    return null;
  }

  function clearPanel(overlayEl) {
    if (!overlayEl) return;
    var existing = overlayEl.querySelector(".proto-panel");
    if (existing) existing.remove();
    activePanel = null;
  }

  function closePreview() {
    var overlayEl = document.querySelector("[data-case]");
    var panel = activePanel;
    var closeFn = activeCloseFn;
    activeCloseFn = null;
    activePanel = null;

    function finish() {
      clearPanel(overlayEl);
      if (/^#case=/i.test(window.location.hash)) {
        try {
          history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch (e) {}
      }
      if (typeof closeFn === "function") {
        Promise.resolve(closeFn()).then(function () {
          if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
            try {
              lastFocusedEl.focus({ preventScroll: true });
            } catch (e) {}
          }
          lastFocusedEl = null;
        });
      } else if (window.MZ && window.MZ.caseOverlay) {
        window.MZ.caseOverlay.closeAnimated();
      }
    }

    if (panel) {
      panel.classList.remove("is-visible");
      window.setTimeout(finish, 180);
    } else {
      finish();
    }
  }

  function scrollToSection(selector) {
    var target = selector ? document.querySelector(selector) : null;
    if (window.MZ && window.MZ.menu) {
      window.MZ.menu.close();
    }
    var runScroll = function () {
      if (!target) {
        if (window.MZ && window.MZ.lenis) {
          window.MZ.lenis.scrollTo(0, { duration: 1.1 });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }
      if (window.MZ && window.MZ.lenis) {
        window.MZ.lenis.scrollTo(target, { duration: 1.1 });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    };

    if (
      activePanel ||
      (window.MZ && window.MZ.caseOverlay && window.MZ.caseOverlay.isOpen())
    ) {
      closePreview();
      window.setTimeout(runScroll, 420);
    } else {
      runScroll();
    }
  }

  function renderCaseMarkup(item) {
    var currentPage = getCurrentPage();
    var backLabel =
      currentPage === "work"
        ? "Back to work archive"
        : currentPage === "about"
          ? "Back to about"
          : currentPage === "contact"
            ? "Back to contact"
            : "Back to homepage";
    var galleryHtml = item.images
      .map(function (img) {
        return (
          '<figure class="proto-panel__figure">' +
          '<img src="' +
          escapeHtml(img.src) +
          '" width="' +
          img.width +
          '" height="' +
          img.height +
          '" alt="' +
          escapeHtml(img.alt) +
          '" loading="eager" decoding="async" />' +
          "<figcaption>" +
          escapeHtml(img.caption) +
          "</figcaption>" +
          "</figure>"
        );
      })
      .join("");

    var liveCta = item.liveUrl
      ? '<a class="proto-panel__btn proto-panel__btn--primary" href="' +
        escapeHtml(item.liveUrl) +
        '" target="_blank" rel="noopener">' +
        escapeHtml(item.liveLabel || "Open live project →") +
        "</a>"
      : "";

    return (
      '<div class="proto-panel__inner">' +
      '<div class="proto-panel__bar">' +
      '<div class="proto-panel__eyebrow">' +
      '<span class="proto-panel__badge">Case Preview</span>' +
      "<span>" +
      escapeHtml(item.sector + " · " + item.year) +
      "</span>" +
      "</div>" +
      '<button type="button" class="proto-panel__close" data-proto-close>Close [Esc]</button>' +
      "</div>" +
      '<div class="proto-panel__head">' +
      '<h2 class="proto-panel__title">' +
      escapeHtml(item.name) +
      "</h2>" +
      '<p class="proto-panel__lead">' +
      escapeHtml(item.tagline) +
      "</p>" +
      "</div>" +
      '<dl class="proto-panel__specs">' +
      '<div class="proto-panel__spec-item"><dt>Scope</dt><dd>' +
      escapeHtml(item.role) +
      "</dd></div>" +
      '<div class="proto-panel__spec-item"><dt>Deliverables</dt><dd>' +
      escapeHtml(item.surfaces) +
      "</dd></div>" +
      '<div class="proto-panel__spec-item"><dt>Format</dt><dd>' +
      escapeHtml(item.spec) +
      "</dd></div>" +
      '<div class="proto-panel__spec-item proto-panel__spec-item--full"><dt>Summary</dt><dd>' +
      escapeHtml(item.summary) +
      "</dd></div>" +
      "</dl>" +
      '<div class="proto-panel__gallery">' +
      galleryHtml +
      "</div>" +
      '<div class="proto-panel__actions">' +
      '<p class="proto-panel__note">Showing ' +
      item.images.length +
      " placeholder frames — swap with project screenshots inside images/work/" +
      escapeHtml(item.slug) +
      "/.</p>" +
      '<div class="proto-panel__cta-group">' +
      '<button type="button" class="proto-panel__btn" data-proto-close>' +
      escapeHtml(backLabel) +
      "</button>" +
      liveCta +
      "</div>" +
      "</div>" +
      "</div>"
    );
  }

  function getHanoiTimeAndStatus() {
    var clock = "GMT+7";
    var status = "Available";
    try {
      var now = new Date();
      clock =
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Ho_Chi_Minh"
        }).format(now) + " GMT+7";
      var hr =
        parseInt(
          new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            hour12: false,
            timeZone: "Asia/Ho_Chi_Minh"
          }).format(now),
          10
        ) % 24;
      status = hr >= 8 && hr < 21 ? "Available" : "Unavailable";
    } catch (e) {}
    return { clock: clock, status: status };
  }

  function renderSubpageMarkup(route) {
    var currentPage = getCurrentPage();
    var hanoi = getHanoiTimeAndStatus();

    if (route === "about") {
      var helloAction =
        currentPage === "home"
          ? '<button type="button" class="proto-panel__btn" data-proto-jump="#hello">Read 01 Hello on homepage</button>'
          : '<a class="proto-panel__btn" href="' +
            escapeHtml(assetUrl("index.html#hello")) +
            '">Read 01 Hello on homepage</a>';

      return (
        '<div class="proto-panel__inner">' +
        '<div class="proto-panel__bar">' +
        '<div class="proto-panel__eyebrow"><span class="proto-panel__badge">About</span><span>Hanoi, Vietnam</span></div>' +
        '<button type="button" class="proto-panel__close" data-proto-close>Close [Esc]</button>' +
        "</div>" +
        '<div class="proto-panel__head">' +
        '<h2 class="proto-panel__title">Vxet Trxnh</h2>' +
        '<p class="proto-panel__lead">Web designer and developer based in Hanoi, building online stores, web apps, and portfolios.</p>' +
        "</div>" +
        '<dl class="proto-panel__specs">' +
        '<div class="proto-panel__spec-item"><dt>Focus</dt><dd>Online stores, web apps, and personal portfolios built from layout to launch.</dd></div>' +
        '<div class="proto-panel__spec-item"><dt>Base</dt><dd>Hanoi, Vietnam (' +
        escapeHtml(hanoi.clock) +
        ") · Working globally</dd></div>" +
        '<div class="proto-panel__spec-item"><dt>Status</dt><dd>' +
        escapeHtml(hanoi.status) +
        "</dd></div>" +
        "</dl>" +
        '<div class="proto-panel__actions">' +
        '<div class="proto-panel__cta-group">' +
        helloAction +
        '<a class="proto-panel__btn proto-panel__btn--primary" href="' +
        escapeHtml(assetUrl("about/index.html")) +
        '">Open full About page →</a>' +
        "</div>" +
        "</div>" +
        "</div>"
      );
    }

    return (
      '<div class="proto-panel__inner">' +
      '<div class="proto-panel__bar">' +
      '<div class="proto-panel__eyebrow"><span class="proto-panel__badge">Contact</span><span>' +
      escapeHtml(hanoi.status + " · " + hanoi.clock) +
      "</span></div>" +
      '<button type="button" class="proto-panel__close" data-proto-close>Close [Esc]</button>' +
      "</div>" +
      '<div class="proto-panel__head">' +
      '<h2 class="proto-panel__title">Let\'s talk</h2>' +
      '<p class="proto-panel__lead">Say hi, share the idea, and I\'ll build and ship it. Reach out by email or send a short project brief.</p>' +
      "</div>" +
      '<div class="proto-panel__contact-grid">' +
      '<div class="proto-panel__contact-card">' +
      "<h3>Direct Email</h3>" +
      '<p><a href="mailto:tqv2005tc@gmail.com" style="color:#f5f5f4;text-decoration:underline;text-underline-offset:4px;">tqv2005tc@gmail.com</a></p>' +
      '<div><button type="button" class="proto-panel__btn" data-proto-copy="tqv2005tc@gmail.com">Copy email</button></div>' +
      "</div>" +
      '<div class="proto-panel__contact-card">' +
      "<h3>Location &amp; Time</h3>" +
      "<p>Hanoi, Vietnam<br />Working globally (" +
      escapeHtml(hanoi.clock) +
      ")</p>" +
      "</div>" +
      '<div class="proto-panel__contact-card">' +
      "<h3>Socials</h3>" +
      '<div class="proto-panel__contact-links">' +
      '<a href="https://www.instagram.com/v_zzz1et7/" target="_blank" rel="noopener">Instagram</a>' +
      '<a href="https://www.linkedin.com/in/vi%E1%BB%87t-tr%E1%BB%8Bnh-undefined-a696862aa/" target="_blank" rel="noopener">LinkedIn</a>' +
      '<a href="https://www.facebook.com/viet.trinh.932193/" target="_blank" rel="noopener">Facebook</a>' +
      '<a href="https://github.com/supaFrik" target="_blank" rel="noopener">GitHub</a>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="proto-panel__actions">' +
      '<div class="proto-panel__cta-group">' +
      '<a class="proto-panel__btn proto-panel__btn--primary" href="mailto:tqv2005tc@gmail.com">Email tqv2005tc@gmail.com →</a>' +
      '<a class="proto-panel__btn" href="' +
      escapeHtml(assetUrl("contact/index.html")) +
      '">Open guided brief →</a>' +
      "</div>" +
      "</div>" +
      "</div>"
    );
  }

  function wirePanelInteractions(panel, overlayEl, closeFn) {
    panel.addEventListener(
      "wheel",
      function (e) {
        e.stopPropagation();
      },
      { passive: true }
    );

    panel.querySelectorAll("[data-proto-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closePreview();
      });
    });

    panel.querySelectorAll("[data-proto-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        scrollToSection(btn.getAttribute("data-proto-jump"));
      });
    });

    panel.querySelectorAll("[data-proto-switch-case]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var slug = btn.getAttribute("data-proto-switch-case");
        var item = CASES[slug];
        if (!item) return;
        overlayEl.style.setProperty("--case-tone", item.tone);
        mountMarkup(
          overlayEl,
          renderCaseMarkup(item),
          item.name + " — Case Preview",
          closeFn
        );
      });
    });

    panel.querySelectorAll("[data-proto-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-proto-copy");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(function () {
            btn.textContent = "Copied " + val;
            window.setTimeout(function () {
              btn.textContent = "Copy email";
            }, 2200);
          });
        } else {
          btn.textContent = val;
        }
      });
    });
  }

  function syncHeaderClearance(overlayEl) {
    var headerBar = document.querySelector("[data-header-bar]");
    if (headerBar && overlayEl) {
      var h = Math.ceil(headerBar.getBoundingClientRect().height || headerBar.offsetHeight || 72);
      overlayEl.style.setProperty("--proto-header-h", h + "px");
    }
  }

  function mountMarkup(overlayEl, html, ariaLabel, closeFn) {
    clearPanel(overlayEl);
    syncHeaderClearance(overlayEl);
    activeCloseFn = closeFn;
    overlayEl.setAttribute("aria-label", ariaLabel || "Preview");

    var panel = document.createElement("div");
    panel.className = "proto-panel";
    panel.setAttribute("tabindex", "-1");
    panel.innerHTML = html;
    overlayEl.appendChild(panel);
    activePanel = panel;

    wirePanelInteractions(panel, overlayEl, closeFn);

    requestAnimationFrame(function () {
      panel.classList.add("is-visible");
      var closeBtn = panel.querySelector("[data-proto-close]");
      if (closeBtn) {
        try {
          closeBtn.focus({ preventScroll: true });
        } catch (e) {}
      }
    });
  }

  function mountCase(overlayEl, href, tone, closeFn) {
    lastFocusedEl = document.activeElement;
    var route = extractRoute(href);
    var slug = extractCaseSlug(href);

    if (slug && CASES[slug]) {
      var item = CASES[slug];
      overlayEl.style.setProperty("--case-tone", tone || item.tone);
      mountMarkup(
        overlayEl,
        renderCaseMarkup(item),
        item.name + " — Case Preview",
        closeFn
      );
      return;
    }

    if (route === "about" || route === "contact") {
      overlayEl.style.setProperty("--case-tone", tone || "#1c1917");
      mountMarkup(
        overlayEl,
        renderSubpageMarkup(route),
        route + " — Preview",
        closeFn
      );
      return;
    }

    if (typeof closeFn === "function") closeFn();
  }

  function openSubpage(route, triggerEl, event) {
    if (window.MZ && window.MZ.menu) {
      window.MZ.menu.close();
    }
    if (route === getCurrentPage()) {
      scrollToSection(null);
      return;
    }
    if (window.MZ && window.MZ.caseOverlay) {
      var tone = "#1c1917";
      var pt =
        event && event.detail > 0
          ? { x: event.clientX, y: event.clientY }
          : {};
      if (window.MZ.caseOverlay.isOpen()) {
        var overlayEl = document.querySelector("[data-case]");
        overlayEl.style.setProperty("--case-tone", tone);
        mountMarkup(
          overlayEl,
          renderSubpageMarkup(route),
          route + " — Preview",
          activeCloseFn
        );
      } else {
        window.MZ.caseOverlay.open("/" + route + "/", tone, triggerEl, pt);
      }
    }
  }

  function handleLink(event, href) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return false;
    }
    var route = extractRoute(href);
    if (!route) return false;

    var currentPage = getCurrentPage();

    // Allow real local navigation across all four pages (Home, Work, About, Contact)
    if (
      (route === "home" ||
        route === "work" ||
        route === "about" ||
        route === "contact") &&
      route !== currentPage
    ) {
      return false;
    }

    event.preventDefault();
    event.stopPropagation();

    var linkEl =
      event.target && event.target.closest ? event.target.closest("a") : null;

    if (route === currentPage) {
      scrollToSection(null);
      return true;
    }

    if (route.indexOf("case:") === 0) {
      var slug = route.slice(5);
      var item = CASES[slug];
      if (item && window.MZ && window.MZ.caseOverlay) {
        var pt =
          event.detail > 0 ? { x: event.clientX, y: event.clientY } : {};
        window.MZ.caseOverlay.open(
          "/work/" + slug + "/",
          item.tone,
          linkEl,
          pt
        );
      }
      return true;
    }

    openSubpage(route, linkEl, event);
    return true;
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && activePanel) {
      e.preventDefault();
      closePreview();
    }
  });

  // Intercept case links & same-page top links cleanly at capture phase
  document.addEventListener(
    "click",
    function (e) {
      var link =
        e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!link) return;
      // Let native case-links handler run for [data-work-card], [data-slot], and [data-case-link]
      if (
        link.hasAttribute("data-work-card") ||
        link.hasAttribute("data-slot") ||
        link.hasAttribute("data-case-link")
      ) {
        return;
      }
      var href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      handleLink(e, href);
    },
    true
  );

  // Close open case preview if user clicks the Menu toggle in header
  document.addEventListener(
    "click",
    function (e) {
      if (
        activePanel &&
        e.target &&
        e.target.closest &&
        e.target.closest("[data-underlay-nav-toggle]")
      ) {
        closePreview();
      }
    },
    true
  );

  window.addEventListener("resize", function () {
    var overlayEl = document.querySelector("[data-case]");
    if (activePanel && overlayEl) {
      syncHeaderClearance(overlayEl);
    }
  });

  function openHashCaseIfNeeded() {
    var slug = extractCaseSlug(window.location.hash);
    if (!slug || !CASES[slug]) return;
    var item = CASES[slug];
    var tryOpen = function (attempts) {
      if (window.MZ && window.MZ.caseOverlay) {
        window.MZ.caseOverlay.open(SITE_ROOT + "work/" + slug + "/index.html", item.tone, null, {});
        return;
      }
      if (attempts > 0) {
        window.setTimeout(function () {
          tryOpen(attempts - 1);
        }, 60);
      }
    };
    tryOpen(20);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", openHashCaseIfNeeded);
  } else {
    openHashCaseIfNeeded();
  }

  window.MZ_PROTOTYPE_PREVIEW = {
    mountCase: mountCase,
    openSubpage: openSubpage,
    handleLink: handleLink,
    close: closePreview
  };
})();
