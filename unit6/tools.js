/* Presentation tools for the unit 5 deck: pens, highlighters, eraser, undo/redo, activity timer. */
(function () {
  'use strict';
  var QS = new URLSearchParams(location.search); if (QS.get('a') || QS.get('q')) return;
  var HOST = document.querySelector('header') || document.getElementById('bar'); if (!HOST) return; var IS6 = HOST.id === 'bar';
  var AR = '٠١٢٣٤٥٦٧٨٩', ar = function (s) { return String(s).replace(/\d/g, function (d) { return AR[d]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var css = document.createElement('style');
  css.textContent = '' +
    '.tl-bar{flex:1 1 auto;display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:flex-end;color:#fff;font-weight:600;font-size:14px;line-height:1;direction:rtl;min-width:0}' +
    '.tl-bar.min>*:not(.tl-tog){display:none}' +
    '.tl-bar button{font-family:inherit;font-weight:600;font-size:14px;line-height:1;color:#fff;background:rgba(255,255,255,.18);border:2px solid transparent;border-radius:9px;min-height:32px;min-width:32px;padding:2px 8px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}' +
    '.tl-bar button:hover{border-color:rgba(255,255,255,.7)}.tl-bar button.on{background:var(--acc,#f5b800);color:#1d2b36;border-color:var(--acc,#f5b800)}.tl-bar button:disabled{opacity:.4;cursor:default}' +
    '.tl-bar .sw{width:22px;height:22px;min-width:22px;min-height:22px;padding:0;border-radius:50%;border:2px solid #fff;background:var(--c)}.tl-bar .sw.on{box-shadow:0 0 0 3px var(--acc,#f5b800);background:var(--c);border-color:#fff}' +
    '.tl-dg{display:none;cursor:grab;touch-action:none;font-size:20px;padding:0 6px;user-select:none;align-items:center}.tl-bar.fl{position:fixed;z-index:80;background:rgba(18,49,63,.97);border-radius:14px;padding:6px 8px;box-shadow:0 8px 28px rgba(0,0,0,.45);width:min(920px,97vw);overflow:visible!important;flex-wrap:wrap!important;justify-content:flex-start!important}.tl-bar.fl .tl-dg{display:inline-flex}.tl-bar.min>.tl-dg,.tl-bar.min>.tl-fl{display:inline-flex!important}.tl-bar.min:not(.fl)>.tl-dg{display:none!important}' +
    '.tl-sep{width:2px;align-self:stretch;background:rgba(255,255,255,.35);margin:2px 1px}' +
    '.tl-t{font-weight:800;font-size:18px;line-height:1;min-width:58px;text-align:center;font-variant-numeric:tabular-nums}.tl-t.low{color:#ffd54f;animation:tlp .8s infinite}.tl-t.end{color:#fff;background:#c62828;border-radius:8px;padding:6px 8px}' +
    '@keyframes tlp{50%{opacity:.4}}' +
    '.tl-cv{position:fixed;inset:0;z-index:4;width:100vw;height:100vh;pointer-events:none;touch-action:none}.tl-cv.act{pointer-events:auto;cursor:crosshair}' +
    'header{flex-wrap:wrap}header h1{flex:0 1 auto!important}' +
    '.tl-big{position:fixed;inset:0;z-index:48;display:none;align-items:center;justify-content:center;background:rgba(10,20,30,.6);font-weight:900;font-size:min(32vw,260px);line-height:1;color:#fff;font-variant-numeric:tabular-nums;pointer-events:none}.tl-big.on{display:flex}.tl-big.end{background:rgba(198,40,40,.8);font-size:min(14vw,120px)}' +
    '.tl-bar button,.tl-t{white-space:nowrap;flex:none}#bar .t,#bar #ctx{display:none!important}#bar{overflow:hidden}#bar .tl-bar{gap:4px}#bar .tl-bar button{padding:2px 5px;min-width:28px}#bar .tl-bar [data-m="10"]{display:none}' +
    '@media print{.tl-bar,.tl-cv,.tl-big{display:none!important}}';
  document.head.appendChild(css);

  var COLORS = { pen: ['#111111', '#1565c0', '#d32f2f', '#2e7d32'], hl: ['#ffeb3b', '#76ff03', '#ff80ab', '#40c4ff'] };
  var tool = 'move', color = { pen: COLORS.pen[1], hl: COLORS.hl[0] }, size = { pen: 4, hl: 22, er: 30 };
  var data = {};            // slide id -> {s:[strokes], r:[redo]}
  var cv = document.createElement('canvas'); cv.className = 'tl-cv'; document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), dpr = Math.max(1, window.devicePixelRatio || 1);
  var bar = document.createElement('div'); bar.className = 'tl-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'أدوات الكتابة والمؤقت');
  if (IS6) { var sp = HOST.querySelector('.sp'); if (sp) sp.style.flex = '0 0 0'; HOST.insertBefore(bar, sp || HOST.firstChild); bar.style.cssText += ';flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;justify-content:flex-start'; cv.style.zIndex = 15; } else HOST.appendChild(bar);

  function sw(kind) { return COLORS[kind].map(function (c) { return '<button class="sw" data-k="' + kind + '" data-c="' + c + '" style="--c:' + c + '" aria-label="لون"></button>'; }).join(''); }
  bar.innerHTML =
    '<span class="tl-dg" title="اسحبي لتحريك الشريط">⠿</span><button class="tl-tog" data-a="tog" title="إخفاء/إظهار الأدوات">✎</button>' +
    '<button class="tl-fl" data-a="fl" title="فكّ الشريط ليتحرك معك أينما كنتِ على الشاشة">↗ تحريك</button>' +
    '<button data-a="fs" id="tl-fs">ملء الشاشة</button><span class="tl-sep"></span>' +
    '<button data-t="move" class="on" title="تحريك الصفحة والضغط على الأزرار">تحريك</button>' +
    '<button data-t="pen">قلم</button><button data-t="ln" title="خط مستقيم: اسحبي من نقطة إلى أخرى">╱ خط</button>' + sw('pen') +
    '<span class="tl-sep"></span>' +
    '<button data-t="hl">تحديد</button>' + sw('hl') +
    '<span class="tl-sep"></span>' +
    '<button data-t="er">ممحاة</button>' +
    '<button data-a="undo" title="تراجع">↶ تراجع</button><button data-a="redo" title="إعادة">↷ إعادة</button><button data-a="clear">مسح</button>' +
    '<span class="tl-sep"></span>' +
    '<button data-m="1">١ د</button><button data-m="3">٣ د</button><button data-m="5">٥ د</button><button data-m="10">١٠ د</button>' +
    '<span class="tl-t" id="tl-t">٠٠:٠٠</span><button data-a="tgo">ابدأ</button><button data-a="trs" title="تصفير المؤقت">↺</button><button data-a="tbig" title="تكبير المؤقت على الشاشة">تكبير</button>';

  if (IS6) { var fb = $('#tl-fs', bar); if (fb) { if (fb.nextSibling) fb.nextSibling.remove(); fb.remove(); } }
  function slideId() { var s = $('.slide.on'); return s ? s.id : 'home'; }
  function cur() { var k = slideId(); return data[k] || (data[k] = { s: [], r: [] }); }
  function size_() { dpr = Math.max(1, window.devicePixelRatio || 1); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); redraw(); }
  function pt(q) { var R = cv.getBoundingClientRect(); return [q.clientX - R.left + sx(), q.clientY - R.top + sy()]; }
  var sx = function () { return window.pageXOffset || 0; }, sy = function () { return window.pageYOffset || 0; };
  function path(st) {
    ctx.save(); ctx.scale(dpr, dpr);
    ctx.lineCap = st.k === 'hl' ? 'butt' : 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = st.w;
    ctx.strokeStyle = st.c; ctx.globalAlpha = st.k === 'hl' ? 0.38 : 1;
    ctx.globalCompositeOperation = st.k === 'er' ? 'destination-out' : 'source-over';
    ctx.beginPath(); var ox = sx(), oy = sy();
    st.p.forEach(function (q, i) { var x = q[0] - ox, y = q[1] - oy; if (i === 0) { ctx.moveTo(x, y); if (st.p.length === 1) ctx.lineTo(x + 0.01, y); } else ctx.lineTo(x, y); });
    ctx.stroke(); ctx.restore();
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); cur().s.forEach(path); upd(); }
  function upd() { var d = cur(); $('[data-a=undo]', bar).disabled = !d.s.length; $('[data-a=redo]', bar).disabled = !d.r.length; $('[data-a=clear]', bar).disabled = !d.s.length; }

  var drawing = null;
  cv.addEventListener('pointerdown', function (e) {
    if (tool === 'move') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    var ln = tool === 'ln', k = ln ? 'pen' : tool, w = k === 'pen' ? size.pen : k === 'hl' ? size.hl : size.er, a0 = pt(e);
    drawing = { k: k, c: k === 'er' ? '#000' : color[k], w: w, p: ln ? [a0, a0.slice()] : [a0], ln: ln };
    cur().s.push(drawing); cur().r = []; redraw();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drawing) return; e.preventDefault();
    if (drawing.ln) {
      var a = drawing.p[0], b = pt(e), dx = b[0] - a[0], dy = b[1] - a[1];
      if (Math.abs(dy) < Math.abs(dx) * 0.06) b[1] = a[1]; else if (Math.abs(dx) < Math.abs(dy) * 0.06) b[0] = a[0];
      drawing.p[1] = b; redraw(); return;
    }
    var ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!ev.length) ev = [e];
    ev.forEach(function (q) { drawing.p.push(pt(q)); });
    redraw();
  });
  function end() { drawing = null; upd(); }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  addEventListener('scroll', function () { redraw(); }, { passive: true });
  addEventListener('resize', size_);

  function setTool(t) {
    tool = t; $$('[data-t]', bar).forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    cv.classList.toggle('act', t !== 'move');
    $$('.sw', bar).forEach(function (b) { b.classList.toggle('on', color[b.dataset.k] === b.dataset.c && (t === b.dataset.k || (t === 'ln' && b.dataset.k === 'pen'))); });
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { setTool(b.dataset.t); return; }
    if (b.classList.contains('sw')) { color[b.dataset.k] = b.dataset.c; setTool(tool === 'ln' && b.dataset.k === 'pen' ? 'ln' : b.dataset.k); return; }
    b.blur(); var a = b.dataset.a, d = cur();
    if (a === 'fl') { setFloat(!bar.classList.contains('fl')); return; }
    if (a === 'tog') { bar.classList.toggle('min'); if (bar.classList.contains('min')) setTool('move'); return; }
    if (a === 'undo' && d.s.length) { d.r.push(d.s.pop()); redraw(); }
    if (a === 'redo' && d.r.length) { d.s.push(d.r.pop()); redraw(); }
    if (a === 'clear' && d.s.length) { d.r = d.s.slice().reverse().concat(d.r).slice(0, 200); d.s = []; redraw(); }
    if (b.dataset.m) { setTimer(+b.dataset.m * 60); }
    if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (x) {} }
    if (a === 'tgo') toggleTimer();
    if (a === 'trs') { setTimer(base); }
    if (a === 'tbig') { big.classList.toggle('on'); b.classList.toggle('on', big.classList.contains('on')); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('[data-a=undo]', bar).click(); }
    if (e.key === 'Escape' && tool !== 'move') setTool('move');
  });
  new MutationObserver(function () { clearTimeout(window.__tlh); window.__tlh = setTimeout(redraw, 60); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: false });

  /* floating / docked toolbar */
  var home = { p: bar.parentNode, n: bar.nextSibling }, dockCss = bar.style.cssText, FK = 'tl.float';
  function clampPos() { var r = bar.getBoundingClientRect(); bar.style.left = Math.max(0, Math.min(innerWidth - r.width, r.left)) + 'px'; bar.style.top = Math.max(0, Math.min(innerHeight - 40, r.top)) + 'px'; }
  function setFloat(on, x, y) {
    var b = $('[data-a=fl]', bar);
    if (on) {
      var r0 = bar.getBoundingClientRect(); document.body.appendChild(bar); bar.classList.add('fl');
      bar.style.cssText = 'left:' + (x != null ? x : Math.max(8, innerWidth - 12 - Math.min(innerWidth * 0.9, 900))) + 'px;top:' + (y != null ? y : Math.max(8, r0.bottom + 8)) + 'px';
      b.textContent = '📌 تثبيت'; clampPos();
    } else {
      bar.classList.remove('fl'); bar.style.cssText = dockCss; home.p.insertBefore(bar, home.n && home.n.parentNode === home.p ? home.n : null); b.textContent = '↗ تحريك';
    }
    try { localStorage.setItem(FK, on ? JSON.stringify({ x: parseFloat(bar.style.left), y: parseFloat(bar.style.top) }) : ''); } catch (x_) {}
    size_();
  }
  var drag = null;
  bar.addEventListener('pointerdown', function (e) {
    if (!bar.classList.contains('fl') || (e.target !== bar && !e.target.classList.contains('tl-dg') && !e.target.classList.contains('tl-sep'))) return;
    var r = bar.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { bar.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
  });
  bar.addEventListener('pointermove', function (e) { if (!drag) return; bar.style.left = (e.clientX - drag.dx) + 'px'; bar.style.top = (e.clientY - drag.dy) + 'px'; clampPos(); });
  bar.addEventListener('pointerup', function () { if (drag) { drag = null; try { localStorage.setItem(FK, JSON.stringify({ x: parseFloat(bar.style.left), y: parseFloat(bar.style.top) })); } catch (x) {} } });
  addEventListener('resize', function () { if (bar.classList.contains('fl')) clampPos(); });
  try { var sv = JSON.parse(localStorage.getItem(FK) || 'null'); if (sv && isFinite(sv.x)) setFloat(true, sv.x, sv.y); } catch (x) {}

  /* timer */
  var base = 300, left = 300, run = false, tid = null, endAt = 0, big = document.createElement('div'); big.className = 'tl-big'; document.body.appendChild(big);
  function fmt(s) { s = Math.max(0, Math.ceil(s)); var m = Math.floor(s / 60), r = s % 60; return ar((m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r); }
  function show() {
    var t = $('#tl-t'), done = left <= 0 && base > 0;
    t.textContent = done ? 'انتهى' : fmt(left); t.className = 'tl-t' + (done ? ' end' : (run && left <= 10 ? ' low' : ''));
    big.textContent = done ? 'انتهى الوقت' : fmt(left); big.className = 'tl-big' + (big.classList.contains('on') ? ' on' : '') + (done ? ' end' : '');
    $('[data-a=tgo]', bar).textContent = run ? 'إيقاف' : 'ابدأ';
  }
  function beep() {
    try { var A = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.35, 0.7].forEach(function (d) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; o.connect(g); g.connect(A.destination); g.gain.setValueAtTime(0.25, A.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, A.currentTime + d + 0.28); o.start(A.currentTime + d); o.stop(A.currentTime + d + 0.3); }); } catch (e) {}
  }
  function setTimer(sec) { run = false; clearInterval(tid); base = sec; left = sec; show(); }
  function toggleTimer() {
    if (run) { run = false; clearInterval(tid); show(); return; }
    if (left <= 0) left = base; run = true; endAt = Date.now() + left * 1000;
    tid = setInterval(function () { left = (endAt - Date.now()) / 1000; if (left <= 0) { left = 0; run = false; clearInterval(tid); beep(); } show(); }, 250); show();
  }
  size_(); show(); setTool('move');
  window.__tl = { get tool() { return tool; }, strokes: function () { return cur().s.length; }, left: function () { return left; }, setTimer: setTimer };
})();
