(function () {
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var topBtn = document.getElementById("to-top");
  var ring = document.querySelector(".ring-value");
  var subLinks = Array.prototype.slice.call(document.querySelectorAll(".klima-subnav a"));
  var sections = subLinks
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);

  function onScroll() {
    if (nav) nav.classList.toggle("is-stuck", window.scrollY > 8);
    var mark = window.scrollY + 150;
    var current = null;
    sections.forEach(function (section) {
      if (section.offsetTop <= mark) current = section;
    });
    subLinks.forEach(function (a) {
      a.classList.toggle("is-current", current && a.getAttribute("href") === "#" + current.id);
    });
    if (!topBtn) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (ring) ring.style.strokeDashoffset = String(100 * (1 - p));
    topBtn.classList.toggle("is-on", window.scrollY > 360);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Zavrieť" : "Menu";
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".nav-links a"), function (a) {
    a.addEventListener("click", function () {
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
    });
  });

  if (topBtn) {
    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  var dialog = document.getElementById("sukromie");
  var openPrivacy = document.getElementById("open-privacy-2");
  if (dialog && openPrivacy) {
    openPrivacy.addEventListener("click", function () { dialog.showModal(); });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
