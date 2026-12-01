/* Presentation tools for the unit 5 deck: pens, highlighters, eraser, undo/redo, activity timer. */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('a')) return;
  var AR = '٠١٢٣٤٥٦٧٨٩', ar = function (s) { return String(s).replace(/\d/g, function (d) { return AR[d]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var css = document.createElement('style');
  css.textContent = '' +
    '.tl-bar{position:fixed;top:58px;left:8px;right:8px;margin:0 auto;width:fit-content;z-index:50;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:calc(100vw - 16px);gap:5px;background:var(--card,#fff);color:var(--ink,#1d2b36);border:2px solid var(--pri,#15607e);border-radius:14px;padding:4px 8px;box-shadow:0 6px 18px rgba(0,0,0,.25);font:600 14px/1 inherit;direction:rtl}' +
    '.tl-bar.min{padding:4px}.tl-bar.min>*:not(.tl-tog){display:none}' +
    '.tl-bar button{font:inherit;color:inherit;background:var(--tint,#eef4f7);border:2px solid transparent;border-radius:10px;min-height:32px;min-width:32px;padding:2px 8px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px}' +
    '.tl-bar button:hover{border-color:var(--bd,#bbb)}.tl-bar button.on{border-color:var(--pri,#15607e);background:var(--pri,#15607e);color:#fff}.tl-bar button:disabled{opacity:.4;cursor:default}' +
    '.tl-bar .sw{width:24px;height:24px;min-width:24px;min-height:24px;padding:0;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--bd,#bbb)}.tl-bar .sw.on{box-shadow:0 0 0 3px var(--ink,#1d2b36);background:var(--c)}.tl-bar .sw{background:var(--c)}' +
    '.tl-sep{width:2px;align-self:stretch;background:var(--bd,#ccc);margin:0 2px}' +
    '.tl-t{font:800 18px/1 inherit;min-width:62px;text-align:center;font-variant-numeric:tabular-nums}.tl-t.low{color:#c62828;animation:tlp .8s infinite}.tl-t.end{color:#fff;background:#c62828;border-radius:8px;padding:6px 8px}' +
    '@keyframes tlp{50%{opacity:.4}}' +
    '.tl-cv{position:fixed;inset:0;z-index:45;width:100vw;height:100vh;pointer-events:none;touch-action:none}.tl-cv.act{pointer-events:auto;cursor:crosshair}' +
    '.tl-big{position:fixed;inset:0;z-index:48;display:none;align-items:center;justify-content:center;background:rgba(10,20,30,.55);font:900 min(32vw,260px)/1 inherit;color:#fff;font-variant-numeric:tabular-nums;pointer-events:none}.tl-big.on{display:flex}.tl-big.end{background:rgba(198,40,40,.75);font-size:min(14vw,120px)}' +
    '@media print{.tl-bar,.tl-cv,.tl-big{display:none!important}}';
  document.head.appendChild(css);

  var COLORS = { pen: ['#111111', '#1565c0', '#d32f2f', '#2e7d32'], hl: ['#ffeb3b', '#76ff03', '#ff80ab', '#40c4ff'] };
  var tool = 'move', color = { pen: COLORS.pen[1], hl: COLORS.hl[0] }, size = { pen: 4, hl: 22, er: 30 };
  var data = {};            // slide id -> {s:[strokes], r:[redo]}
  var cv = document.createElement('canvas'); cv.className = 'tl-cv'; document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), dpr = Math.max(1, window.devicePixelRatio || 1);
  var bar = document.createElement('div'); bar.className = 'tl-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'أدوات الكتابة والمؤقت');
  document.body.appendChild(bar);

  function sw(kind) { return COLORS[kind].map(function (c) { return '<button class="sw" data-k="' + kind + '" data-c="' + c + '" style="--c:' + c + '" aria-label="لون"></button>'; }).join(''); }
  bar.innerHTML =
    '<button class="tl-tog" data-a="tog" title="إخفاء/إظهار الأدوات">✎</button>' +
    '<button data-t="move" class="on" title="تحريك الصفحة والضغط على الأزرار">تحريك</button>' +
    '<button data-t="pen">قلم</button>' + sw('pen') +
    '<span class="tl-sep"></span>' +
    '<button data-t="hl">تحديد</button>' + sw('hl') +
    '<span class="tl-sep"></span>' +
    '<button data-t="er">ممحاة</button>' +
    '<button data-a="undo" title="تراجع">↶ تراجع</button><button data-a="redo" title="إعادة">↷ إعادة</button><button data-a="clear">مسح</button>' +
    '<span class="tl-sep"></span>' +
    '<button data-m="1">١ د</button><button data-m="3">٣ د</button><button data-m="5">٥ د</button><button data-m="10">١٠ د</button>' +
    '<span class="tl-t" id="tl-t">٠٠:٠٠</span><button data-a="tgo">ابدأ</button><button data-a="trs" title="تصفير المؤقت">↺</button><button data-a="tbig" title="تكبير المؤقت على الشاشة">⛶</button>';

  function slideId() { var s = $('.slide.on'); return s ? s.id : 'home'; }
  function cur() { var k = slideId(); return data[k] || (data[k] = { s: [], r: [] }); }
  function size_() { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); redraw(); }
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
    var k = tool, w = k === 'pen' ? size.pen : k === 'hl' ? size.hl : size.er;
    drawing = { k: k, c: k === 'er' ? '#000' : color[k], w: w, p: [[e.clientX + sx(), e.clientY + sy()]] };
    cur().s.push(drawing); cur().r = []; redraw();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drawing) return; e.preventDefault();
    var ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!ev.length) ev = [e];
    ev.forEach(function (q) { drawing.p.push([q.clientX + sx(), q.clientY + sy()]); });
    redraw();
  });
  function end() { drawing = null; upd(); }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  addEventListener('scroll', function () { redraw(); }, { passive: true });
  addEventListener('resize', size_);

  function setTool(t) {
    tool = t; $$('[data-t]', bar).forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    cv.classList.toggle('act', t !== 'move');
    $$('.sw', bar).forEach(function (b) { b.classList.toggle('on', color[b.dataset.k] === b.dataset.c && (t === b.dataset.k)); });
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { setTool(b.dataset.t); return; }
    if (b.classList.contains('sw')) { color[b.dataset.k] = b.dataset.c; setTool(b.dataset.k); return; }
    var a = b.dataset.a, d = cur();
    if (a === 'tog') { bar.classList.toggle('min'); if (bar.classList.contains('min')) setTool('move'); document.body.classList.toggle('tl-pad', !bar.classList.contains('min')); return; }
    if (a === 'undo' && d.s.length) { d.r.push(d.s.pop()); redraw(); }
    if (a === 'redo' && d.r.length) { d.s.push(d.r.pop()); redraw(); }
    if (a === 'clear' && d.s.length) { d.r = d.s.slice().reverse().concat(d.r).slice(0, 200); d.s = []; redraw(); }
    if (b.dataset.m) { setTimer(+b.dataset.m * 60); }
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
  document.body.classList.add('tl-pad'); size_(); show(); setTool('move');
  window.__tl = { get tool() { return tool; }, strokes: function () { return cur().s.length; }, left: function () { return left; }, setTimer: setTimer };
})();
