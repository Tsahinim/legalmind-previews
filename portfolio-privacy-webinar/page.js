// Everything on the page except the hall itself: countdown, the five agents leaving the door,
// the 3D boxes (edges, entrance, tilt), the agent cubes, the room pictures, and the form.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var ease = function (p, a, b) { var t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* countdown: Monday 4.1.2027 20:00 Israel = 18:00 UTC */
  var target = Date.UTC(2027, 0, 4, 18, 0, 0), cEl = document.getElementById('count');
  /* four light-green blocks: days, hours, minutes, seconds; a block flips down when its number changes */
  var cells = {};
  if (cEl) [].forEach.call(cEl.querySelectorAll('.n'), function (n) { cells[n.dataset.k] = n; });
  function put(k, v) {
    var n = cells[k]; if (!n) return; v = String(v).padStart(2, '0');
    if (n.textContent === v) return;
    var box = n.parentNode;
    if (!n.textContent || n.textContent === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches) { n.textContent = v; return; }
    /* the block stays still: the old digits drift up and fade, the new ones rise into place */
    var nn = document.createElement('i'); nn.className = 'n in'; nn.dataset.k = k; nn.textContent = v;
    box.appendChild(nn); n.classList.add('out'); cells[k] = nn;
    requestAnimationFrame(function () { requestAnimationFrame(function () { nn.classList.remove('in'); }); });
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 700);
  }
  function tick() {
    var ms = target - Date.now(); if (!cEl) return;
    if (ms <= 0) { cEl.textContent = 'הוובינר מתחיל עכשיו'; cEl.classList.add('done'); return; }
    put('d', Math.floor(ms / 864e5)); put('h', Math.floor(ms / 36e5) % 24);
    put('m', Math.floor(ms / 6e4) % 60); put('s', Math.floor(ms / 1e3) % 60);
  }
  tick(); setInterval(tick, 1000);

  /* boxes get their two solid edges */
  document.querySelectorAll('.box').forEach(function (b) {
    var e1 = document.createElement('i'); e1.className = 'e eb';
    var e2 = document.createElement('i'); e2.className = 'e es';
    b.appendChild(e1); b.appendChild(e2);
  });

  /* entrances: boxes swing up into place, the rest rises */
  var rv = document.querySelectorAll('main section:not(.hero) .box, .cubes li');
  var rt = document.querySelectorAll('.sec-h, .sum, .ag-note, .room-pic, .reg-side>*, details, .foot>*');
  rv.forEach(function (el) { el.classList.add('rv'); });
  rt.forEach(function (el) { el.classList.add('rv-t'); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var sib = Array.prototype.indexOf.call(e.target.parentNode.children, e.target);
      e.target.style.transitionDelay = (Math.min(sib, 4) * 0.08) + 's';
      e.target.classList.add('in'); io.unobserve(e.target);
      setTimeout(function () { e.target.style.transitionDelay = ''; }, 1400);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  rv.forEach(function (el) { io.observe(el); }); rt.forEach(function (el) { io.observe(el); });

  /* boxes lean toward the pointer */
  if (fine && !reduce) document.querySelectorAll('.no-tilt-anywhere').forEach(function (b) {
    var rx0 = getComputedStyle(b).getPropertyValue('--rx'), ry0 = getComputedStyle(b).getPropertyValue('--ry');
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      b.style.setProperty('--ry', (x * 14) + 'deg'); b.style.setProperty('--rx', (-y * 10) + 'deg'); b.style.setProperty('--tz', '30px');
    });
    b.addEventListener('pointerleave', function () { b.style.setProperty('--rx', rx0); b.style.setProperty('--ry', ry0); b.style.setProperty('--tz', '0px'); });
  });

  /* the five agents: hovering in front of the doorway, then flying out of it as the door opens */
  var hero = document.querySelector('.hero'), tiles = [].slice.call(document.querySelectorAll('.swarm img'));
  var HOME = [[-0.95, -0.2], [0.95, -0.35], [-1.1, 0.3], [1.05, 0.12], [-0.85, 0.78], [0.95, 0.6], [-0.25, 0.85], [0.35, 0.95]];   // around the door, in door-heights
  var HOMEM = [[-1, -0.05], [1, 0.0], [-1, 0.33], [1, 0.38], [-1, 0.72], [1, 0.75], [-0.5, 0.76], [0.5, 0.72]];
  var OUT = [[-2.6, -1.4], [1.6, -2.2], [-2.8, 1.3], [2.2, 1.6], [-0.4, 2.6], [2.6, -0.4], [-1.8, 2.2], [1.2, 2.4]];
  function door() {
    var gl = document.getElementById('gl'), w = gl.clientWidth || innerWidth, h = gl.clientHeight || innerHeight, IMG = 2000 / 1125, s = w / h, cx, cy;
    if (s > IMG) { cx = 1; cy = IMG / s; } else { cx = s / IMG; cy = 1; }
    var fx = w < 760 ? 0.3 : 0.5, sx = Math.min(1 - cx, Math.max(0, fx - cx / 2)), sy = (1 - cy) * 0.62;
    return { x: (0.272 - sx) / cx * w, y: (1 - (0.46 - sy) / cy) * h, H: 0.6 * h / cy };
  }
  var B = { top: 0, bot: innerHeight };
  function band() {
    var h = document.querySelector('.hero-copy h1'), inf = document.querySelector('.hero-copy .info');
    if (!h || !inf) return;
    if (innerWidth <= 760) {   // phone: the copy sits in a sheet at the bottom; the agents use the picture above it
      var bar = document.querySelector('.bar'), hc = document.querySelector('.hero-copy');
      B = { top: bar.offsetHeight + 6, bot: hc.getBoundingClientRect().top + scrollY - 6 }; return;   // page coordinates, so a load while scrolled does not hide them
    }
    B = { top: h.getBoundingClientRect().bottom, bot: inf.getBoundingClientRect().top };
    walls();
  }
  /* desktop: the white boxes of the text column, in stage coordinates - a mark may touch a box's left edge, never sit on it */
  var WALLS = [];
  function walls() {
    WALLS = [];
    if (innerWidth < 760) return;
    var st = document.querySelector('.hero .stage'); if (!st) return; var sr = st.getBoundingClientRect();
    [].slice.call(document.querySelectorAll('.hero-copy > *, .hero-copy .who3 > li')).forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
      WALLS.push({ l: r.left - sr.left, t: r.top - sr.top, b: r.bottom - sr.top });
    });
  }
  function wallX(y, half) {   // the leftmost box edge at this height (Infinity when none)
    var m = Infinity;
    for (var j = 0; j < WALLS.length; j++) { var w = WALLS[j]; if (y + half > w.t && y - half < w.b && w.l < m) m = w.l; }
    return m;
  }
  /* phone: the hall picture fills only the space above the text sheet, so the whole door is in view */
  var lastFit = -1;
  function fitHall() {
    var gl = document.getElementById('gl'), po = document.querySelector('.poster'), hc = document.querySelector('.hero-copy');
    var hh = innerWidth <= 760 && hc ? Math.round(hc.getBoundingClientRect().top + scrollY + 28) : 0;
    if (hh === lastFit) return; lastFit = hh;
    [gl, po].forEach(function (el) { if (el) el.style.height = hh ? hh + 'px' : ''; });
    window.dispatchEvent(new Event('resize'));
  }
  /* desktop: if the window is too short for the whole first screen, the text column is drawn a little smaller (zoom keeps letters sharp),
     so the date box and the key always end inside the window and nothing is cut at the bottom */
  function fitCopy() {
    var hc = document.querySelector('.hero-copy'), inf = document.querySelector('.hero-copy .info'), bar = document.querySelector('.bar');
    if (!hc || !inf) return;
    hc.style.zoom = ''; hc.style.paddingTop = '';
    if (innerWidth <= 760) return;
    var P = parseFloat(getComputedStyle(hc).paddingTop) || 0;
    var top = bar ? bar.getBoundingClientRect().bottom + scrollY + 20 : P;
    var end = inf.getBoundingClientRect().bottom + scrollY - hc.getBoundingClientRect().top - scrollY + 22;   // content bottom inside the column, with room for the key's edge
    var room = innerHeight - top, need = end - P;
    if (need <= room) { var k0 = document.querySelector('.hero-copy .kick'); if (k0) { var d0 = top - scrollY - k0.getBoundingClientRect().top; if (d0 > 0) hc.style.paddingTop = (P + d0) + 'px'; } return; }
    var z = Math.max(0.72, room / need);
    hc.style.zoom = z; hc.style.paddingTop = (top / z) + 'px';
    var k = document.querySelector('.hero-copy .kick');
    if (k) { var d = top - scrollY - k.getBoundingClientRect().top; if (d > 0) hc.style.paddingTop = (top / z + d / z) + 'px'; }
  }
  fitCopy(); setTimeout(fitCopy, 700); if (document.fonts) document.fonts.ready.then(fitCopy);
  addEventListener('resize', fitCopy); setTimeout(walls, 1300); addEventListener('load', walls);
  var D = door(); addEventListener('resize', function () { fitHall(); D = door(); band(); });
  fitHall(); setTimeout(fitHall, 600); if (document.fonts) document.fonts.ready.then(fitHall);
  setTimeout(band, 1200); if (document.fonts) document.fonts.ready.then(band);
  function heroProg() { return 0; }   // the agents stay by the door; nothing is tied to scrolling
  var sp = 0, mx = 0, my = 0;
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  /* the phone's registration key: on after the first screen, off at the form */
  var dock = document.querySelector('.dock'), reg = document.getElementById('register');
  function dockTick() {
    if (!dock) return;
    var r = reg.getBoundingClientRect(), on = scrollY > innerHeight * 0.35 && !(r.top < innerHeight && r.bottom > 0);
    dock.classList.toggle('on', on);
  }
  addEventListener('scroll', dockTick, { passive: true });

  /* agent cubes turn with scroll and keep a slow spin */
  var cubes = [].slice.call(document.querySelectorAll('.cube'));
  /* showcases video: each agent's icon appears above its crystal at the moment that crystal lights up, following the camera's dolly-in.
     23.12: the film is a 3x cut of the original 2.5s-10.75s (all five crystals lit in under 3 seconds), it holds on the full row and restarts.
     Icons are placed from the frame actually on screen (requestVideoFrameCallback) and moved with the translate property (outside the pop-in scale), so they do not tremble. */
  (function () {
    var fig = document.querySelector('.room-pic.vit'); if (!fig) return;
    var v = fig.querySelector('video'), tags = [].slice.call(fig.querySelectorAll('.vit-tags img'));
    var X0 = [135, 245, 360, 475, 585], LIT = [3.25, 5.25, 6.75, 8.75, 10.25], T0 = 2.5, SPD = 3;
    var K = [[0, 1], [4, 1.087], [8, 1.26], [12, 1.5], [15.5, 1.83]];
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var geo = null, mt = 0;
    function sc(t) { for (var i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i-1][1] + (K[i][1] - K[i-1][1]) * (t - K[i-1][0]) / (K[i][0] - K[i-1][0]); return K[K.length-1][1]; }
    function measure() {
      var fr = fig.getBoundingClientRect(), vr = v.getBoundingClientRect();
      var op = getComputedStyle(v).objectPosition.split(' ').map(function (q) { return parseFloat(q) / 100; });
      var k = Math.max(vr.width / 720, vr.height / 1280);
      geo = { w: fr.width, k: k, ox: vr.left - fr.left + (vr.width - 720 * k) * op[0], oy: vr.top - fr.top + (vr.height - 1280 * k) * op[1], pad: tags[0].offsetWidth / 2 + 6 };
    }
    function place() {
      if (!geo) measure();
      var t = still ? 11 : T0 + mt * SPD, s = still ? 1 : sc(t), g = geo;
      tags.forEach(function (el, i) {
        var x = Math.min(g.w - g.pad, Math.max(g.pad, g.ox + (360 + (X0[i] - 360) * s) * g.k)), y = g.oy + (705 - 58 * s) * g.k;
        el.style.translate = 'calc(' + (Math.round(x * 2) / 2) + 'px - 50%) calc(' + (Math.round(y * 2) / 2) + 'px - 50%)';
        el.classList.toggle('on', still || t >= LIT[i]);
      });
    }
    var END = (LIT[LIT.length - 1] + 0.4 - T0) / SPD, HOLD = 1200, holding = false, vis = false;
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) v.preload = 'auto'; }, { rootMargin: '600px 0px' }).observe(fig);
    function tick(now, meta) {
      mt = meta ? meta.mediaTime : v.currentTime; place();
      if (!still && !holding && mt >= END) {
        holding = true; v.pause();
        setTimeout(function () { holding = false; v.currentTime = 0; if (vis) v.play().catch(function () {}); }, HOLD);
        return;
      }
      if (!v.paused) next();
    }
    var rvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
    function next() { if (rvfc) v.requestVideoFrameCallback(tick); else requestAnimationFrame(function () { tick(); }); }
    v.addEventListener('play', next);
    v.addEventListener('seeked', function () { mt = v.currentTime; place(); });
    v.addEventListener('loadedmetadata', function () { measure(); place(); });
    addEventListener('resize', function () { measure(); place(); });
    place();
  })();
  var pics = [].slice.call(document.querySelectorAll('.room-pic video'));
  var boxes = [];
  var seals = [];
  var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target;
    if (e.isIntersecting && !reduce) { v.preload = 'auto'; v.play().catch(function () {}); } else v.pause(); }); }, { threshold: .25 });
  pics.concat(seals).forEach(function (v) { vio.observe(v); });

  function frame(now) {
    var t = now / 1000;
    sp += (heroProg() - sp) * 0.12;
    var small = innerWidth < 760, size = small ? Math.max(28, Math.min(36, (B.bot - B.top) / 3.8)) : 64;
    var hideAll = small && B.bot - B.top < 80;
    var P = [];
    tiles.forEach(function (el, i) {
      var k = reduce ? 0 : ease(sp, 0.08 + i * 0.03, 0.55 + i * 0.03);
      var H0 = small ? HOMEM[i] : HOME[i];
      var hx = H0[0] * D.H * (small ? 0.42 : 0.36), hy = H0[1] * D.H * 0.5;
      if (small) {   // on a phone the agents live only in the free band between the headline and the date box
        var lo = B.top + size * 0.65, hi = B.bot - size * 0.65, f = (H0[1] + 0.1) / 0.85;
        hy = (hi > lo ? lo + (hi - lo) * f : (lo + hi) / 2) - D.y;
        hx = H0[0] * (innerWidth / 2 - size * 0.8) + (innerWidth / 2 - D.x);
      }
      var ox = OUT[i][0] * D.H * 0.6, oy = OUT[i][1] * D.H * 0.45;
      var bob = reduce ? 0 : Math.sin(t * 1.1 + i * 1.7) * 7;
      // a phone has no mouse to stir them, so there each mark also drifts on its own slow loop
      var dx = 0, dy = 0;
      if (small && !reduce) { dx = Math.sin(t * 0.55 + i * 2.3) * 9; dy = Math.cos(t * 0.8 + i * 1.3) * 5; }
      var x = D.x + hx + (ox - hx) * k - mx * 18 * (1 + i * .2) + dx, y = D.y + hy + (oy - hy) * k + bob + dy - my * 12;
      if (k < 0.05) x = Math.min(innerWidth - size * 0.6, Math.max(size * 0.6, x));
      P.push({ x: x, y: y, k: k });
    });
    // keep the marks apart: two may touch at most, never sit on each other
    var gap = size * 1.12;
    for (var it = 0; it < 6; it++) { P.forEach(function (q) { q.x = Math.min(q.x, wallX(q.y, size / 2) - size / 2); });   // the boxes first, then spacing
    for (var a = 0; a < P.length; a++) for (var b2 = a + 1; b2 < P.length; b2++) {
      var dx = P[b2].x - P[a].x, dy = P[b2].y - P[a].y, d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      if (d < gap) { var push = (gap - d) / 2, ux = dx / d, uy = dy / d;
        P[a].x -= ux * push; P[a].y -= uy * push; P[b2].x += ux * push; P[b2].y += uy * push; }
    } }
    tiles.forEach(function (el, i) {
      var x = P[i].x, y = P[i].y, k = P[i].k;
      x = Math.min(innerWidth - size * 0.6, Math.max(size * 0.6, x));
      x = Math.min(x, wallX(y, size / 2) - size / 2);   // touch the text boxes at most
      var sc = 1 + k * 1.8, rot = Math.sin(t * .6 + i) * 10 + mx * 24;
      el.style.setProperty('--s', size + 'px');
      el.style.transform = 'translate3d(' + (x - size / 2) + 'px,' + (y - size / 2) + 'px,0) scale(' + sc + ')';   // flat: the official marks are shown as they are, never tilted
      el.style.opacity = hideAll ? '0' : String(1 - ease(sp, 0.42 + i * 0.03, 0.62 + i * 0.03));
    });
    var vh = innerHeight;
    cubes.forEach(function (c, i) {
      var r = c.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
      var a = reduce ? 20 : ((r.top / vh) * 140 + t * 14 + i * 30);
      c.style.setProperty('--a', a + 'deg');
      c.style.transform = 'rotateX(-14deg) rotateY(' + a + 'deg) translateY(' + (reduce ? 0 : Math.sin(t * 1.2 + i) * 8) + 'px)';
    });
    pics.forEach(function (p) {
      var r = p.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      p.style.setProperty('--py', (reduce ? -8 : (-16 + (r.top / vh) * 10)) + '%');
    });
    // every box swings a little as it travels through the screen, so the page keeps its depth while scrolling
    if (!reduce) boxes.forEach(function (b) {
      if (!b.classList.contains('in')) return;
      var r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      var c = ((r.top + r.height / 2) / vh - 0.5);   // -0.5 top .. 0.5 bottom
      b.style.setProperty('--sx', (c * 14).toFixed(2) + 'deg');
      b.style.setProperty('--sy', (c * -6).toFixed(2) + 'deg');
      if (!b._st) { b._st = 1; setTimeout(function () { b.classList.add('settled'); }, 1300); }
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  requestAnimationFrame(function () { document.documentElement.classList.add('ready'); });

  /* ---------- the form ---------- */
  var ENDPOINT = ''; // Tal's Apps Script doPost URL goes here
  var q = new URLSearchParams(location.search), src = q.get('src') || '';
  var form = document.getElementById('form'), msg = document.getElementById('msg');
  if (src) document.body.classList.add('is-src');
  var KEY = 'webinar-form';
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) Object.keys(saved).forEach(function (k) {
    var f = form.elements[k]; if (!f) return; if (f.type === 'checkbox') f.checked = saved[k]; else f.value = saved[k]; }); } catch (e) {}
  function data() { var o = {}; [].forEach.call(form.elements, function (f) { if (!f.name) return; o[f.name] = f.type === 'checkbox' ? f.checked : f.value.trim(); }); return o; }
  form.addEventListener('input', function () { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} });
  /* 23.12: the seal is the registration's progress - each required field filled cracks the old red seal further,
     and when all are filled the turquoise seal locks with its burst of light (about 1 s), then the line says what is left */
  (function () {
    var lv = document.querySelector('#lock video'), lt = document.getElementById('lock-t'), lp = document.getElementById('lock-p'), fig = document.getElementById('lock');
    if (!lv) return;
    var RED = 0.5, done = false;
    function state() {
      var d = data(), need = ['name', 'email', 'company', 'role'];
      if (!src) need.push('community');
      var ok = need.filter(function (k) { return k === 'email' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '') : !!d[k]; }).length + (d.consent ? 1 : 0);
      return { ok: ok, all: need.length + 1 };
    }
    function show() {
      var s = state(), left = s.all - s.ok;
      lp.style.width = Math.round(100 * s.ok / s.all) + '%';
      if (left === 0) {
        lt.textContent = 'כל הפרטים מלאים והחותם נעול. נשאר ללחוץ על השליחה';
        fig.classList.add('done');
        if (!done) { done = true; try { lv.currentTime = RED; lv.play().catch(function () {}); } catch (e) {} }
      } else {
        lt.textContent = left === 1 ? 'עוד פרט חובה אחד והחותם ננעל' : 'עוד ' + left + ' פרטי חובה והחותם ננעל';
        fig.classList.remove('done');
        if (done) { done = false; }
        lv.pause(); try { lv.currentTime = RED * s.ok / s.all; } catch (e) {}
      }
    }
    lv.addEventListener('timeupdate', function () { if (done && lv.currentTime >= lv.duration - 0.05) lv.pause(); });
    form.addEventListener('input', show); form.addEventListener('change', show);
    lv.addEventListener('loadeddata', show); show();
  })();
  form.addEventListener('submit', function (e) {
    e.preventDefault(); msg.className = 'msg'; msg.textContent = '';
    var d = data(), need = ['name', 'email', 'company', 'role'];
    if (!src) need.push('community');
    var bad = need.filter(function (k) { return !d[k]; });
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) bad.push('email');
    if (!d.consent) bad.push('consent');
    if (bad.length) { msg.className = 'msg err'; msg.textContent = 'חסרים פרטים חובה. השדות המסומנים בכוכבית חייבים להיות מלאים.'; form.elements[bad[0]].focus(); return; }
    if (d.website) return;
    d.src = src || 'direct';
    var btn = form.querySelector('button span'), old = btn.textContent;
    if (!ENDPOINT) { msg.className = 'msg err'; msg.textContent = 'הטופס עדיין לא חובר למערכת הרישום. הפרטים שמילאתם נשמרו בדף, נסו שוב מאוחר יותר.'; return; }
    btn.textContent = 'שולחים...';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || r.ok !== true) throw 0;
        localStorage.removeItem(KEY); form.reset();
        msg.className = 'msg ok';
        msg.textContent = 'תודה, קיבלנו את בקשת ההרשמה. אחרי האישור נשלח אליכם מייל עם הקישור לזום. לא קיבלתם? כדאי לבדוק גם בתיקיית הספאם.';
      })
      .catch(function () { msg.className = 'msg err'; msg.textContent = 'לא הצלחנו לשלוח את הבקשה. הפרטים שמילאתם נשמרו, בדקו אותם ונסו שוב.'; })
      .then(function () { btn.textContent = old; });
  });
})();

/* the settings panel starts its "to check → set" run only when it is seen */
(function () {
  var sp = document.querySelector('.setpic');
  if (!sp || !('IntersectionObserver' in window)) { if (sp) sp.classList.add('go'); return; }
  new IntersectionObserver(function (es, o) {
    es.forEach(function (e) { if (e.isIntersecting) { sp.classList.add('go'); o.disconnect(); } });
  }, { threshold: 0.45 }).observe(sp);
})();

/* FAQ: one answer open at a time (also for browsers without <details name>) */
(function () {
  var ds = [].slice.call(document.querySelectorAll('.faq details'));
  ds.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) ds.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
/* 23.12: the topic line beside the tag is as big as fits on its one line (desktop) */
(function(){
  var s=document.querySelector('.kick>span'); if(!s) return;
  function fit(){
    if(innerWidth<761){ s.style.removeProperty('font-size'); return; }
    var f=Math.min(28,Math.max(20,innerWidth*0.017));
    s.style.setProperty('font-size',f+'px','important');
    while(s.scrollWidth>s.clientWidth+1 && f>17){ f-=0.5; s.style.setProperty('font-size',f+'px','important'); }
  }
  fit(); addEventListener('resize',fit); if(document.fonts) document.fonts.ready.then(fit);
})();
