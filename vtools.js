/* Vertical, draggable writing toolbar shared by the unit5 / unit6 decks (pen, highlighter, shapes, text, laser, stamp, eraser). */
(function () {
  'use strict';
  var QS = new URLSearchParams(location.search);
  if (QS.get('a') || QS.get('q') || QS.get('j')) return;
  var css = document.createElement('style');
  css.textContent = '' +
    '#vt-cv{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;touch-action:none}#vt-cv.on{pointer-events:auto}' +
    '#vt-bar{position:fixed;left:8px;top:62px;max-height:calc(100vh - 16px);overflow-y:auto;scrollbar-width:none;z-index:85;display:flex;flex-direction:column;gap:4px;background:#1b1740;border-radius:18px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.35);user-select:none;direction:rtl}' +
    '#vt-bar::-webkit-scrollbar{display:none}' +
    '#vt-bar button{all:unset;box-sizing:border-box;width:40px;height:36px;border-radius:12px;color:#fff;font-size:20px;display:grid;place-items:center;cursor:pointer;position:relative;font-family:system-ui,sans-serif;flex:none}' +
    '#vt-bar button:hover{background:#2e2a63}#vt-bar button.sel{background:#ffd000;color:#1b1740}#vt-bar button:disabled{opacity:.35;cursor:default}' +
    '#vt-bar .grip{cursor:grab;font-size:18px;height:26px;color:#9d97d6;touch-action:none}' +
    '#vt-bar .sep{height:2px;background:#3a3570;margin:2px 4px;border-radius:2px;flex:none}' +
    '#vt-bar .cur{width:26px;height:26px;border-radius:50%;border:3px solid #fff;display:block}' +
    '#vt-bar.min>*:not(.keep){display:none}' +
    '.vt-pop{position:fixed;z-index:86;background:#1b1740;border-radius:16px;padding:8px;display:none;gap:6px;box-shadow:0 8px 24px rgba(0,0,0,.35)}.vt-pop.on{display:grid}' +
    '.vt-pop button{all:unset;box-sizing:border-box;width:42px;height:42px;border-radius:10px;background:#2e2a63;color:#fff;font-size:20px;display:grid;place-items:center;cursor:pointer;border:2px solid #4a4590}.vt-pop button.sel{outline:3px solid #ffd000}' +
    '.vt-txt{position:fixed;z-index:87;font:800 28px Tajawal,Cairo,sans-serif;border:2px dashed #ff2e88;background:rgba(255,255,255,.92);border-radius:8px;padding:2px 8px;min-width:160px;color:#000}' +
    '#vt-bar button[data-tip]:hover::after{content:attr(data-tip);position:fixed;margin-left:50px;white-space:nowrap;background:#000;color:#fff;font:700 15px Tajawal,sans-serif;padding:3px 10px;border-radius:8px;z-index:90}' +
    '@media print{#vt-bar,#vt-cv,.vt-pop{display:none!important}}';
  document.head.appendChild(css);

  var cv = document.createElement('canvas'); cv.id = 'vt-cv'; cv.style.zIndex = document.getElementById('bar') ? 15 : 4; document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var tb = document.createElement('div'); tb.id = 'vt-bar'; tb.setAttribute('role', 'toolbar'); tb.setAttribute('aria-label', 'أدوات الكتابة');
  tb.innerHTML =
    '<button class="grip keep" id="vt-grip" data-tip="اسحبي لتحريك الشريط">⠿</button>' +
    '<button class="keep" id="vt-min" data-tip="إخفاء/إظهار الأدوات">✍️</button><div class="sep"></div>' +
    '<button data-tool="mouse" class="sel" data-tip="تحريك الصفحة (إيقاف الكتابة)">🖱️</button>' +
    '<button data-tool="pen" data-tip="قلم">✏️</button>' +
    '<button data-tool="hl" data-tip="قلم تظليل">🖍️</button>' +
    '<button data-tool="shape" id="vt-shape" data-tip="أشكال وخط مستقيم">⬜</button>' +
    '<button data-tool="text" data-tip="نص">𝐓</button>' +
    '<button data-tool="laser" data-tip="مؤشر ليزر">🔴</button>' +
    '<button data-tool="spot" data-tip="ختم ✔">✔️</button>' +
    '<button data-tool="eraser" data-tip="ممحاة">🧽</button><div class="sep"></div>' +
    '<button id="vt-color" data-tip="اللون والسُّمك"><span class="cur" id="vt-cur"></span></button>' +
    '<button id="vt-undo" data-tip="تراجع">↶</button><button id="vt-redo" data-tip="إعادة">↷</button>' +
    '<button id="vt-clear" data-tip="مسح الكل">🗑️</button>';
  document.body.appendChild(tb);
  var popc = document.createElement('div'), pops = document.createElement('div');
  popc.className = pops.className = 'vt-pop'; popc.style.gridTemplateColumns = 'repeat(4,42px)'; pops.style.gridTemplateColumns = 'repeat(3,42px)';
  document.body.appendChild(popc); document.body.appendChild(pops);

  var PAL = ['#ff2e88', '#ff3b3b', '#ff7a00', '#ffd000', '#00b386', '#0091ff', '#6c3cff', '#1b1740', '#ffffff', '#8b4513', '#00c2e0', '#000000'], SIZES = [3, 6, 10, 16];
  var tool = 'mouse', color = '#d32f2f', size = 6, shape = 'rect', drawing = null, laser = [], store = {}, redo = {}, undoLog = [], lastKey = '';
  var sx = function () { return window.pageXOffset || 0; }, sy = function () { return window.pageYOffset || 0; };
  function key() { var s = document.querySelector('.slide.on'); return s ? s.id : 'home'; }
  function list() { var k = key(); return store[k] || (store[k] = []); }
  function fit() { var d = Math.max(1, devicePixelRatio || 1); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); }
  function P(e) { var R = cv.getBoundingClientRect(); return [e.clientX - R.left + sx(), e.clientY - R.top + sy()]; }
  function path(o) {
    var ox = sx(), oy = sy(); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = o.c; ctx.fillStyle = o.c; ctx.lineWidth = o.w;
    if (o.t === 'hl') { ctx.globalAlpha = .35; ctx.lineWidth = o.w * 3; }
    if (o.t === 'pen' || o.t === 'hl') {
      ctx.beginPath(); o.p.forEach(function (q, i) { i ? ctx.lineTo(q[0] - ox, q[1] - oy) : ctx.moveTo(q[0] - ox, q[1] - oy); });
      if (o.p.length === 1) ctx.lineTo(o.p[0][0] - ox + .1, o.p[0][1] - oy); ctx.stroke();
    } else if (o.t === 'shape') {
      var x1 = o.p[0][0] - ox, y1 = o.p[0][1] - oy, x2 = o.p[1][0] - ox, y2 = o.p[1][1] - oy; ctx.beginPath();
      if (o.s === 'rect') ctx.rect(x1, y1, x2 - x1, y2 - y1);
      else if (o.s === 'ellipse') ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, 7);
      else if (o.s === 'tri') { ctx.moveTo((x1 + x2) / 2, y1); ctx.lineTo(x2, y2); ctx.lineTo(x1, y2); ctx.closePath(); }
      else {
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        if (o.s === 'arrow') { var an = Math.atan2(y2 - y1, x2 - x1), h = 10 + o.w * 2; ctx.moveTo(x2, y2); ctx.lineTo(x2 - h * Math.cos(an - .45), y2 - h * Math.sin(an - .45)); ctx.moveTo(x2, y2); ctx.lineTo(x2 - h * Math.cos(an + .45), y2 - h * Math.sin(an + .45)); }
      }
      ctx.stroke();
    } else if (o.t === 'text') {
      ctx.font = '800 ' + (14 + o.w * 3) + 'px Tajawal,Cairo,sans-serif'; ctx.textBaseline = 'top'; ctx.direction = 'rtl'; ctx.textAlign = 'right';
      o.v.split('\n').forEach(function (l, i) { ctx.fillText(l, o.p[0][0] - ox, o.p[0][1] - oy + i * (18 + o.w * 3)); });
    } else if (o.t === 'spot') {
      ctx.font = '900 ' + (30 + o.w * 4) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.v, o.p[0][0] - ox, o.p[0][1] - oy);
    }
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight); list().forEach(path); if (drawing) path(drawing);
    var now = performance.now(); laser = laser.filter(function (q) { return now - q[2] < 700; });
    if (laser.length) {
      ctx.save(); ctx.lineCap = 'round';
      for (var i = 1; i < laser.length; i++) { var a = laser[i - 1], b = laser[i], al = 1 - (now - b[2]) / 700; ctx.strokeStyle = 'rgba(255,40,40,' + al + ')'; ctx.lineWidth = 8 * al + 2; ctx.beginPath(); ctx.moveTo(a[0] - sx(), a[1] - sy()); ctx.lineTo(b[0] - sx(), b[1] - sy()); ctx.stroke(); }
      var l = laser[laser.length - 1]; ctx.fillStyle = '#ff2020'; ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(l[0] - sx(), l[1] - sy(), 8, 0, 7); ctx.fill(); ctx.restore(); requestAnimationFrame(draw);
    }
    upd();
  }
  function near(o, x, y) {
    var r = 14 + (o.w || 0); if (o.t === 'text' || o.t === 'spot') { var q = o.p[0]; return Math.abs(q[0] - x) < 200 && Math.abs(q[1] - y) < 50; }
    var pts = o.t === 'shape' ? [o.p[0], o.p[1], [o.p[0][0], o.p[1][1]], [o.p[1][0], o.p[0][1]], [(o.p[0][0] + o.p[1][0]) / 2, (o.p[0][1] + o.p[1][1]) / 2]] : o.p;
    for (var i = 0; i < pts.length; i++) {
      if (Math.hypot(pts[i][0] - x, pts[i][1] - y) < r) return true;
      if (i && o.t !== 'shape') { var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)); if (Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < r) return true; }
    }
    return false;
  }
  function push(o) { list().push(o); redo[key()] = []; draw(); }
  function upd() { var k = key(), has = list().length, u = undoLog.some(function (z) { return z.k === k; }) || has; document.getElementById('vt-undo').disabled = !u; document.getElementById('vt-redo').disabled = !(redo[k] || []).length; document.getElementById('vt-clear').disabled = !has; }

  cv.addEventListener('pointerdown', function (e) {
    var p = P(e), x = p[0], y = p[1]; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (z) {}
    if (tool === 'pen' || tool === 'hl') drawing = { t: tool, c: color, w: size, p: [[x, y]] };
    else if (tool === 'shape') drawing = { t: 'shape', s: shape, c: color, w: size, p: [[x, y], [x, y]] };
    else if (tool === 'eraser') { var l = list(); for (var i = l.length - 1; i >= 0; i--) if (near(l[i], x, y)) { undoLog.push({ k: key(), o: l.splice(i, 1)[0], erased: true }); break; } draw(); }
    else if (tool === 'laser') { laser.push([x, y, performance.now()]); draw(); }
    else if (tool === 'spot') { var o = { t: 'spot', v: '✔', c: color, w: size, p: [[x, y]] }; push(o); undoLog.push({ k: key(), o: o }); }
    else if (tool === 'text') {
      var ta = document.createElement('textarea'); ta.className = 'vt-txt'; ta.style.left = Math.max(8, e.clientX - 200) + 'px'; ta.style.top = (e.clientY - 10) + 'px'; ta.style.color = color; ta.dir = 'rtl'; ta.rows = 1; document.body.appendChild(ta); setTimeout(function () { ta.focus(); }, 0);
      var done = function () { if (!ta.parentNode) return; var v = ta.value.trim(), r = ta.getBoundingClientRect(); ta.remove(); if (v) { var o = { t: 'text', v: v, c: color, w: size, p: [[r.right - 10 + sx(), r.top + 4 + sy()]] }; push(o); undoLog.push({ k: key(), o: o }); } };
      ta.addEventListener('blur', done); ta.addEventListener('keydown', function (k) { k.stopPropagation(); if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); ta.blur(); } if (k.key === 'Escape') { ta.value = ''; ta.blur(); } });
    }
  });
  cv.addEventListener('pointermove', function (e) {
    var p = P(e), x = p[0], y = p[1];
    if (tool === 'laser' && (e.buttons || e.pointerType === 'mouse')) { laser.push([x, y, performance.now()]); if (laser.length > 60) laser = laser.slice(-60); draw(); return; }
    if (!drawing) return;
    if (drawing.t === 'shape') {
      var a = drawing.p[0]; if ((drawing.s === 'line' || drawing.s === 'arrow')) { var dx = x - a[0], dy = y - a[1]; if (Math.abs(dy) < Math.abs(dx) * .06) y = a[1]; else if (Math.abs(dx) < Math.abs(dy) * .06) x = a[0]; }
      drawing.p[1] = [x, y];
    } else { var ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!ev.length) ev = [e]; ev.forEach(function (q) { drawing.p.push(P(q)); }); }
    draw();
  });
  function up() {
    if (!drawing) return; var o = drawing; drawing = null;
    if (o.t === 'shape' && Math.hypot(o.p[1][0] - o.p[0][0], o.p[1][1] - o.p[0][1]) < 4) { draw(); return; }
    push(o); undoLog.push({ k: key(), o: o });
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function undo() {
    var k = key();
    for (var i = undoLog.length - 1; i >= 0; i--) {
      var u = undoLog[i]; if (u.k !== k) continue; undoLog.splice(i, 1); var l = list();
      if (u.erased) l.push(u.o); else { var j = l.lastIndexOf(u.o); if (j >= 0) l.splice(j, 1); }
      (redo[k] = redo[k] || []).push(u); draw(); return;
    }
    var l2 = list(); if (l2.length) { var o = l2.pop(); (redo[k] = redo[k] || []).push({ k: k, o: o }); draw(); }
  }
  function redoF() {
    var k = key(), r = redo[k] || [], u = r.pop(); if (!u) return; var l = list();
    if (u.erased) { var j = l.lastIndexOf(u.o); if (j >= 0) l.splice(j, 1); } else l.push(u.o);
    undoLog.push(u); draw();
  }
  function setTool(t) {
    tool = t; Array.prototype.forEach.call(tb.querySelectorAll('[data-tool]'), function (b) { b.classList.toggle('sel', b.dataset.tool === t); });
    cv.classList.toggle('on', t !== 'mouse'); cv.style.cursor = { pen: 'crosshair', hl: 'crosshair', shape: 'crosshair', text: 'text', eraser: 'cell', laser: 'none', spot: 'pointer' }[t] || 'default'; closePops();
  }
  function closePops() { popc.classList.remove('on'); pops.classList.remove('on'); }
  function place(pop, btn) { var r = btn.getBoundingClientRect(); pop.style.left = (r.right + 8) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.top)) + 'px'; }
  var SH = { rect: '⬜', ellipse: '⭕', tri: '🔺', line: '／', arrow: '➚' };
  function renderPops() {
    popc.innerHTML = PAL.map(function (c) { return '<button data-c="' + c + '" class="' + (c === color ? 'sel' : '') + '" style="background:' + c + '" aria-label="لون"></button>'; }).join('') +
      SIZES.map(function (w) { return '<button data-w="' + w + '" class="' + (w === size ? 'sel' : '') + '" aria-label="سمك"><span style="width:' + (w + 4) + 'px;height:' + (w + 4) + 'px;border-radius:50%;background:' + color + ';display:block"></span></button>'; }).join('');
    pops.innerHTML = Object.keys(SH).map(function (k) { return '<button data-s="' + k + '" class="' + (k === shape ? 'sel' : '') + '">' + SH[k] + '</button>'; }).join('');
    document.getElementById('vt-cur').style.background = color;
  }
  popc.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.c) color = b.dataset.c; if (b.dataset.w) size = +b.dataset.w; renderPops(); if (tool === 'mouse') setTool('pen'); closePops(); };
  pops.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; shape = b.dataset.s; document.getElementById('vt-shape').textContent = SH[shape]; renderPops(); setTool('shape'); };
  tb.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; b.blur();
    if (b.id === 'vt-shape') { setTool('shape'); renderPops(); pops.classList.add('on'); popc.classList.remove('on'); place(pops, b); return; }
    if (b.dataset.tool) { setTool(b.dataset.tool); return; }
    if (b.id === 'vt-color') { renderPops(); var on = !popc.classList.contains('on'); closePops(); if (on) { popc.classList.add('on'); place(popc, b); } return; }
    if (b.id === 'vt-undo') undo(); if (b.id === 'vt-redo') redoF();
    if (b.id === 'vt-clear') { var l = list(); if (l.length) { l.forEach(function (o) { undoLog.push({ k: key(), o: o, erased: true }); }); store[key()] = []; draw(); } }
    if (b.id === 'vt-min') { tb.classList.toggle('min'); if (tb.classList.contains('min')) setTool('mouse'); try { localStorage.setItem('vt.min', tb.classList.contains('min') ? '1' : ''); } catch (z) {} }
  });
  /* drag by the grip */
  var grip = document.getElementById('vt-grip'), dg = null, PK = 'vt.pos';
  function clamp() { var r = tb.getBoundingClientRect(); tb.style.left = Math.max(0, Math.min(innerWidth - r.width, r.left)) + 'px'; tb.style.top = Math.max(0, Math.min(innerHeight - 60, r.top)) + 'px'; }
  grip.addEventListener('pointerdown', function (e) { var r = tb.getBoundingClientRect(); dg = [e.clientX - r.left, e.clientY - r.top]; try { grip.setPointerCapture(e.pointerId); } catch (z) {} e.preventDefault(); });
  grip.addEventListener('pointermove', function (e) { if (!dg) return; tb.style.left = (e.clientX - dg[0]) + 'px'; tb.style.top = (e.clientY - dg[1]) + 'px'; clamp(); closePops(); });
  grip.addEventListener('pointerup', function () { if (dg) { dg = null; try { localStorage.setItem(PK, JSON.stringify({ x: parseFloat(tb.style.left), y: parseFloat(tb.style.top) })); } catch (z) {} } });
  try { var sv = JSON.parse(localStorage.getItem(PK) || 'null'); if (sv && isFinite(sv.x)) { tb.style.left = sv.x + 'px'; tb.style.top = sv.y + 'px'; clamp(); } if (localStorage.getItem('vt.min')) tb.classList.add('min'); } catch (z) {}
  addEventListener('resize', function () { clamp(); fit(); });
  addEventListener('scroll', function () { draw(); }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'Escape' && tool !== 'mouse') setTool('mouse');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redoF() : undo(); }
  });
  new MutationObserver(function () { clearTimeout(window.__vth); window.__vth = setTimeout(function () { var k = key(); if (k !== lastKey) { lastKey = k; drawing = null; draw(); } }, 60); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  lastKey = key(); renderPops(); fit();
  window.__tl = window.__tl || {}; window.__tl.strokes = function () { return list().length; };
  Object.defineProperty(window.__tl, 'tool', { get: function () { return tool; }, configurable: true });
})();
