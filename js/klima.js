(function () {
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var topBtn = document.getElementById("to-top");
  var ring = document.querySelector(".ring-value");
  var subLinks = Array.prototype.slice.call(document.querySelectorAll(".klima-drop a")).filter(function (a) {
    return (a.getAttribute("href") || "").charAt(0) === "#";
  });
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
  function openPrivacyDialog() {
    if (dialog) dialog.showModal();
  }
  ["open-privacy", "open-privacy-2"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", openPrivacyDialog);
  });

  var hero = document.querySelector(".klima-hero");
  var lede = document.getElementById("klima-hero-lede");
  var seasonBtns = Array.prototype.slice.call(document.querySelectorAll(".klima-season button"));
  var seasonImgs = Array.prototype.slice.call(document.querySelectorAll("[data-season-img]"));
  var seasonCopy = {
    leto: "V lete ochladí miestnosť rýchlo a pokojne. Navrhneme, namontujeme a servisujeme klimatizáciu pre byt, dom, kanceláriu aj prevádzku.",
    zima: "V zime vie klimatizácia prikúriť, keď je vonku ešte chladno. Rovnaká jednotka, iná sezóna — stále jeden servisný partner."
  };

  function setSeason(id) {
    if (hero) hero.setAttribute("data-season", id);
    seasonBtns.forEach(function (btn) {
      btn.setAttribute("aria-selected", btn.getAttribute("data-season") === id ? "true" : "false");
    });
    seasonImgs.forEach(function (img) {
      img.classList.toggle("is-on", img.getAttribute("data-season-img") === id);
    });
    if (lede && seasonCopy[id]) lede.textContent = seasonCopy[id];
  }

  var seasonTimer = null;

  function startSeasonTimer() {
    if (reduce || seasonBtns.length < 2) return;
    window.clearInterval(seasonTimer);
    seasonTimer = window.setInterval(function () {
      var current = hero ? hero.getAttribute("data-season") : "leto";
      setSeason(current === "leto" ? "zima" : "leto");
    }, 5000);
  }

  seasonBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSeason(btn.getAttribute("data-season"));
      startSeasonTimer();
    });
  });

  startSeasonTimer();

  Array.prototype.forEach.call(document.querySelectorAll(".klima-card"), function (card) {
    card.addEventListener("click", function () {
      var open = card.getAttribute("aria-expanded") === "true";
      Array.prototype.forEach.call(document.querySelectorAll(".klima-card"), function (other) {
        other.setAttribute("aria-expanded", "false");
        other.classList.remove("is-open");
      });
      if (!open) {
        card.setAttribute("aria-expanded", "true");
        card.classList.add("is-open");
      }
    });
  });

  var steps = document.querySelector(".klima-service-board") || document.querySelector(".klima-service-list");
  if (steps) {
    var stepLists = Array.prototype.slice.call(document.querySelectorAll(".klima-service-list"));
    var stepItems = Array.prototype.slice.call(steps.querySelectorAll("li"));
    function showSteps() {
      stepLists.forEach(function (list) { list.classList.add("is-static", "is-ready"); });
      stepItems.forEach(function (item) { item.classList.add("is-in"); });
    }
    if (reduce || !("IntersectionObserver" in window)) {
      showSteps();
    } else {
      var stepWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          stepWatch.disconnect();
          stepLists.forEach(function (list) { list.classList.add("is-ready"); });
          stepItems.forEach(function (item, index) {
            window.setTimeout(function () {
              item.classList.add("is-in");
            }, 160 + index * 420);
          });
        });
      }, { threshold: 0.4 });
      stepWatch.observe(steps);
    }

    stepItems.forEach(function (item) {
      item.addEventListener("click", function () {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        var on = item.classList.contains("is-hot");
        stepItems.forEach(function (other) { other.classList.remove("is-hot"); });
        if (!on) item.classList.add("is-hot");
      });
    });
  }

  var flow = document.getElementById("klima-flow");
  if (flow) {
    var flowTabs = Array.prototype.slice.call(flow.querySelectorAll('[role="tab"]'));
    var flowImgs = Array.prototype.slice.call(flow.querySelectorAll("[data-flow-img]"));
    var flowPanel = document.getElementById("flow-panel");
    var flowKicker = document.getElementById("flow-kicker");
    var flowTitle = document.getElementById("flow-title");
    var flowText = document.getElementById("flow-text");
    var flowCopy = [
      ["01", "Dopyt a priestor", "Napíšete alebo zavoláte, kde má klíma fungovať. Podľa toho navrhneme obhliadku alebo predbežné odporúčanie."],
      ["02", "Návrh na mieru", "Podľa počtu miestností, výkonu a trasy montáže pripravíme konkrétne riešenie pre Váš priestor."],
      ["03", "Montáž a upratanie", "Osadíme jednotky, prepojíme rozvody, skontrolujeme chod a po sebe upraceme."],
      ["04", "Zaškolenie a servis", "Ukážeme, ako zariadenie používať a kedy čistiť filter. Neskôr vieme prísť na údržbu alebo opravu."]
    ];
    var flowIndex = 0;
    var flowTimers = [];
    var flowTouched = false;

    function clearFlowTimers() {
      flowTimers.forEach(function (id) { window.clearTimeout(id); });
      flowTimers = [];
    }

    function setFlow(index, focusTab) {
      flowIndex = index;
      flowTabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
      flowImgs.forEach(function (img) {
        img.classList.toggle("is-on", img.getAttribute("data-flow-img") === String(index));
      });
      var copy = flowCopy[index];
      if (flowKicker) flowKicker.textContent = copy[0];
      if (flowTitle) flowTitle.textContent = copy[1];
      if (flowText) flowText.textContent = copy[2];
      if (flowPanel) flowPanel.setAttribute("aria-labelledby", flowTabs[index].id);
      flow.style.setProperty("--flow-scale", String(index / Math.max(1, flowTabs.length - 1)));
      if (focusTab) flowTabs[index].focus();
    }

    function revealFlowTabs() {
      flowTabs.forEach(function (tab) { tab.classList.add("is-in"); });
    }

    function stopFlowTour() {
      flowTouched = true;
      clearFlowTimers();
      revealFlowTabs();
    }

    flowTabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        stopFlowTour();
        setFlow(index, false);
        if (window.matchMedia("(max-width: 980px)").matches && flowPanel) {
          flowPanel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        }
      });
      tab.addEventListener("mouseenter", function () {
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        stopFlowTour();
        setFlow(index, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % flowTabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + flowTabs.length) % flowTabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = flowTabs.length - 1;
        else return;
        event.preventDefault();
        stopFlowTour();
        setFlow(next, true);
      });
    });

    function showFlow() {
      flow.classList.add("is-static", "is-ready");
      flowTabs.forEach(function (tab) { tab.classList.add("is-in"); });
      setFlow(0, false);
    }

    if (reduce || !("IntersectionObserver" in window)) {
      showFlow();
    } else {
      flow.classList.add("is-armed");
      var flowWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          flowWatch.disconnect();
          flow.classList.add("is-ready");
          flowTabs.forEach(function (tab, index) {
            flowTimers.push(window.setTimeout(function () {
              if (flowTouched) return;
              tab.classList.add("is-in");
              setFlow(index, false);
            }, 180 + index * 700));
          });
          flowTimers.push(window.setTimeout(function () {
            if (!flowTouched) setFlow(0, false);
          }, 180 + flowTabs.length * 700 + 500));
        });
      }, { threshold: 0.35 });
      flowWatch.observe(flow);
    }
  }

  var prepToggle = document.querySelector(".klima-prep-toggle");
  var prepBody = document.getElementById("klima-prep-body");
  if (prepToggle && prepBody) {
    prepToggle.addEventListener("click", function () {
      var open = prepToggle.getAttribute("aria-expanded") === "true";
      prepToggle.setAttribute("aria-expanded", open ? "false" : "true");
      prepBody.hidden = open;
    });
  }

  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.16 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  var klimaForm = document.getElementById("klima-sprava");
  if (klimaForm) {
    var klimaName = document.getElementById("klima-name");
    var klimaEmail = document.getElementById("klima-email");
    var klimaMessage = document.getElementById("klima-message");
    var klimaGdpr = document.getElementById("klima-gdpr");
    var klimaCompany = document.getElementById("klima-company");
    var klimaStatus = document.getElementById("klima-form-status");
    var klimaSend = klimaForm.querySelector(".send");

    function setKlimaErr(id, input, text) {
      var node = document.getElementById(id);
      if (node) node.textContent = text;
      if (!input) return;
      if (text) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }

    function setKlimaStatus(text, kind) {
      klimaStatus.textContent = text;
      klimaStatus.classList.remove("is-ok", "is-bad", "is-wait");
      if (kind) klimaStatus.classList.add(kind);
    }

    klimaForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var ok = true;
      var name = klimaName.value.trim();
      var mail = klimaEmail.value.trim();
      var text = klimaMessage.value.trim();

      if (name.length < 2) {
        setKlimaErr("klima-err-name", klimaName, "Napíšte meno.");
        ok = false;
      } else setKlimaErr("klima-err-name", klimaName, "");

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        setKlimaErr("klima-err-email", klimaEmail, "Napíšte platný e-mail.");
        ok = false;
      } else setKlimaErr("klima-err-email", klimaEmail, "");

      if (text.length < 2) {
        setKlimaErr("klima-err-message", klimaMessage, "Správa je prázdna.");
        ok = false;
      } else setKlimaErr("klima-err-message", klimaMessage, "");

      if (!klimaGdpr.checked) {
        setKlimaErr("klima-err-gdpr", klimaGdpr, "Pred odoslaním potrebujeme súhlas.");
        ok = false;
      } else setKlimaErr("klima-err-gdpr", klimaGdpr, "");

      if (!ok) {
        setKlimaStatus("", "");
        return;
      }

      setKlimaStatus("Odosielame…", "is-wait");
      if (klimaSend) klimaSend.disabled = true;

      fetch("send.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: name,
          email: mail,
          message: text,
          gdpr: true,
          company: klimaCompany ? klimaCompany.value : "",
          source: "klimatizacia"
        }),
        credentials: "same-origin"
      }).then(function (res) {
        return res.json().catch(function () { return { ok: false }; }).then(function (data) {
          return { res: res, data: data };
        });
      }).then(function (out) {
        if (out.res.ok && out.data && out.data.ok) {
          klimaForm.reset();
          setKlimaStatus("Ďakujeme. Správa bola odoslaná na roko@roko-tt.sk.", "is-ok");
          return;
        }
        setKlimaStatus("Správa sa nepodarilo odoslať. Skúste to znova.", "is-bad");
      }).catch(function () {
        setKlimaStatus("Správa sa nepodarilo odoslať. Skúste to znova.", "is-bad");
      }).finally(function () {
        if (klimaSend) klimaSend.disabled = false;
      });
    });
  }

  var unit = document.getElementById("klima-unit");
  var service = document.querySelector(".klima-service");
  var thawTimer = 0;
  if (unit) {
    unit.addEventListener("click", function () {
      var on = unit.getAttribute("aria-pressed") !== "true";
      unit.classList.toggle("is-on", on);
      unit.setAttribute("aria-pressed", on ? "true" : "false");
      unit.setAttribute("aria-label", on ? "Vypnúť klimatizáciu" : "Zapnúť klimatizáciu");
      if (!service) return;
      window.clearTimeout(thawTimer);
      if (on) {
        service.classList.remove("is-thawing");
        service.classList.add("is-cooling");
      } else {
        service.classList.remove("is-cooling");
        service.classList.add("is-thawing");
        thawTimer = window.setTimeout(function () {
          service.classList.remove("is-thawing");
        }, reduce ? 0 : 1100);
      }
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
