/* "الشرائح" button: opens a grid of every slide and jumps to the chosen one (used by unit5 and unit6). */
(function () {
  'use strict';
  var QS = new URLSearchParams(location.search); if (QS.get('a') || QS.get('q')) return;
  var AR = '٠١٢٣٤٥٦٧٨٩', ar = function (s) { return String(s).replace(/\d/g, function (d) { return AR[d]; }); };
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide')); if (slides.length < 2) return;
  var U6 = !!document.getElementById('bar');
  var T6 = { title: 'غلاف الوحدة السادسة', cmp: 'الشكل المركّب', frm: 'تذكّر: قوانين المساحة', ex1: 'تمرين ١: منحنى من أنصاف دوائر', ex2a: 'تمرين ٢ (أ): مربعات وقطاعات', ex2b: 'تمرين ٢ (ب): ستة مربعات وقطاعات', q2: 'تقويم فردي ٢', q1: 'تقويم فردي ١', ex4: 'تمرين ٤: مثلثات وأرباع دوائر', ex4b: 'تمرين ٤: طريقة ثانية (دائرة − مربع)', q3: 'تقويم فردي ٣', lb1: 'لوحة الصدارة', w12: 'غلاف: الأسبوع الثاني عشر', q6: 'شريط الذكريات ١', q7: 'شريط الذكريات ٢', sa: 'المساحة الكلية لمجسم', cube: 'تمرين ١: المكعب وقطعه', q4: 'تقويم فردي ٤', qcyl: 'تمرين ٢ (أ): ربع أسطوانة', stair: 'تمرين ٢ (ب): الأسطوانة المقسّمة', vol: 'حجم المنشور والأسطوانة', q5: 'تقويم فردي ٥: الخزّان', lb2: 'لوحة الصدارة' };
  function title(s, i) {
    if (U6 && T6[s.dataset.k]) return T6[s.dataset.k];
    if (s.dataset.t) return s.dataset.t;
    var e = s.querySelector('.kicker .pill,h1,h2,h3,.pill'); return e ? e.textContent.trim().replace(/\s+/g, ' ').slice(0, 48) : 'شريحة ' + (i + 1);
  }
  function curIndex() { for (var i = 0; i < slides.length; i++) if (slides[i].classList.contains('on')) return i; return 0; }
  function jump(i) {
    if (U6) { if (window.__goSlide) window.__goSlide(i); }
    else if (window.nav) window.nav(slides[i].id);
  }

  var css = document.createElement('style');
  css.textContent = '.tl-bar.min>.tl-jb{display:inline-flex!important}' +
    '.tl-jp{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(10,20,30,.62);direction:rtl;font-family:inherit}.tl-jp.on{display:flex}' +
    '.tl-jp .pn{background:#fffdf6;color:#12313f;border-radius:18px;padding:16px 18px 18px;width:min(940px,94vw);max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.tl-jp h3{margin:0 0 12px;font-size:20px;display:flex;justify-content:space-between;align-items:center}.tl-jp h3 button{font:inherit;font-size:15px;border:0;border-radius:9px;padding:6px 14px;background:#e8eef2;color:#12313f;cursor:pointer}' +
    '.tl-jp .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px}' +
    '.tl-jp .it{font:inherit;font-weight:600;font-size:15px;line-height:1.35;text-align:right;display:flex;gap:9px;align-items:center;background:#fff;color:#12313f;border:2px solid #d9e2e8;border-radius:12px;padding:8px 10px;cursor:pointer;min-height:48px}' +
    '.tl-jp .it:hover,.tl-jp .it:focus-visible{border-color:#1d6f8c;outline:none}.tl-jp .it.cu{background:#fff3c4;border-color:#f5b800}' +
    '.tl-jp .it b{flex:none;min-width:30px;height:30px;border-radius:50%;background:#1d6f8c;color:#fff;display:grid;place-items:center;font-size:14px}.tl-jp .it.jq b{background:#e4553b}.tl-jp .it.jl b{background:#f5b800;color:#1d2b36}' +
    '@media print{.tl-jp{display:none!important}}';
  document.head.appendChild(css);

  var ov = document.createElement('div'); ov.className = 'tl-jp'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'الانتقال إلى شريحة');
  document.body.appendChild(ov);
  function close() { ov.classList.remove('on'); }
  function open() {
    var c = curIndex();
    ov.innerHTML = '<div class="pn"><h3><span>الانتقال إلى شريحة</span><button type="button" data-x>إغلاق ✕</button></h3><div class="gr">' +
      slides.map(function (s, i) {
        var t = title(s, i), cls = (s.classList.contains('quiz') || /^q\d/.test(s.id || '') ? ' jq' : '') + (s.classList.contains('lbs') ? ' jl' : '') + (i === c ? ' cu' : '');
        var n = U6 ? i + 1 : i; /* unit5: home is not numbered, matching the header counter */
        return '<button type="button" class="it' + cls + '" data-i="' + i + '"><b>' + (n === 0 ? '⌂' : ar(n)) + '</b><span>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></button>';
      }).join('') + '</div></div>';
    ov.classList.add('on');
    var cu = ov.querySelector('.cu'); if (cu) { cu.focus(); }
  }
  ov.addEventListener('click', function (e) {
    if (e.target === ov || e.target.closest('[data-x]')) return close();
    var b = e.target.closest('.it'); if (b) { var i = +b.dataset.i; close(); jump(i); }
  });
  document.addEventListener('keydown', function (e) {
    if (ov.classList.contains('on') && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); }
  }, true);

  function mount() {
    var bar = document.querySelector('.tl-bar'); if (!bar) return false;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tl-jb'; b.dataset.j = '1'; b.id = 'tl-jb';
    b.title = 'الانتقال إلى أي شريحة'; b.textContent = '☰ الشرائح';
    b.addEventListener('click', function (e) { e.stopPropagation(); b.blur(); open(); });
    var tog = bar.querySelector('.tl-tog'); bar.insertBefore(b, tog ? tog.nextSibling : bar.firstChild);
    return true;
  }
  if (!mount()) window.addEventListener('load', mount);
  window.__jp = { open: open, close: close };
})();
