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

  var bar = document.createElement('div'); bar.className = 'tl-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'أدوات الكتابة والمؤقت');
  if (IS6) { var sp = HOST.querySelector('.sp'); if (sp) sp.style.flex = '0 0 0'; HOST.insertBefore(bar, sp || HOST.firstChild); bar.style.cssText += ';flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;justify-content:flex-start'; } else HOST.appendChild(bar);

  bar.innerHTML =
    '<button class="tl-tog" data-a="tog" title="إخفاء/إظهار المؤقت">⏱</button>' +
    '<button data-a="fs" id="tl-fs">ملء الشاشة</button><span class="tl-sep"></span>' +
    '<button data-m="1">١ د</button><button data-m="3">٣ د</button><button data-m="5">٥ د</button><button data-m="10">١٠ د</button>' +
    '<span class="tl-t" id="tl-t">٠٠:٠٠</span><button data-a="tgo">ابدأ</button><button data-a="trs" title="تصفير المؤقت">↺</button><button data-a="tbig" title="تكبير المؤقت على الشاشة">تكبير</button>';
  if (IS6) { var fb = $('#tl-fs', bar); if (fb) { if (fb.nextSibling) fb.nextSibling.remove(); fb.remove(); } }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; b.blur();
    var a = b.dataset.a;
    if (a === 'tog') { bar.classList.toggle('min'); return; }
    if (b.dataset.m) { setTimer(+b.dataset.m * 60); }
    if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (x) {} }
    if (a === 'tgo') toggleTimer();
    if (a === 'trs') { setTimer(base); }
    if (a === 'tbig') { big.classList.toggle('on'); b.classList.toggle('on', big.classList.contains('on')); }
  });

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
  show();
  window.__tl = { left: function () { return left; }, setTimer: setTimer };
})();
