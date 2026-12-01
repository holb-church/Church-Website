// Full-screen menu
(function () {
  var menu = document.getElementById('menu'), open = document.querySelector('[data-menu-open]');
  if (!menu || !open) return;
  var close = menu.querySelector('[data-menu-close]');
  function show(v) {
    menu.hidden = !v;
    document.body.classList.toggle('menu-open', v);
    open.setAttribute('aria-expanded', v);
    (v ? close : open).focus();
  }
  open.addEventListener('click', function () { show(true); });
  close.addEventListener('click', function () { show(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) show(false); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.hidden = true; document.body.classList.remove('menu-open'); } });
})();

// "Next table": works out the coming Sunday in Vancouver time, so the date is always right without anyone updating it.
(function () {
  var el = document.querySelector('[data-next]');
  if (!el) return;
  try {
    var parts = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23', weekday: 'short' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    var dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
    var target = Number(el.dataset.day), endHour = Number(el.dataset.end);
    var days = (target - dow + 7) % 7;
    if (days === 0 && Number(parts.hour) >= endHour) days = 7;
    var d = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) + days));
    var date = d.toLocaleDateString('en-CA', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
    var away = days === 0 ? 'See you today.' : days === 1 ? 'See you tomorrow.' : 'See you in ' + days + ' days.';
    // The first Sunday of each month is Family Sunday.
    var label = el.querySelector('[data-next-label]');
    if (label && d.getUTCDate() <= 7) label.textContent = 'Next Sunday · Family Sunday';
    el.querySelector('strong').textContent = date + ', ' + el.dataset.time;
    el.querySelector('[data-away]').textContent = away;
  } catch (e) {}
})();

// Forms without a form key open the visitor's email app with the message filled in.
document.querySelectorAll('form[data-mailto]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var lines = [];
    f.querySelectorAll('input:not([type=hidden]):not(.hp), select, textarea').forEach(function (el) {
      if (el.value) lines.push(el.dataset.label + ': ' + el.value);
    });
    location.href = 'mailto:' + f.dataset.mailto + '?subject=' + encodeURIComponent(f.dataset.subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  });
});

// Cookie notice: shown until the visitor presses OK. Information only; nothing is blocked.
(function () {
  var note = document.querySelector('[data-cookie-note]');
  if (!note) return;
  var key = 'holb-cookie-notice-ok';
  try { if (localStorage.getItem(key)) return; } catch (e) {}
  note.hidden = false;
  note.querySelector('[data-cookie-ok]').addEventListener('click', function () {
    note.hidden = true;
    try { localStorage.setItem(key, '1'); } catch (e) {}
  });
})();

// Home page header: clear over the photo, solid once the visitor scrolls.
(function () {
  var h = document.querySelector('.site-header.over');
  if (!h) return;
  function update() { h.classList.toggle('scrolled', window.scrollY > 40); }
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

// Special services (Christmas and so on) hide themselves the day after they happen.
(function () {
  var today;
  try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver' }).format(new Date()); } catch (e) { return; }
  document.querySelectorAll('[data-until]').forEach(function (el) {
    if (today > el.dataset.until) el.hidden = true;
  });
})();

// Teachings carousel: twelve baskets, arrows, swipe, keyboard, and a player that loads only when pressed.
(function () {
  var c = document.querySelector('[data-carousel]');
  if (!c) return;
  var slides = [].slice.call(c.querySelectorAll('[data-slide]'));
  var baskets = [].slice.call(c.querySelectorAll('[data-go]'));
  var prev = c.querySelector('[data-step="-1"]'), next = c.querySelector('[data-step="1"]');
  var count = c.querySelector('[data-count]');
  var current = 0;

  function stopVideos() {
    c.querySelectorAll('.lite iframe').forEach(function (f) {
      var btn = f.parentNode; btn.innerHTML = btn.dataset.poster; btn.classList.remove('playing');
    });
  }
  function show(i, focus) {
    if (i < 0 || i >= slides.length || i === current) return;
    var dir = i > current ? 1 : -1;
    stopVideos();
    slides[current].hidden = true;
    slides[i].hidden = false;
    slides[i].style.setProperty('--dir', dir);
    slides[i].classList.remove('enter'); void slides[i].offsetWidth; slides[i].classList.add('enter');
    baskets.forEach(function (b, n) { b.setAttribute('aria-selected', n === i ? 'true' : 'false'); b.tabIndex = n === i ? 0 : -1; });
    current = i;
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
    if (count) count.textContent = (i + 1) + ' of ' + slides.length;
    if (focus) baskets[i].focus();
  }
  baskets.forEach(function (b, n) { b.tabIndex = n === 0 ? 0 : -1; b.addEventListener('click', function () { show(n); }); });
  prev.addEventListener('click', function () { show(current - 1); });
  next.addEventListener('click', function () { show(current + 1); });
  c.querySelector('.basket-nav').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1, true); }
  });

  // Swipe left for older, right for newer.
  var area = c.querySelector('[data-slides]'), x0 = null, y0 = null;
  area.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  area.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // Load the YouTube player only when someone presses play.
  c.querySelectorAll('.lite').forEach(function (btn) {
    btn.dataset.poster = btn.innerHTML;
    btn.addEventListener('click', function () {
      if (btn.classList.contains('playing')) return;
      btn.classList.add('playing');
      btn.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + btn.dataset.video + '?autoplay=1&rel=0" title="' + btn.getAttribute('aria-label').replace(/^Play /, '') + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
    });
  });

  // Cards in the full list: recent ones open in the player above instead of leaving the site.
  document.querySelectorAll('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      show(Number(a.dataset.pick));
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();
