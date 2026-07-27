/* ==========================================================================
   Ashiful Haque — portfolio
   Shared behaviour for all five pages. No dependencies, no build step.

   The theme is applied earlier by the tiny inline script in each page's
   <head>, so it lands before first paint. This file only owns the toggle.
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = function () { return reduceMotion.matches; };

  /* ------------------------------------------------------------------------
     Theme toggle, persisted in localStorage
     ------------------------------------------------------------------------ */
  var THEME_KEY = 'ash-theme';
  var root = document.documentElement;

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    var next = theme === 'dark' ? 'light' : 'dark';
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-label', 'Switch to ' + next + ' mode');
    }
  }

  function storeTheme(theme) {
    try { window.localStorage.setItem(THEME_KEY, theme); } catch (e) { /* private mode */ }
  }

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* Switching theme repaints the entire page at once, which is the definition
     of a jarring change. A circle wiping out from the toggle itself gives the
     change an origin: it reads as coming from the control you just pressed.
     Falls back to the plain swap wherever the View Transitions API is absent
     or motion is reduced. */
  var toggles = document.querySelectorAll('.theme-toggle');
  for (var t = 0; t < toggles.length; t++) {
    toggles[t].addEventListener('click', function (e) {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      var commit = function () { applyTheme(next); };

      if (!document.startViewTransition || prefersReduced()) {
        commit();
        storeTheme(next);
        return;
      }

      var btn = e.currentTarget.getBoundingClientRect();
      var originX = btn.left + btn.width / 2;
      var originY = btn.top + btn.height / 2;
      // Furthest corner, so the circle always finishes covering the viewport.
      var radius = Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      );

      root.classList.add('is-theme-switching');
      var transition = document.startViewTransition(commit);

      transition.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + originX + 'px ' + originY + 'px)',
                       'circle(' + radius + 'px at ' + originX + 'px ' + originY + 'px)'] },
          { duration: 480, easing: 'cubic-bezier(.23,1,.32,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () { /* transition was skipped; the theme still applied */ });

      transition.finished.then(function () {
        root.classList.remove('is-theme-switching');
      }).catch(function () {
        root.classList.remove('is-theme-switching');
      });

      storeTheme(next);
    });
  }

  /* ------------------------------------------------------------------------
     Nav: dark glass bar once scrolled past 40px
     ------------------------------------------------------------------------ */
  var nav = document.querySelector('.nav');
  if (nav) {
    var onNavScroll = function () {
      if (window.scrollY > 40) { nav.classList.add('is-scrolled'); }
      else { nav.classList.remove('is-scrolled'); }
    };
    onNavScroll();
    window.addEventListener('scroll', onNavScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Mobile nav drawer
     ------------------------------------------------------------------------ */
  var burger = document.querySelector('.nav-burger');
  var drawer = document.getElementById('navDrawer');
  if (burger && drawer) {
    var setDrawer = function (open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { drawer.classList.add('is-open'); }
      else { drawer.classList.remove('is-open'); }
    };

    burger.addEventListener('click', function () {
      setDrawer(burger.getAttribute('aria-expanded') !== 'true');
    });

    drawer.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { setDrawer(false); }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setDrawer(false);
        burger.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 640) { setDrawer(false); }
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll — one-shot, staggered by data-rd
     ------------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) { return; }
          entry.target.classList.add('is-visible');
          ro.unobserve(entry.target);
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

      for (var r = 0; r < revealEls.length; r++) { ro.observe(revealEls[r]); }
    } else {
      for (var f = 0; f < revealEls.length; f++) { revealEls[f].classList.add('is-visible'); }
    }
  }

  /* ------------------------------------------------------------------------
     Image slots — fall back to a labelled empty slot when the file is absent
     ------------------------------------------------------------------------ */
  var slots = document.querySelectorAll('[data-slot]');
  for (var s = 0; s < slots.length; s++) {
    (function (img) {
      var markEmpty = function () {
        var box = img.closest('.shot');
        if (box) { box.classList.add('is-empty'); }
      };
      img.addEventListener('error', markEmpty);
      // Catch images that already failed before this script ran.
      if (img.complete && img.naturalWidth === 0) { markEmpty(); }
    })(slots[s]);
  }

  /* ------------------------------------------------------------------------
     Home hero: pipeline scroll feedback + cursor parallax glow
     ------------------------------------------------------------------------ */
  var pipeline = document.querySelector('.pipeline');
  if (pipeline) {
    var dots = pipeline.querySelectorAll('.pipeline-dot');
    var lines = pipeline.querySelectorAll('.pipeline-line');
    var GREY = '8C8579';
    var ACCENT = '7C2A1E';

    var mixHex = function (a, b, amount) {
      var pa = a.match(/\w\w/g).map(function (h) { return parseInt(h, 16); });
      var pb = b.match(/\w\w/g).map(function (h) { return parseInt(h, 16); });
      var out = pa.map(function (c, i) { return Math.round(c + (pb[i] - c) * amount); });
      return 'rgb(' + out.join(',') + ')';
    };

    var clamp01 = function (n) { return Math.max(0, Math.min(1, n)); };

    var onPipelineScroll = function () {
      var vh = window.innerHeight || 800;
      var progress = clamp01(window.scrollY / (vh * 0.55));
      var segs = dots.length || 4;

      for (var i = 0; i < dots.length; i++) {
        var local = clamp01((progress - i / segs) / (1 / segs));
        dots[i].style.borderColor = mixHex(GREY, ACCENT, local);
        dots[i].style.background = local > 0.98 ? '#7C2A1E' : 'var(--paper)';
      }

      for (var j = 0; j < lines.length; j++) {
        // Each line fills between its two neighbouring nodes.
        var lineLocal = clamp01((progress - (j + 0.5) / segs) / (1 / segs));
        lines[j].style.background =
          'linear-gradient(to right, #7C2A1E ' + (lineLocal * 100) + '%, var(--line-strong) ' + (lineLocal * 100) + '%)';
      }
    };

    onPipelineScroll();
    window.addEventListener('scroll', onPipelineScroll, { passive: true });
  }

  /* Hero cursor parallax.

     Two glow layers and the hero content each ease toward the pointer at a
     different rate, so they separate slightly as the cursor moves and settle
     back together when it stops. The rAF loop parks itself once everything
     has settled and restarts on the next pointer move. */
  var hero = document.querySelector('.hero');
  if (hero && !prefersReduced()) {
    var heroInner = hero.querySelector('.hero-inner');
    var REST_X = 50, REST_Y = 40;
    var target = { x: REST_X, y: REST_Y };
    var wide = { x: REST_X, y: REST_Y };
    var core = { x: REST_X, y: REST_Y };
    var frameId = null;

    var step = function (current, goal, rate) { return current + (goal - current) * rate; };

    var render = function () {
      wide.x = step(wide.x, target.x, 0.10);
      wide.y = step(wide.y, target.y, 0.10);
      core.x = step(core.x, target.x, 0.20);
      core.y = step(core.y, target.y, 0.20);

      hero.style.setProperty('--mx', wide.x.toFixed(2) + '%');
      hero.style.setProperty('--my', wide.y.toFixed(2) + '%');
      hero.style.setProperty('--cx', core.x.toFixed(2) + '%');
      hero.style.setProperty('--cy', core.y.toFixed(2) + '%');

      if (heroInner) {
        hero.style.setProperty('--px', ((REST_X - wide.x) / 50 * 6).toFixed(2) + 'px');
        hero.style.setProperty('--py', ((REST_Y - wide.y) / 40 * 4).toFixed(2) + 'px');
      }

      var settled =
        Math.abs(target.x - wide.x) < 0.05 && Math.abs(target.y - wide.y) < 0.05 &&
        Math.abs(target.x - core.x) < 0.05 && Math.abs(target.y - core.y) < 0.05;

      if (settled) { frameId = null; return; }
      frameId = window.requestAnimationFrame(render);
    };

    var wake = function () {
      if (frameId === null) { frameId = window.requestAnimationFrame(render); }
    };

    hero.addEventListener('pointermove', function (e) {
      var rect = hero.getBoundingClientRect();
      target.x = (e.clientX - rect.left) / rect.width * 100;
      target.y = (e.clientY - rect.top) / rect.height * 100;
      hero.style.setProperty('--glow-o', '1');
      wake();
    });

    var settleBack = function () {
      target.x = REST_X;
      target.y = REST_Y;
      hero.style.setProperty('--glow-o', '0');
      wake();
    };
    hero.addEventListener('pointerleave', settleBack);
    hero.addEventListener('pointercancel', settleBack);
  }

  /* ------------------------------------------------------------------------
     Magnetic primary buttons

     Only the accent CTAs, and only ~5px of pull. The transition on the button
     smooths each retarget, so it trails the cursor rather than snapping to it.
     Restricted to the primary actions so the effect stays a signal about what
     matters, not an ambient tic on every control.
     ------------------------------------------------------------------------ */
  if (!prefersReduced()) {
    var PULL = 0.28;
    var MAX_PULL = 5;
    var magnets = document.querySelectorAll('.btn-primary');

    var clampPull = function (n) { return Math.max(-MAX_PULL, Math.min(MAX_PULL, n)); };

    for (var m = 0; m < magnets.length; m++) {
      (function (btn) {
        btn.addEventListener('pointermove', function (e) {
          if (e.pointerType !== 'mouse') { return; }
          var r = btn.getBoundingClientRect();
          btn.style.setProperty('--mag-x', clampPull((e.clientX - (r.left + r.width / 2)) * PULL).toFixed(2) + 'px');
          btn.style.setProperty('--mag-y', clampPull((e.clientY - (r.top + r.height / 2)) * PULL).toFixed(2) + 'px');
        });
        var release = function () {
          btn.style.setProperty('--mag-x', '0px');
          btn.style.setProperty('--mag-y', '0px');
        };
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('blur', release);
      })(magnets[m]);
    }
  }

  /* ------------------------------------------------------------------------
     Marquee leans into scroll velocity, then settles back
     ------------------------------------------------------------------------ */
  var strip = document.querySelector('.strip');
  var stripTrack = strip ? strip.querySelector('.strip-track') : null;

  if (stripTrack) {
    /* A -50% ticker only loops seamlessly while HALF the track is at least as
       wide as the viewport. Once the animation has travelled that half there is
       nothing left to show, which appears as a gap and a visible restart. Two
       copies is not a fixed answer, it's whatever makes half the track wider
       than the window, so clone until that holds.

       Duration is derived from the resulting width so the words keep moving at
       the same speed no matter how many copies that takes. */
    var PX_PER_SECOND = 34;

    var sizeMarquee = function () {
      var first = stripTrack.querySelector('.strip-group');
      if (!first) { return; }

      // offsetWidth is layout width, so the scroll-velocity skew doesn't skew
      // the measurement too.
      var groupWidth = first.offsetWidth;
      if (!groupWidth) { return; }

      var needed = Math.ceil((window.innerWidth * 2) / groupWidth);
      if (needed % 2 === 1) { needed += 1; }   // -50% must land on a whole copy
      needed = Math.max(needed, 2);

      var count = stripTrack.children.length;
      while (count < needed) { stripTrack.appendChild(first.cloneNode(true)); count++; }
      while (count > needed) { stripTrack.removeChild(stripTrack.lastElementChild); count--; }

      stripTrack.style.animationDuration =
        ((groupWidth * (needed / 2)) / PX_PER_SECOND).toFixed(2) + 's';
    };

    sizeMarquee();

    /* Space Mono arrives after first paint and the words get wider when it
       does. Measuring only once means sizing against fallback-font widths,
       which under-counts the copies and can put the gap straight back. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(sizeMarquee);
    }

    var marqueeResizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(marqueeResizeTimer);
      marqueeResizeTimer = window.setTimeout(sizeMarquee, 150);
    });

    if (!prefersReduced()) {
      var lastY = window.scrollY;
      var settleTimer = null;
      var MAX_SKEW = 7;

      window.addEventListener('scroll', function () {
        var delta = window.scrollY - lastY;
        lastY = window.scrollY;

        // Set on the container, not each group, so cloned copies inherit it.
        strip.style.setProperty('--strip-skew',
          Math.max(-MAX_SKEW, Math.min(MAX_SKEW, delta * -0.22)).toFixed(2) + 'deg');

        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(function () {
          strip.style.setProperty('--strip-skew', '0deg');
        }, 90);
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     Project rows: accent pool follows the cursor along the row
     ------------------------------------------------------------------------ */
  var projRows = document.querySelectorAll('.proj-row');
  for (var pr = 0; pr < projRows.length; pr++) {
    (function (row) {
      row.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') { return; }
        var r = row.getBoundingClientRect();
        row.style.setProperty('--rx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      });
    })(projRows[pr]);
  }

  /* ------------------------------------------------------------------------
     Contact form

     No provider is chosen. Set data-endpoint on the <form> to a POST URL
     (Formspree, Web3Forms, a serverless function, anything that accepts
     JSON or form-encoded POST) and this submits to it. With no endpoint set
     it stays a client-side stub that validates and confirms locally.
     ------------------------------------------------------------------------ */
  var form = document.getElementById('contactForm');
  if (form) {
    var note = form.querySelector('.form-note');
    var submitBtn = form.querySelector('button[type="submit"]');

    var say = function (message, isError) {
      if (!note) { return; }
      note.textContent = message;
      if (isError) { note.classList.add('is-error'); }
      else { note.classList.remove('is-error'); }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.checkValidity()) { form.reportValidity(); return; }

      var nameField = form.querySelector('#name');
      var name = nameField ? nameField.value.trim() : '';
      var thanks = 'Thanks' + (name ? ', ' + name : '') + " — I'll be in touch soon.";
      var endpoint = form.getAttribute('data-endpoint');

      if (!endpoint) {
        say(thanks);
        form.reset();
        return;
      }

      /* Never confirm a send that cannot happen. If the provider key is still
         the placeholder, the POST would fail anyway, so say so plainly rather
         than showing a thank-you and dropping the message. */
      var unconfigured = Array.prototype.some.call(
        form.querySelectorAll('input[type="hidden"]'),
        function (input) { return /^PASTE_/.test(input.value); }
      );
      if (unconfigured) {
        say('This form is not connected yet. Please email mirashifulhaque@gmail.com directly.', true);
        if (window.console) {
          console.warn('[contact] Web3Forms access_key is still the placeholder. Messages are NOT being delivered.');
        }
        return;
      }

      var restoreLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }
      say('Sending…');

      fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      }).then(function (res) {
        // Web3Forms answers 200 with {success:false, message:"…"} on a bad key
        // or a tripped honeypot, so the status code alone isn't enough.
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.success === false) {
            throw new Error(data.message || ('Request failed: ' + res.status));
          }
          return data;
        });
      }).then(function () {
        say(thanks);
        form.reset();
      }).catch(function (err) {
        say("That didn't send. Email me directly at mirashifulhaque@gmail.com.", true);
        if (window.console) { console.error('[contact] submission failed:', err); }
      }).then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = restoreLabel;
        }
      });
    });
  }
})();
