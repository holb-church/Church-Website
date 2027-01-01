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

// "Next Sunday" box in the hero: works out the coming Sunday in Vancouver time, so the date is always right without
// anyone updating it. When a special service comes first, the box shows that one until it ends, then goes back to Sunday.
(function () {
  var el = document.querySelector('[data-next]');
  if (!el) return;
  try {
    var parts = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    var dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
    var target = Number(el.dataset.day), endHour = Number(el.dataset.end);
    var days = (target - dow + 7) % 7;
    if (days === 0 && Number(parts.hour) >= endHour) days = 7;
    var today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
    // Skip Sundays with no service, remembering the one we skipped so the box can say so.
    var closed = JSON.parse(el.dataset.closed || '[]'), off = null, offDays = 0;
    var isoIn = function (n) { return new Date(today + n * 864e5).toISOString().slice(0, 10); };
    while (closed.some(function (c) { return c.date === isoIn(days); })) {
      if (!off) { off = new Date(today + days * 864e5); offDays = days; }
      days += 7;
    }
    var d = new Date(today + days * 864e5);
    var longDate = function (x) { return x.toLocaleDateString('en-CA', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }); };
    var awayText = function (n) { return n === 0 ? 'See you today.' : n === 1 ? 'See you tomorrow.' : 'See you in ' + n + ' days.'; };

    // Times are compared as text, e.g. "2026-12-31T23:00", all in Vancouver time.
    var now = new Date(today).toISOString().slice(0, 10) + 'T' + parts.hour + ':' + parts.minute;
    var sunday = d.toISOString().slice(0, 10) + 'T' + el.dataset.start;
    var special = JSON.parse(el.dataset.specials || '[]')
      .filter(function (e) { return now < e.end && e.start <= sunday; })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
    if (special) {
      var day = new Date(special.date + 'T00:00:00Z');
      var when = el.querySelector('[data-next-when]');
      el.querySelector('[data-next-label]').textContent = 'Next service';
      el.querySelector('[data-next-title]').textContent = special.name;
      // On small screens the line may only break between the date and the time.
      when.textContent = longDate(day).replace(/ (\d+)$/, '\u00a0$1') + ', ' + special.time.replace(/ /g, '\u00a0');
      when.hidden = false;
      el.querySelector('[data-away]').textContent = now >= special.start ? 'Happening now.' : awayText(Math.round((day - today) / 864e5));
      return;
    }
    // The first Sunday of each month is Family Sunday, unless it was moved to another date.
    var label = el.querySelector('[data-next-label]');
    var family = d.getUTCDate() <= 7 || closed.some(function (c) { return c.familySunday === isoIn(days); });
    if (label) label.textContent = (off ? 'Next service' : 'Next Sunday') + (family ? ' · Family Sunday' : '');
    if (off) {
      var note = el.querySelector('[data-next-when]');
      note.textContent = 'No service ' + (offDays === 0 ? 'today' : 'this Sunday') + ', ' + longDate(off).replace(/^\S+ /, '').replace(/ (\d+)$/, '\u00a0$1') + '.';
      note.hidden = false;
    }
    el.querySelector('strong').textContent = longDate(d) + ', ' + el.dataset.time;
    el.querySelector('[data-away]').textContent = awayText(days);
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

// Teachings carousel. Every teaching is in the player and the arrows loop round.
// The twelve baskets are a marker: each step moves the gold basket one place along,
// starting again after the twelfth, so it keeps moving however many teachings there are.
(function () {
  var c = document.querySelector('[data-carousel]');
  if (!c) return;
  var slides = [].slice.call(c.querySelectorAll('[data-slide]'));
  var baskets = [].slice.call(c.querySelectorAll('[data-basket]'));
  var n = slides.length, pos = 0;
  var mod = function (a, m) { return ((a % m) + m) % m; };

  function stopVideos() {
    c.querySelectorAll('.lite.playing').forEach(function (btn) { btn.innerHTML = btn.dataset.poster; btn.classList.remove('playing'); });
  }
  function go(newPos) {
    if (n < 2 || newPos === pos) return;
    var dir = newPos > pos ? 1 : -1, from = mod(pos, n), to = mod(newPos, n);
    pos = newPos;
    stopVideos();
    slides[from].hidden = true;
    slides[to].hidden = false;
    slides[to].style.setProperty('--dir', dir);
    slides[to].classList.remove('enter'); void slides[to].offsetWidth; slides[to].classList.add('enter');
    var b = mod(pos, 12);
    baskets.forEach(function (el, k) { if (k === b) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
  }
  // Show a particular teaching, stepping the basket marker forward or back to it.
  function goToTeaching(t) { var cur = mod(pos, n); go(pos + (t - cur)); }

  c.querySelector('[data-step="-1"]').addEventListener('click', function () { go(pos - 1); });
  c.querySelector('[data-step="1"]').addEventListener('click', function () { go(pos + 1); });
  baskets.forEach(function (el, k) { el.addEventListener('click', function () { go(pos + (k - mod(pos, 12))); }); });
  c.addEventListener('keydown', function (e) {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(pos + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(pos - 1); }
  });

  // Swipe left for the next teaching, right for the previous one.
  var area = c.querySelector('[data-slides]'), x0 = null, y0 = null;
  area.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  area.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(pos + (dx < 0 ? 1 : -1));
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

  // Cards in the full list open in the player above instead of leaving the site.
  document.querySelectorAll('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      goToTeaching(Number(a.dataset.pick));
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();

// Search the list of teachings by title, Bible book or series.
(function () {
  var box = document.querySelector('[data-search]');
  if (!box) return;
  var items = [].slice.call(document.querySelectorAll('.teaching-grid li'));
  var status = document.querySelector('[data-search-status]');
  box.addEventListener('input', function () {
    var words = box.value.toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
    items.forEach(function (li) {
      var hit = words.every(function (w) { return li.dataset.text.indexOf(w) !== -1; });
      li.hidden = !hit; if (hit) shown++;
    });
    status.textContent = !words.length ? '' : shown ? shown + (shown === 1 ? ' teaching found' : ' teachings found') : 'No teachings match "' + box.value.trim() + '". Try another word.';
  });
})();

// The pastors' welcome video: a large play button over the cover picture. Without JavaScript the normal video controls show instead.
(function () {
  document.querySelectorAll('[data-film]').forEach(function (film) {
    var video = film.querySelector('video'), btn = film.querySelector('[data-film-play]');
    video.controls = false;
    btn.hidden = false;
    btn.addEventListener('click', function () { video.controls = true; btn.hidden = true; video.focus(); video.play().catch(function () {}); });
    video.addEventListener('ended', function () {
      if (document.fullscreenElement === video && document.exitFullscreen) document.exitFullscreen();
      video.load(); video.controls = false; btn.hidden = false;
    });
  });
})();
