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

  var toggles = document.querySelectorAll('.theme-toggle');
  for (var t = 0; t < toggles.length; t++) {
    toggles[t].addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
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
