/* roulette.js — random student picker. Roulette.open(function(){ return ['name',...] }) */
(function () {
  var css = '.rl-ov{position:fixed;inset:0;z-index:290;background:rgba(18,49,63,.86);display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;direction:rtl;font-family:inherit}' +
    '.rl-ov.on{display:flex}.rl-box{position:relative;width:min(78vh,92vw);aspect-ratio:1}.rl-box canvas{width:100%;height:100%}' +
    '.rl-ptr{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:46px;color:#ffd000;text-shadow:0 2px 6px #000;line-height:1}' +
    '.rl-win{min-height:54px;font-size:40px;font-weight:900;color:#ffd000;text-align:center}' +
    '.rl-b{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.rl-b button{border:0;border-radius:14px;font:inherit;font-weight:800;font-size:20px;padding:10px 24px;cursor:pointer;background:#fff;color:#12313f}' +
    '.rl-b .go{background:#ffd000}.rl-b button:disabled{opacity:.5;cursor:default}';
  var COLS = ['#e4553b', '#1b6e8f', '#f0a500', '#2e9e6b', '#8a56c2', '#d6249f', '#3a86ff', '#6c8e23'];
  var ov, cv, ctx, names = [], ang = 0, spinning = false, last = -1, getNames, out = [];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function pool() { return names.filter(function (n) { return out.indexOf(n) < 0; }); }
  function draw() {
    var P = pool(), S = cv.width, R = S / 2 - 6, n = P.length;
    ctx.clearRect(0, 0, S, S); ctx.save(); ctx.translate(S / 2, S / 2);
    if (!n) { ctx.fillStyle = '#fff'; ctx.font = '700 ' + S / 16 + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('لا توجد أسماء', 0, 0); ctx.restore(); return; }
    ctx.rotate(ang);
    for (var i = 0; i < n; i++) {
      var a0 = i * 2 * Math.PI / n - Math.PI / 2, a1 = (i + 1) * 2 * Math.PI / n - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath(); ctx.fillStyle = COLS[i % COLS.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.rotate((a0 + a1) / 2); ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.direction = 'rtl';
      var fs = Math.max(14, Math.min(S / 14, (2 * Math.PI * R / n) * .55)); ctx.font = '800 ' + fs + 'px sans-serif'; ctx.fillText(P[i], R - 18, fs / 3); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, S / 20, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  }
  function build() {
    if (ov) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement('div'); ov.className = 'rl-ov';
    ov.innerHTML = '<div class="rl-box"><span class="rl-ptr">▼</span><canvas width="800" height="800"></canvas></div><div class="rl-win"></div><div class="rl-b"><button class="go">🎡 دوّري العجلة</button><button data-rm disabled>إخراج الفائزة من العجلة</button><button data-rs>إعادة كل الأسماء</button><button data-x>إغلاق</button></div>';
    document.body.appendChild(ov); cv = ov.querySelector('canvas'); ctx = cv.getContext('2d');
    ov.querySelector('.go').onclick = spin;
    ov.querySelector('[data-x]').onclick = function () { ov.classList.remove('on'); };
    ov.querySelector('[data-rs]').onclick = function () { out = []; last = -1; ov.querySelector('.rl-win').textContent = ''; ov.querySelector('[data-rm]').disabled = true; draw(); };
    ov.querySelector('[data-rm]').onclick = function () { var w = ov.querySelector('.rl-win').dataset.w; if (w) out.push(w); ov.querySelector('.rl-win').textContent = ''; ov.querySelector('.rl-win').dataset.w = ''; ov.querySelector('[data-rm]').disabled = true; draw(); };
  }
  function spin() {
    if (spinning) return; var P = pool(); if (!P.length) return;
    var win = ov.querySelector('.rl-win'); win.textContent = ''; win.dataset.w = ''; ov.querySelector('[data-rm]').disabled = true;
    var n = P.length, k = Math.floor(Math.random() * n), seg = 2 * Math.PI / n;
    // pointer is at top (angle -90deg => segment i centre at i*seg + seg/2 from top)
    var target = -(k * seg + seg / 2) + (Math.random() - .5) * seg * .7, turns = 6 + Math.floor(Math.random() * 3);
    var from = ang % (2 * Math.PI), to = target - turns * 2 * Math.PI, t0 = performance.now(), dur = 5200; spinning = true;
    (function f(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); ang = from + (to - from) * e; draw();
      if (p < 1) requestAnimationFrame(f); else { spinning = false; win.textContent = '🎉 ' + P[k]; win.dataset.w = P[k]; ov.querySelector('[data-rm]').disabled = false; }
    })(t0);
  }
  window.Roulette = { open: function (fn) { build(); getNames = fn; var a = (fn() || []).slice(); names = a; out = out.filter(function (x) { return a.indexOf(x) >= 0; }); ov.classList.add('on'); var w = ov.querySelector('.rl-win'); if (!a.length) w.textContent = 'لم تدخل أي طالبة بعد'; else if (!w.dataset.w) w.textContent = ''; draw(); } };
})();
