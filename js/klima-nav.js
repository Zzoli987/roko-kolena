(function () {
  var item = document.querySelector(".nav-klima");
  if (!item) return;
  var trigger = item.querySelector(":scope > a");
  var drop = item.querySelector(".klima-drop");
  if (!trigger || !drop) return;

  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var phone = window.matchMedia("(max-width: 720px)");

  function setOpen(open) {
    item.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function close() { setOpen(false); }

  trigger.addEventListener("click", function (event) {
    if (phone.matches || fine.matches) return;
    if (item.classList.contains("is-open")) return;
    event.preventDefault();
    setOpen(true);
  });

  document.addEventListener("click", function (event) {
    if (!item.contains(event.target)) close();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") close();
  });

  item.addEventListener("mouseenter", function () {
    if (fine.matches && !phone.matches) setOpen(true);
  });

  item.addEventListener("mouseleave", function () {
    if (fine.matches && !phone.matches) close();
  });

  item.addEventListener("focusin", function () {
    if (!phone.matches) setOpen(true);
  });

  item.addEventListener("focusout", function (event) {
    if (!item.contains(event.relatedTarget)) close();
  });

  Array.prototype.forEach.call(drop.querySelectorAll("a"), function (a) {
    a.addEventListener("click", function () {
      close();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var nav = document.querySelector(".nav");
      var toggle = document.querySelector(".nav-toggle");
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
    });
  });
})();
