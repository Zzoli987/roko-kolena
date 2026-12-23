(function () {
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("menu");
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var PROFILE_P = 0.9;
  var sections = links
    .map(function (a) {
      var href = a.getAttribute("href") || "";
      if (href.charAt(0) !== "#") return null;
      if (href === "#profil") return null;
      return document.querySelector(href);
    })
    .filter(Boolean);
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".svc[data-svc]"));
  var stages = Array.prototype.slice.call(document.querySelectorAll(".stage"));
  var live = document.getElementById("svc-live");
  var run = document.querySelector(".tap-run");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var narrow = window.matchMedia("(max-width: 860px)");
  var phone = window.matchMedia("(max-width: 720px)");

  function onScroll() {
    nav.classList.toggle("is-stuck", window.scrollY > 8);
    var mark = window.scrollY + 140;
    var currentId = null;
    var p = 0;
    if (run) {
      var totalP = run.offsetHeight - window.innerHeight;
      if (totalP > 0) {
        p = Math.min(1, Math.max(0, (-run.getBoundingClientRect().top) / totalP));
      }
    }
    if (run && p >= 0.18 && p <= 0.96) {
      currentId = "profil";
    } else {
      sections.forEach(function (section) {
        if (section.offsetTop <= mark) currentId = section.id;
      });
    }
    links.forEach(function (a) {
      var href = a.getAttribute("href") || "";
      a.classList.toggle("is-current", currentId && href === "#" + currentId);
    });
    tapFromScroll();
    updateTop();
  }

  var topBtn = document.getElementById("to-top");
  var ring = document.querySelector(".ring-value");

  function updateTop() {
    if (!topBtn) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (ring) ring.style.strokeDashoffset = String(100 * (1 - p));
    topBtn.classList.toggle("is-on", window.scrollY > 360);
  }

  if (topBtn) {
    topBtn.addEventListener("click", function () {
      stopPlay();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  function clamp01(n) { return Math.min(1, Math.max(0, n)); }
  function smooth(n) { n = clamp01(n); return n * n * (3 - 2 * n); }

  var pour = document.getElementById("pour");
  var film = document.getElementById("pour-film");
  var poster = document.querySelector(".pour-poster");
  var COUNT = 361;
  var bitmaps = new Array(COUNT);
  var blobs = new Array(COUNT);
  var state = new Array(COUNT);
  var queue = [];
  var inflight = 0;
  var target = 0;
  var painted = -1;
  var ctx = null;
  var scrollDir = 1;

  function frameSrc(i) {
    var n = String(i + 1);
    while (n.length < 4) n = "0" + n;
    return "frames/frame_" + n + ".webp";
  }

  function pump() {
    var max = playing ? (narrow.matches ? 5 : 6) : (phone.matches ? 5 : (narrow.matches ? 4 : 5));
    while (inflight < max && queue.length) {
      var best = 0;
      var bestD = 1e9;
      for (var q = 0; q < queue.length; q++) {
        var d = Math.abs(queue[q] - target);
        if (d < bestD) { bestD = d; best = q; }
      }
      loadFrame(queue.splice(best, 1)[0]);
    }
  }

  function want(i) {
    if (i < 0 || i >= COUNT) return;
    if (state[i] === "ready" || state[i] === "queued") return;
    if (state[i] === "loading" || state[i] === "drop") {
      state[i] = "loading";
      return;
    }
    state[i] = "queued";
    queue.push(i);
    pump();
  }

  function keepFrame(i) {
    return painted < 0 || i === target || Math.abs(i - target) < Math.abs(painted - target);
  }

  function storeFrame(i, img) {
    inflight--;
    if (state[i] !== "loading") {
      if (img && img.close) img.close();
      state[i] = null;
      pump();
      return;
    }
    bitmaps[i] = img;
    state[i] = "ready";
    if (!playing && keepFrame(i)) drawNearest();
    pump();
  }

  function fetchBlob(i) {
    if (blobs[i]) return Promise.resolve(blobs[i]);
    return fetch(frameSrc(i)).then(function (res) {
      if (!res.ok) throw new Error("frame");
      return res.blob();
    }).then(function (blob) {
      blobs[i] = blob;
      return blob;
    });
  }

  function warmBlobs() {
    var order = [];
    for (var n = 0; n < COUNT; n++) order.push(n);
    order.sort(function (a, b) { return Math.abs(a - target) - Math.abs(b - target); });
    var active = 0;
    function nextBlob() {
      while (active < 3 && order.length) {
        var i = order.shift();
        if (blobs[i]) continue;
        active++;
        fetchBlob(i).then(function () {
          active--;
          nextBlob();
        }).catch(function () {
          active--;
          nextBlob();
        });
      }
    }
    nextBlob();
  }

  function loadFrame(i) {
    inflight++;
    state[i] = "loading";
    if (typeof createImageBitmap === "function") {
      fetchBlob(i)
        .then(function (blob) { return createImageBitmap(blob); })
        .then(function (bmp) { storeFrame(i, bmp); })
        .catch(function () {
          inflight--;
          state[i] = null;
          pump();
        });
      return;
    }
    var img = new Image();
    img.decoding = "async";
    img.onload = function () { storeFrame(i, img); };
    img.onerror = function () {
      inflight--;
      state[i] = null;
      pump();
    };
    img.src = frameSrc(i);
  }

  function resizePour() {
    if (!pour) return;
    var rect = pour.getBoundingClientRect();
    var dpr = (playing || narrow.matches) ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));
    if (pour.width !== w || pour.height !== h) {
      pour.width = w;
      pour.height = h;
      painted = -1;
      drawNearest();
    }
  }

  function draw(i) {
    var img = bitmaps[i];
    if (!ctx || !img || !pour.width || !pour.height) return false;
    if (painted === i) return true;
    var w = pour.width;
    var h = pour.height;
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    var ir = iw / ih;
    var cr = w / h;
    var sx = 0;
    var sy = 0;
    var sw = iw;
    var sh = ih;
    if (ir > cr) {
      sw = sh * cr;
      sx = (iw - sw) / 2;
    } else {
      sh = sw / cr;
      sy = (ih - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    painted = i;
    pour.classList.add("is-on");
    return true;
  }

  function drawNearest() {
    if (draw(target)) return;
    if (playing) {
      var behind = -1;
      for (var d = 1; d <= 8 && target - d >= 0; d++) {
        if (bitmaps[target - d]) { behind = target - d; break; }
      }
      if (behind >= 0) draw(behind);
      else if (painted >= 0 && painted <= target) draw(painted);
      return;
    }
    if (painted >= 0) {
      var step = target >= painted ? 1 : -1;
      var cursor = painted;
      var advanced = false;
      while (cursor !== target) {
        cursor += step;
        if (bitmaps[cursor]) {
          draw(cursor);
          advanced = true;
        } else break;
      }
      if (advanced || painted >= 0) return;
    }
    var span = narrow.matches ? 40 : 24;
    for (var d = 1; d <= span; d++) {
      if (draw(target - d)) return;
      if (draw(target + d)) return;
    }
    if (painted >= 0) draw(painted);
  }

  function releaseAround(from, to, keys) {
    for (var i = 0; i < COUNT; i++) {
      var keep = (i >= from && i <= to) || keys[i] || i === painted || i === target;
      if (keep) continue;
      if (state[i] === "queued") state[i] = null;
      else if (state[i] === "ready") {
        if (bitmaps[i] && bitmaps[i].close) bitmaps[i].close();
        bitmaps[i] = null;
        state[i] = null;
      } else if (state[i] === "loading") state[i] = "drop";
    }
    queue = queue.filter(function (i) { return state[i] === "queued"; });
  }

  function playStride() {
    if (playing) return phone.matches ? 2 : (narrow.matches ? 3 : 2);
    return phone.matches ? 1 : (narrow.matches ? 2 : 1);
  }

  function plan(index) {
    target = index;
    var stride = playStride();
    var behindN = playing ? 4 : (scrollDir < 0 ? 16 : 6);
    var aheadN = playing ? (narrow.matches ? 18 : 24) : (scrollDir < 0 ? 8 : (phone.matches ? 18 : 12));
    var keys = {};
    var from = Math.max(0, index - behindN * stride);
    var to = Math.min(COUNT - 1, index + aheadN * stride);
    for (var i = from; i <= to; i += stride) want(i);
    want(index);
    if (!playing) {
      var keyStep = phone.matches ? 12 : (narrow.matches ? 18 : 18);
      if (!narrow.matches || phone.matches) {
        for (var k = 0; k < COUNT; k += keyStep) {
          keys[k] = true;
          want(k);
        }
      }
      keys[0] = true;
      keys[COUNT - 1] = true;
      want(0);
      want(COUNT - 1);
    }
    keys[index] = true;
    releaseAround(from, to, keys);
    drawNearest();
  }

  if (pour && !reduce) {
    ctx = pour.getContext("2d", { alpha: false });
    ctx.imageSmoothingEnabled = !phone.matches;
    ctx.imageSmoothingQuality = phone.matches ? "low" : "high";
    resizePour();
    plan(0);
    warmBlobs();
    window.addEventListener("resize", resizePour);
  }

  var story = document.querySelector(".story");
  var finale = document.querySelector(".finale");
  var storyId = document.querySelector(".story-id");
  var storyLabel = document.querySelector(".story-label");
  var storyCols = Array.prototype.slice.call(document.querySelectorAll(".story-col"));
  var storyNotes = Array.prototype.slice.call(document.querySelectorAll(".story-acts li"));

  function closeScene(p) {
    if (story) story.style.opacity = "1";
    if (!finale) return;
    var fin = smooth((p - 0.82) / 0.1);
    finale.style.opacity = fin.toFixed(3);
    finale.style.transform = "translateY(" + ((1 - fin) * 16).toFixed(1) + "px)";
  }

  var gatherShift = -1;
  window.addEventListener("resize", function () { gatherShift = -1; });

  function measureGather() {
    if (!story || storyCols.length < 2) return;
    gatherShift = Math.max(0, (story.clientWidth - storyCols[0].offsetWidth - storyCols[1].offsetWidth - 18) / 2);
  }

  function gatherStory(p) {
    if (!story || storyCols.length < 2 || gatherShift < 0) return;
    var t = smooth((p - 0.58) / 0.16);
    var left = storyCols[0];
    var right = storyCols[1];
    var shift = gatherShift;
    var drop = (window.innerHeight <= 900 ? 0 : window.innerHeight * 0.045) * t;
    var rightActs = right.querySelector(".story-acts") || right;
    var vCenter = Math.max(0, (left.offsetHeight - rightActs.offsetHeight) / 2) * t;
    left.style.transform = "translate(" + (shift * t).toFixed(1) + "px," + drop.toFixed(1) + "px)";
    right.style.transform = "translate(" + (-shift * t).toFixed(1) + "px," + (drop + vCenter).toFixed(1) + "px)";
  }

  function showStory(p) {
    if (!storyId) return;
    var idIn = smooth((p - 0.12) / 0.06);
    storyId.style.opacity = idIn.toFixed(3);
    storyId.style.transform = "translateY(" + ((1 - idIn) * 14).toFixed(1) + "px)";
    var labelIn = smooth((p - 0.22) / 0.05);
    if (storyLabel) storyLabel.style.opacity = labelIn.toFixed(3);
    var step = storyNotes.length ? 0.34 / storyNotes.length : 1;
    for (var i = 0; i < storyNotes.length; i++) {
      var v = smooth((p - (0.26 + step * i)) / 0.04);
      storyNotes[i].style.opacity = v.toFixed(3);
      storyNotes[i].style.pointerEvents = v > 0.6 ? "auto" : "none";
      storyNotes[i].style.setProperty("--in", ((1 - v) * 12).toFixed(1) + "px");
    }
    gatherStory(p);
    closeScene(p);
  }

  var actions = document.querySelector(".tap-actions");

  function applyTap(p) {
    if (!run) return;
    if (gatherShift < 0) measureGather();
    run.style.setProperty("--copy", (1 - smooth((p - 0.02) / 0.16)).toFixed(3));
    if (actions) {
      var shown = playing ? 1 : 1 - smooth((p - 0.02) / 0.16);
      if (p > 0.9) shown = Math.min(shown, 1 - smooth((p - 0.9) / 0.08));
      actions.style.opacity = shown.toFixed(3);
      actions.style.pointerEvents = shown < 0.05 ? "none" : "auto";
    }
    showStory(p);
    if (!pour || reduce || !ctx) return;
    var stride = playStride();
    var slots = Math.floor((COUNT - 1) / stride);
    var index = Math.round(clamp01(p) * slots) * stride;
    if (index !== target || !bitmaps[index]) plan(index);
  }

  var scrubRaf = 0;
  var shownP = 0;
  var lastScrubY = 0;
  function readTapProgress() {
    var total = run.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    var passed = Math.min(Math.max(-run.getBoundingClientRect().top, 0), total);
    return passed / total;
  }
  function scrubLoop() {
    scrubRaf = 0;
    if (!run || reduce) return;
    var y = window.scrollY;
    if (y !== lastScrubY) scrollDir = y > lastScrubY ? 1 : -1;
    lastScrubY = y;
    var targetP = readTapProgress();
    if (playing || Math.abs(targetP - shownP) > 0.16) shownP = targetP;
    else shownP += (targetP - shownP) * 0.42;
    if (Math.abs(targetP - shownP) < 0.0007) shownP = targetP;
    applyTap(shownP);
    var rect = run.getBoundingClientRect();
    var active = rect.bottom > 0 && rect.top < window.innerHeight;
    if (active || shownP !== targetP) scrubRaf = requestAnimationFrame(scrubLoop);
  }
  function tapFromScroll() {
    if (!scrubRaf) scrubRaf = requestAnimationFrame(scrubLoop);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var play = document.getElementById("play-tap");
  var playing = false;
  var playRaf = 0;

  function stopPlay() {
    if (!playing) return;
    playing = false;
    if (playRaf) cancelAnimationFrame(playRaf);
    playRaf = 0;
    document.documentElement.style.scrollBehavior = "";
    if (film) film.pause();
    if (ctx) {
      ctx.imageSmoothingQuality = "high";
      resizePour();
      drawNearest();
    }
  }

  function syncFilm(p) {
    if (!film || playing || film.readyState < 1 || !film.duration) return;
    var want = clamp01(p) * film.duration;
    if (Math.abs(film.currentTime - want) < 0.07) return;
    film.classList.add("is-on");
    try { film.currentTime = want; } catch (err) {}
  }

  function playFilm() {
    var total = run.offsetHeight - window.innerHeight;
    var startY = window.scrollY;
    var endY = run.offsetTop + Math.max(total, 0);
    if (endY <= startY + 4) return;
    var distance = endY - startY;
    var startP = Math.max(0, Math.min(1, (startY - run.offsetTop) / Math.max(total, 1)));
    document.documentElement.style.scrollBehavior = "auto";
    playing = true;
    film.classList.add("is-on");
    if (film.readyState >= 1 && film.duration) {
      try { film.currentTime = startP * film.duration; } catch (err) {}
    }
    var pending = film.play();
    if (pending && pending.catch) pending.catch(function () { stopPlay(); });
    function step() {
      if (!playing) return;
      var dur = film.duration;
      if (!dur || !isFinite(dur)) {
        playRaf = requestAnimationFrame(step);
        return;
      }
      var local = (film.currentTime / dur - startP) / Math.max(0.001, 1 - startP);
      if (local < 0) local = 0;
      if (local > 1) local = 1;
      window.scrollTo(0, startY + distance * local);
      if (local < 0.998 && !film.ended) playRaf = requestAnimationFrame(step);
      else stopPlay();
    }
    playRaf = requestAnimationFrame(step);
  }

  function playTap() {
    if (!run || playing) return;
    if (reduce) {
      var next = document.getElementById("ponuka");
      if (next) next.scrollIntoView();
      return;
    }
    var total = run.offsetHeight - window.innerHeight;
    var startY = window.scrollY;
    var endY = run.offsetTop + Math.max(total, 0);
    if (endY <= startY + 4) return;
    var distance = endY - startY;
    var duration = 5000 * (distance / Math.max(total, 1));
    document.documentElement.style.scrollBehavior = "auto";
    playing = true;
    if (ctx) ctx.imageSmoothingQuality = narrow.matches ? "low" : "medium";
    resizePour();
    var stride = playStride();
    var startIndex = Math.round(Math.max(0, startY - run.offsetTop) / Math.max(total, 1) * Math.floor((COUNT - 1) / stride)) * stride;
    for (var i = startIndex; i <= Math.min(COUNT - 1, startIndex + stride * 8); i += stride) want(i);
    var elapsed = 0;
    var last = performance.now();
    function step(now) {
      if (!playing) return;
      var dt = now - last;
      last = now;
      if (dt > 40) dt = 40;
      elapsed += dt;
      var t = Math.min(1, elapsed / duration);
      window.scrollTo(0, startY + distance * t);
      if (t < 1) playRaf = requestAnimationFrame(step);
      else stopPlay();
    }
    playRaf = requestAnimationFrame(step);
  }

  function endOfTap() {
    if (!run) return 0;
    return run.offsetTop + Math.max(run.offsetHeight - window.innerHeight, 0);
  }

  function skipTap() {
    stopPlay();
    if (!run) return;
    if (reduce) {
      var next = document.getElementById("ponuka");
      if (next) next.scrollIntoView();
      return;
    }
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, endOfTap());
    document.documentElement.style.scrollBehavior = "";
  }

  if (play) play.addEventListener("click", playTap);
  var skip = document.getElementById("skip-tap");
  if (skip) skip.addEventListener("click", skipTap);
  window.addEventListener("wheel", stopPlay, { passive: true });
  window.addEventListener("touchstart", function (event) {
    if (event.target.closest && event.target.closest("#play-tap, #skip-tap")) return;
    stopPlay();
  }, { passive: true });
  window.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "PageDown" || event.key === "PageUp" || event.key === "Home" || event.key === "End" || event.key === " ") stopPlay();
  });

  var ticker = document.querySelector(".ticker");
  var track = document.querySelector(".ticker-track");
  if (ticker && track && !reduce) {
    ticker.classList.add("is-live");
    var offset = 0;
    var draggingT = false;
    var lastX = 0;
    function march() {
      if (!draggingT) offset -= 0.55;
      var half = track.scrollWidth / 2;
      if (half > 0) {
        if (offset <= -half) offset += half;
        if (offset > 0) offset -= half;
      }
      track.style.transform = "translate3d(" + offset.toFixed(2) + "px,0,0)";
      requestAnimationFrame(march);
    }
    requestAnimationFrame(march);
    ticker.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      draggingT = true;
      lastX = e.clientX;
      ticker.classList.add("is-drag");
      ticker.setPointerCapture(e.pointerId);
    });
    ticker.addEventListener("pointermove", function (e) {
      if (!draggingT) return;
      offset += e.clientX - lastX;
      lastX = e.clientX;
    });
    function endMarch() {
      draggingT = false;
      ticker.classList.remove("is-drag");
    }
    ticker.addEventListener("pointerup", endMarch);
    ticker.addEventListener("pointercancel", endMarch);
  }

  var slips = document.getElementById("slips");
  if (slips) {
    var slipDrag = null;
    slips.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      slipDrag = { x: e.clientX, left: slips.scrollLeft };
      slips.classList.add("is-drag");
      slips.setPointerCapture(e.pointerId);
    });
    slips.addEventListener("pointermove", function (e) {
      if (!slipDrag) return;
      slips.scrollLeft = slipDrag.left - (e.clientX - slipDrag.x);
    });
    function endSlips() {
      slipDrag = null;
      slips.classList.remove("is-drag");
    }
    slips.addEventListener("pointerup", endSlips);
    slips.addEventListener("pointercancel", endSlips);
    slips.addEventListener("wheel", function (e) {
      var max = slips.scrollWidth - slips.clientWidth;
      if (max <= 0 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var next = slips.scrollLeft + e.deltaY;
      if ((e.deltaY > 0 && slips.scrollLeft < max - 2) || (e.deltaY < 0 && slips.scrollLeft > 2)) {
        slips.scrollLeft = next;
        e.preventDefault();
      }
    }, { passive: false });
  }

  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Zavrieť" : "Menu";
  });

  function scrollToProfil(doSmooth) {
    if (!run) return;
    stopPlay();
    var total = Math.max(run.offsetHeight - window.innerHeight, 0);
    var y = run.offsetTop + total * PROFILE_P;
    window.scrollTo({
      top: y,
      behavior: doSmooth && !reduce ? "smooth" : "auto"
    });
    applyTap(PROFILE_P);
  }

  links.forEach(function (a) {
    a.addEventListener("click", function (event) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
      if ((a.getAttribute("href") || "") === "#profil") {
        event.preventDefault();
        if (history.pushState) history.pushState(null, "", "#profil");
        else location.hash = "profil";
        scrollToProfil(true);
      }
    });
  });

  if (location.hash === "#profil") {
    requestAnimationFrame(function () { scrollToProfil(false); });
  }
  window.addEventListener("hashchange", function () {
    if (location.hash === "#profil") scrollToProfil(true);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
      toggle.focus();
    }
  });

  function select(id) {
    tabs.forEach(function (tab) {
      var on = tab.dataset.svc === id;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    stages.forEach(function (stage) {
      var on = stage.dataset.svc === id;
      stage.classList.toggle("is-on", on);
      if (on) stage.removeAttribute("hidden");
      else stage.setAttribute("hidden", "");
    });
    var active = tabs.filter(function (tab) { return tab.dataset.svc === id; })[0];
    if (live && active) {
      live.textContent = active.querySelector(".svc-name").textContent;
    }
    if (active && list && list.scrollWidth > list.clientWidth + 8) {
      var left = active.offsetLeft - Math.max(0, (list.clientWidth - active.offsetWidth) / 2);
      list.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      if (tab.dataset.page) {
        window.location.href = tab.dataset.page;
        return;
      }
      select(tab.dataset.svc);
    });
    if (fine) {
      tab.addEventListener("mouseenter", function () { select(tab.dataset.svc); });
    }
    tab.addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = tabs[index + 1] || tabs[0];
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = tabs[index - 1] || tabs[tabs.length - 1];
      if (event.key === "Home") next = tabs[0];
      if (event.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      select(next.dataset.svc);
      next.focus();
    });
  });

  var list = document.querySelector(".svc-list");
  var hint = document.querySelector(".svc-hint");
  function setOrientation() {
    list.setAttribute("aria-orientation", narrow.matches ? "horizontal" : "vertical");
  }
  setOrientation();
  narrow.addEventListener("change", setOrientation);

  if (list && hint) {
    list.addEventListener("scroll", function () {
      hint.classList.toggle("can-back", list.scrollLeft > 16);
    }, { passive: true });
  }

  var stageBox = document.querySelector(".stages");
  var swipeMq = window.matchMedia("(max-width: 980px)");
  if (stageBox) {
    var swipeX = 0;
    var swipeY = 0;
    stageBox.addEventListener("touchstart", function (event) {
      if (!event.touches[0]) return;
      swipeX = event.touches[0].clientX;
      swipeY = event.touches[0].clientY;
    }, { passive: true });
    stageBox.addEventListener("touchend", function (event) {
      if (!swipeMq.matches || !event.changedTouches[0]) return;
      var dx = event.changedTouches[0].clientX - swipeX;
      var dy = event.changedTouches[0].clientY - swipeY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      var current = 0;
      tabs.forEach(function (tab, i) {
        if (tab.getAttribute("aria-selected") === "true") current = i;
      });
      var next = dx < 0 ? current + 1 : current - 1;
      if (next < 0 || next >= tabs.length) return;
      select(tabs[next].dataset.svc);
    }, { passive: true });
  }

  var dialog = document.getElementById("sukromie");
  function openPrivacy() { dialog.showModal(); }
  document.getElementById("open-privacy").addEventListener("click", openPrivacy);
  document.getElementById("open-privacy-2").addEventListener("click", openPrivacy);

  var form = document.getElementById("sprava");
  var email = document.getElementById("your-email");
  var message = document.getElementById("your-message");
  var gdpr = document.getElementById("gdpr");
  var status = document.getElementById("form-status");

  function setErr(id, input, text) {
    document.getElementById(id).textContent = text;
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function initRouteMap() {
    var board = document.querySelector("[data-route-map]");
    if (!board) return;
    var lines = Array.prototype.slice.call(board.querySelectorAll(".route-line"));
    var tabs = Array.prototype.slice.call(board.querySelectorAll(".route-legend button"));

    function select(id) {
      lines.forEach(function (line) {
        var on = line.getAttribute("data-route") === id;
        line.classList.remove("is-on");
        if (on) {
          void line.getBoundingClientRect();
          line.classList.add("is-on");
        }
      });
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("data-route") === id;
        tab.setAttribute("aria-selected", on ? "true" : "false");
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { select(tab.getAttribute("data-route")); });
      tab.addEventListener("mouseenter", function () {
        if (fine) select(tab.getAttribute("data-route"));
      });
    });

    if ("IntersectionObserver" in window) {
      var seen = false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || seen) return;
          seen = true;
          board.classList.add("is-ready");
          io.disconnect();
        });
      }, { threshold: 0.35 });
      io.observe(board);
    } else {
      board.classList.add("is-ready");
    }
  }

  initRouteMap();

  var sendBtn = form.querySelector(".send");
  var company = document.getElementById("your-company");

  function mailtoFallback(mail, text) {
    var body = "E-mail: " + mail + "\n\n" + text;
    window.location.href = "mailto:office@roko-tt.sk?subject=" +
      encodeURIComponent("Správa z webu ROKO") +
      "&body=" + encodeURIComponent(body);
    status.textContent = "Server momentálne neodpovedá — otvorili sme e-mailový program. Alebo napíšte priamo na office@roko-tt.sk.";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var ok = true;
    var mail = email.value.trim();
    var text = message.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setErr("err-email", email, "Napíšte platný e-mail.");
      ok = false;
    } else setErr("err-email", email, "");

    if (text.length < 2) {
      setErr("err-message", message, "Správa je prázdna.");
      ok = false;
    } else setErr("err-message", message, "");

    if (!gdpr.checked) {
      setErr("err-gdpr", gdpr, "Pred odoslaním potrebujeme súhlas.");
      ok = false;
    } else setErr("err-gdpr", gdpr, "");

    if (!ok) return;

    status.textContent = "Odosielame…";
    if (sendBtn) sendBtn.disabled = true;

    var payload = {
      email: mail,
      message: text,
      gdpr: true,
      company: company ? company.value : ""
    };

    fetch("send.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin"
    }).then(function (res) {
      return res.json().catch(function () { return { ok: false }; }).then(function (data) {
        return { res: res, data: data };
      });
    }).then(function (out) {
      if (out.res.ok && out.data && out.data.ok) {
        form.reset();
        status.textContent = "Ďakujeme. Správa bola odoslaná na office@roko-tt.sk.";
        return;
      }
      if (out.res.status === 404 || out.res.status === 405) {
        mailtoFallback(mail, text);
        return;
      }
      status.textContent = "Odoslanie zlyhalo. Skúste znova alebo napíšte na office@roko-tt.sk.";
    }).catch(function () {
      mailtoFallback(mail, text);
    }).finally(function () {
      if (sendBtn) sendBtn.disabled = false;
    });
  });
})();
