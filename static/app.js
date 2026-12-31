/* Minimal, dependency-free interactions for the personal academic site. */
(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "zz-theme";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var toggle = document.getElementById("theme-toggle");

  function readStored() {
    try {
      var v = window.localStorage.getItem(STORAGE_KEY);
      return v === "dark" || v === "light" ? v : null;
    } catch (e) {
      return null;
    }
  }

  function effectiveTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return mq && mq.matches ? "dark" : "light";
  }

  function syncThemeUI(theme) {
    if (!toggle) return;
    var dark = theme === "dark";
    toggle.setAttribute("aria-pressed", dark ? "true" : "false");
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    toggle.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  syncThemeUI(effectiveTheme());

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = effectiveTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      syncThemeUI(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (e) { /* private mode — keep the in-page choice only */ }
    });
  }

  if (mq) {
    var onSystemChange = function () {
      if (!readStored()) {
        root.removeAttribute("data-theme");
        syncThemeUI(effectiveTheme());
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  /* Scroll reveal — progressive enhancement, skipped for reduced motion. */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".ae-reveal"));
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reveals.length) {
    if (reduced || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var revealIO = new IntersectionObserver(function (entries, io) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
      reveals.forEach(function (el) { revealIO.observe(el); });
    }
  }

  /* Scroll-spy for in-page navigation (rail links and the segmented subnav). */
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('[data-spy] a[href^="#"]'));
  if (spyLinks.length) {
    var sections = [];
    spyLinks.forEach(function (a) {
      var sec = document.getElementById(a.getAttribute("href").slice(1));
      if (sec && sections.indexOf(sec) === -1) sections.push(sec);
    });
    var setActive = function (id) {
      spyLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var updateSpy = function () {
      if (!sections.length) return;
      var line = window.innerHeight * 0.3;
      var current = sections[0].id;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= line) current = sections[i].id;
      }
      if (window.scrollY < 48) current = sections[0].id;
      var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = sections[sections.length - 1].id;
      setActive(current);
    };
    var spyTicking = false;
    var onSpyScroll = function () {
      if (spyTicking) return;
      spyTicking = true;
      window.requestAnimationFrame(function () {
        spyTicking = false;
        updateSpy();
      });
    };
    window.addEventListener("scroll", onSpyScroll, { passive: true });
    window.addEventListener("resize", onSpyScroll);
    updateSpy();
  }

  /* Copy-to-clipboard buttons (BibTeX blocks). */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
    var idleLabel = btn.getAttribute("data-label") || btn.textContent;
    btn.addEventListener("click", function () {
      var sel = btn.getAttribute("data-copy");
      var target = sel ? document.querySelector(sel) : null;
      var text = target ? target.textContent : "";
      copyText(text).then(function (ok) {
        btn.textContent = ok ? "Copied" : "Press Ctrl+C";
        btn.classList.toggle("is-copied", ok);
        window.clearTimeout(btn._copyTimer);
        btn._copyTimer = window.setTimeout(function () {
          btn.textContent = idleLabel;
          btn.classList.remove("is-copied");
        }, 1800);
      });
    });
  });

  /* Print / Save as PDF button (CV page). */
  Array.prototype.forEach.call(document.querySelectorAll("[data-print]"), function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });
})();
