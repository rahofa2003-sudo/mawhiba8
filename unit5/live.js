/* Live classroom layer for unit 5: one QR per activity, answers/photos via ntfy relay, live board. */
(function () {
  'use strict';
  var H = location.hostname;
  if (/github\.io$/.test(H)) { location.replace('https://mawhiba8-6vak.vercel.app/unit5/' + location.search + location.hash); return; }
  if (!/^https?:$/.test(location.protocol) || /claude\.ai|claudeusercontent/.test(H)) return; // Claude keeps its own system
  if (typeof Q === 'undefined' || typeof LB === 'undefined') return;

  var NTFY = 'https://ntfy.sh/';
  var topicOf = function (s) { return 'u5v1-q7TnR2vK9d-' + s; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var rid = function (n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
  var b64e = function (s) { return btoa(unescape(encodeURIComponent(s))); };
  var b64d = function (s) { return decodeURIComponent(escape(atob(s))); };
  var BASE = location.origin + location.pathname;

  /* ---------- activities ---------- */
  var PHOTO = ['e11', 'e12', 'e13', 'e14', 'e15', 'e22', 'e24', 'e25', 'e31', 'e32', 'e33', 'e41', 'e41b', 'e41c', 'e42', 'e43', 'e43b'];
  var ACTS = [];
  function slideEl(id) { return document.getElementById(id); }
  function labelOf(id) { var s = slideEl(id); return (s && s.dataset.t) || id; }
  [0, 1, 2, 3].forEach(function (i) {
    ACTS.push({ id: 'q' + (i + 1), kind: 'mcq', label: 'تقويم — ' + ['النشاط الأول', 'النشاط الثاني', 'النشاط الثالث', 'النشاط الرابع'][i],
      qs: Q[i].q.map(function (x) { return { t: x.t || '', o: x.o, a: x.a, g: x.g || '' }; }) });
  });
  ['e16', 'e21', 'lq1', 'lq2', 'lq3', 'lq4', 'lq7', 'lq8', 'lq9', 'lq10', 'm2', 'm3'].forEach(function (id) {
    var s = slideEl(id); if (!s) return;
    var boxes = $$('.box', s).filter(function (b) { return $('.opts', b); }); if (!boxes.length) return;
    var img = $('img', s);
    var qs = boxes.map(function (box) {
      var btns = $$('.opt', box), a = 0, m = /mcq\(this,'[^']+',\d+,(\d+)\)/.exec(btns[0].getAttribute('onclick') || ''); if (m) a = +m[1];
      var sv = $('svg', box), g = sv ? '<img alt="" style="max-width:100%;border-radius:8px;display:block;margin:8px auto;background:#fff" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv)) + '">' : '';
      return { t: $('b', box).textContent.trim(), o: btns.map(function (b) { return b.textContent.replace(/^[^)]*\)\s*/, '').trim(); }), a: a, g: g };
    });
    ACTS.push({ id: id, kind: 'mcq', label: labelOf(id), img: img && !$('svg', s) ? img.getAttribute('src') : '', qs: qs });
  });
  PHOTO.forEach(function (id) { if (slideEl(id)) ACTS.push({ id: id, kind: 'photo', label: labelOf(id) }); });
  var actById = function (id) { return ACTS.filter(function (a) { return a.id === id; })[0]; };

  /* ---------- relay ---------- */
  async function send(body) {
    var meta = { s: body.s, a: body.a, d: body.d, n: body.n, c: body.c == null ? null : body.c, txt: body.txt || '' }, blob;
    if (body.img) {
      var bin = atob(body.img.split(',')[1]), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      blob = new Blob([u8], { type: 'text/plain' }); meta.img = true;
    }
    var url = NTFY + topicOf(body.s) + '?message=' + encodeURIComponent('U5:' + b64e(JSON.stringify(meta))) + (blob ? '&filename=hal.jpg' : '');
    for (var tr = 0; tr < 5; tr++) {
      var r = await fetch(url, { method: 'POST', body: blob });
      if (r.ok) return { ok: true };
      if (r.status === 429) { await new Promise(function (z) { setTimeout(z, Math.min((+r.headers.get('Retry-After') || 5) * 1000, 15000) + Math.random() * 2000); }); continue; }
      var e = new Error('http'); e.status = r.status; throw e;
    }
    throw new Error('busy');
  }
  var points = function (A, sub) {
    if (A.kind === 'mcq') { var r = 0; (sub.c || []).forEach(function (v, i) { if (A.qs[i] && v === A.qs[i].a) r++; }); return 1 + r; }
    return sub.pt === 2 ? 2 : 1;
  };

  var CSS = '' +
    '.lv-card{position:fixed;left:12px;bottom:calc(132px + env(safe-area-inset-bottom,0px));z-index:40;display:flex;gap:10px;align-items:center;background:var(--card,#fff);color:var(--ink,#222);border:3px solid var(--pri,#15607e);border-radius:16px;padding:8px 12px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25);font:inherit}' +
    '.lv-card .qr,.lv-card small{display:none}.lv-card{padding:6px 14px;border-width:2px;border-radius:12px;bottom:calc(126px + env(safe-area-inset-bottom,0px))}.lv-card b{display:block;font-size:15px}.tl-bar .jk-btn{box-shadow:none;border-radius:9px;padding:2px 8px;font-size:14px;font-weight:600}.tl-bar .jk-btn i{margin-inline-start:4px}' +
    '.lv-lbbtn{position:fixed;left:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:40;background:var(--acc,#f5b800);color:#1d2b36;border:0;border-radius:14px;padding:8px 16px;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25)}' +
    '.lv-ov{position:fixed;inset:0;z-index:60;background:rgba(10,20,30,.7);display:none;align-items:center;justify-content:center;padding:14px}.lv-ov.on{display:flex}' +
    '.lv-box{background:var(--card,#fff);color:var(--ink,#222);border-radius:20px;width:min(1100px,100%);max-height:94vh;overflow:auto;padding:20px;display:grid;grid-template-columns:300px 1fr;gap:20px}' +
    '@media(max-width:800px){.lv-box{grid-template-columns:1fr}}' +
    '.lv-box h2{margin:0 0 6px;font-size:22px}.lv-qr{background:#fff;padding:10px;border-radius:12px;display:inline-block;line-height:0}' +
    '.lv-row{display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:10px;background:var(--tint,#eef4f7);margin-bottom:6px}.lv-row .rk{font-weight:800;min-width:26px}.lv-row .nm{flex:1;font-weight:700}.lv-row b{color:var(--pri,#15607e)}' +
    '.lv-b{background:var(--pri,#15607e);color:#fff;border:0;border-radius:12px;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer}.lv-b.alt{background:transparent;color:var(--ink,#222);border:2px solid var(--bd,#ccc)}.lv-b.sm{padding:2px 10px;border-radius:8px}' +
    '.lv-bar{display:flex;gap:8px;align-items:center;margin:4px 0}.lv-bar .tr{flex:1;background:var(--tint,#eef4f7);border-radius:8px;height:20px;overflow:hidden}.lv-bar i{display:block;height:100%;background:var(--pri,#15607e)}.lv-bar.ok i{background:#2e7d32}' +
    '.lv-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}.lv-gal button{border:2px solid var(--bd,#ccc);background:var(--card,#fff);color:inherit;border-radius:12px;padding:6px;cursor:pointer;font:inherit}.lv-gal button.ok{border-color:#2e7d32}.lv-gal img{width:100%;height:110px;object-fit:cover;border-radius:8px}' +
    '.lv-lb{position:fixed;inset:0;z-index:70;background:rgba(10,20,30,.7);display:none;align-items:center;justify-content:center;padding:14px}.lv-lb.on{display:flex}.lv-lb>div{background:var(--card,#fff);color:var(--ink,#222);border-radius:20px;width:min(640px,100%);max-height:94vh;overflow:auto;padding:20px}' +
    '.lv-img{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.9);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px;color:#fff}.lv-img.on{display:flex}.lv-img img{max-width:96vw;max-height:76vh;background:#fff;border-radius:8px}' +
    '.lv-st{font-size:13px;opacity:.8}' +
    /* student page */
    'body.lv-stu{background:var(--bg,#fff6dd);margin:0;display:block}.lv-sp{max-width:720px;margin:0 auto;padding:14px 14px 40px;display:flex;flex-direction:column;gap:12px}' +
    '.lv-sp .hd{background:var(--pri,#15607e);color:#fff;border-radius:16px;padding:12px 16px}.lv-sp .hd h1{margin:2px 0 0;font-size:21px}' +
    '.lv-sp input.t{font:inherit;padding:10px 12px;border-radius:12px;border:2px solid var(--bd,#ccc);background:var(--card,#fff);color:var(--ink,#222);width:100%}' +
    '.lv-sp .qb{background:var(--card,#fff);border:2px solid var(--bd,#ccc);border-radius:14px;padding:12px}' +
    '.lv-sp .op{display:flex;gap:10px;align-items:center;width:100%;text-align:right;font:inherit;padding:12px;margin-top:8px;border-radius:12px;border:2px solid var(--bd,#ccc);background:var(--card,#fff);color:var(--ink,#222);cursor:pointer;min-height:48px}.lv-sp .op.sel{border-color:var(--pri,#15607e);background:var(--tint,#eaf3f7);font-weight:800}' +
    '.lv-sp .go{font:inherit;font-size:20px;min-height:54px;border:0;border-radius:14px;background:var(--pri,#15607e);color:#fff;font-weight:800;cursor:pointer}.lv-sp .go:disabled{opacity:.45}' +
    '.lv-sp .done{background:#e7f6e9;border:2px solid #2e7d32;border-radius:14px;padding:16px;text-align:center}.lv-sp .err{color:#c62828;font-weight:700;min-height:1.3em}' +
    '.lv-sp .slide{display:block!important;position:static!important;opacity:1!important;transform:none!important;padding:0!important;max-width:100%}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  var prm = new URLSearchParams(location.search);
  if (prm.get('a')) studentPage(); else if (prm.get('j')) joinPage(); else teacher();

  /* ================= student ================= */
  function cleanClone(id) {
    var s = slideEl(id).cloneNode(true);
    $$('.box', s).forEach(function (b) { if (/صوّري حلّك وأرسليه|اكتبي اسمك/.test(b.textContent)) b.remove(); });
    $$('.sol,.qrq,.sb,.lbx,h3,button,script,input,.hid,.mex,.sent', s).forEach(function (n) { n.remove(); });
    $$('[onclick]', s).forEach(function (n) { n.removeAttribute('onclick'); });
    $$('.box', s).forEach(function (b) { if (!b.textContent.trim() && !$('svg,img', b)) b.remove(); });
    $$('div', s).forEach(function (d) { var t = d.textContent.trim(); if (t.indexOf('مساحة الحل') >= 0 || t.indexOf('اضغطي على الصورة للتكبير') >= 0 || t.indexOf('صوّري حلّك') >= 0) { if (!$('img', d)) d.remove(); } });
    $$('.box', s).forEach(function (b) { if (/صوّري حلّك وأرسليه|اكتبي اسمك/.test(b.textContent)) b.remove(); });
    s.classList.add('on'); s.removeAttribute('id');
    return s;
  }
  function studentPage(aid, sess, target, joined) {
    var A = actById(aid || prm.get('a')), S = (sess || prm.get('s') || '').replace(/[^A-Z0-9]/gi, '').slice(0, 12).toUpperCase();
    var clone = A && A.kind === 'photo' ? cleanClone(A.id) : null;
    var tag = A ? (A.kind === 'mcq' ? A.label : (slideEl(A.id).dataset.t || A.label)) : '';
    if (!target) { document.body.innerHTML = ''; document.body.className = 'lv-stu'; }
    var box = document.createElement('div'); box.className = 'lv-sp'; (target || document.body).appendChild(box);
    if (!A || !S) { box.innerHTML = '<div class="hd"><h1>امسحي رمز النشاط</h1></div><p>امسحي رمز QR الظاهر على شاشة المعلمة.</p>'; return; }
    var dev = store.get('u5.dev', null); if (!dev) { dev = rid(10); store.set('u5.dev', dev); }
    var key = 'u5.sent.' + S + '.' + A.id, name = store.get('u5.name', ''), pick = A.kind === 'mcq' ? A.qs.map(function () { return -1; }) : null, photo = null, txt = '';
    function render(msg) {
      var sent = store.get(key, null);
      box.innerHTML = '<div class="hd"><small>الوحدة الخامسة · الزوايا والتماثل</small><h1>' + esc(tag) + '</h1></div>' +
        '<label style="font-weight:700' + (joined ? ';display:none' : '') + '">اسمك<input class="t" id="nm" maxlength="40" autocomplete="name" placeholder="اكتبي اسمك الأول والأخير" value="' + esc(name) + '"></label>' +
        '<div id="qa"></div>' +
        (sent ? '<div class="done"><b style="font-size:22px">✅ وصل حلّك</b><p style="margin:6px 0 0">اسمك ونقاطك يظهران على شاشة المعلمة.</p></div>'
          : (A.kind === 'photo'
            ? '<label class="go" style="text-align:center;display:block;line-height:54px;background:var(--acc,#f5b800);color:#1d2b36;cursor:pointer">' + (photo ? 'تغيير الصورة' : '📷 صوّري حلّك أو اختاري صورة') + '<input type="file" id="ph" accept="image/*" hidden></label>' + (photo ? '<img src="' + photo + '" alt="" style="width:100%;border-radius:12px;border:2px solid var(--bd,#ccc)">' : '') +
              '<div style="text-align:center;font-weight:800;margin:4px 0">أو</div><label style="font-weight:700">✍️ اكتبي حلّك هنا<textarea class="t" id="tx" maxlength="600" rows="4" style="width:100%;font:inherit;min-height:96px;resize:vertical" placeholder="اكتبي خطوات الحل والإجابة النهائية">' + esc(txt) + '</textarea></label><div style="font-size:13px;opacity:.75;margin-top:4px">اختاري صورة أو كتابة، أو الاثنتين معًا.</div>'
            : '') + '<button class="go" id="send">إرسال</button><div class="err" id="msg" role="status">' + (msg || '') + '</div>');
      var qa = $('#qa');
      if (A.kind === 'mcq') {
        A.qs.forEach(function (q, qi) {
          var d = document.createElement('div'); d.className = 'qb';
          var h = (A.img && qi === 0 ? '<img src="' + esc(A.img) + '" alt="" style="max-width:100%;border-radius:8px;display:block;margin:0 auto 8px">' : '') + '<b>' + (A.qs.length > 1 ? (qi + 1) + ') ' : '') + esc(q.t) + '</b>' + (q.g ? q.g : '');
          q.o.forEach(function (o, oi) { h += '<button class="op' + (pick[qi] === oi ? ' sel' : '') + '" data-q="' + qi + '" data-o="' + oi + '"' + (sent ? ' disabled' : '') + '><b>' + esc(LB[oi]) + ')</b> <span>' + esc(o) + '</span></button>'; });
          d.innerHTML = h; qa.appendChild(d);
        });
      } else { qa.appendChild(clone); }
      var nm = $('#nm'), upd = function () { var b = $('#send'); if (b) b.disabled = !name || (A.kind === 'mcq' ? pick.some(function (v) { return v < 0; }) : (!photo && !txt.trim())); };
      nm.addEventListener('input', function () { name = nm.value.trim(); store.set('u5.name', name); upd(); });
      if (sent) { nm.disabled = true; return; }
      $$('.op', box).forEach(function (b) { b.addEventListener('click', function () { pick[+b.dataset.q] = +b.dataset.o; $$('.op[data-q="' + b.dataset.q + '"]', box).forEach(function (x) { x.classList.toggle('sel', x === b); }); upd(); }); });
      var tx0 = $('#tx'); if (tx0) tx0.addEventListener('input', function () { txt = tx0.value; upd(); });
      var ph = $('#ph');
      if (ph) ph.addEventListener('change', async function () {
        var f = ph.files[0]; if (!f) return; $('#msg').textContent = 'جارٍ تجهيز الصورة…';
        try { photo = await compress(f); render(); } catch (e) { $('#msg').textContent = 'تعذّر قراءة الصورة، جرّبي صورة أخرى.'; }
      });
      $('#send').addEventListener('click', async function () {
        var b = $('#send'), m = $('#msg'), tx = $('#tx'); b.disabled = true; b.textContent = 'جارٍ الإرسال…'; m.textContent = '';
        var body = { s: S, a: A.id, d: dev, n: name };
        if (A.kind === 'mcq') body.c = pick; else { body.img = photo; body.txt = txt.trim(); }
        for (var tr = 0; tr < 3; tr++) {
          try { await send(body); store.set(key, { t: Date.now() }); render(); return; }
          catch (e) { if (e.status && e.status < 500) break; await new Promise(function (z) { setTimeout(z, 1200 + tr * 1500); }); }
        }
        m.textContent = 'تعذّر الإرسال. تأكدي من الإنترنت ثم اضغطي إرسال مرة أخرى.'; b.textContent = 'إرسال'; b.disabled = false;
      });
      upd();
    }
    render();
  }
  function joinPage() {
    var S = (prm.get('s') || '').replace(/[^A-Z0-9]/gi, '').slice(0, 12).toUpperCase();
    document.body.innerHTML = ''; document.body.className = 'lv-stu';
    var box = document.createElement('div'); document.body.appendChild(box);
    if (!S) { box.className = 'lv-sp'; box.innerHTML = '<div class="hd"><h1>امسحي رمز الدخول</h1></div><p>امسحي رمز QR الظاهر على شاشة المعلمة.</p>'; return; }
    var dev = store.get('u5.dev', null); if (!dev) { dev = rid(10); store.set('u5.dev', dev); }
    JoinKit.student({ session: S, prefix: 'u5', topic: topicOf, title: 'الوحدة الخامسة · الزوايا والتماثل', shell: function () { return box; }, dev: function () { return dev; },
      getName: function () { return store.get('u5.name', ''); }, setName: function (n) { store.set('u5.name', n); },
      renderAct: function (id, target, j) { if (!actById(id)) return false; studentPage(id, S, target, j); return true; } });
  }
  async function compress(file) {
    var url = URL.createObjectURL(file);
    try {
      var img = new Image(); img.src = url; await img.decode();
      var sc = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      for (var t = 0; t < 6; t++) {
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        var qs = [0.72, 0.6, 0.5];
        for (var k = 0; k < qs.length; k++) { var d = c.toDataURL('image/jpeg', qs[k]); if (d.length < 850000) return d; }
        sc *= 0.75;
      }
      throw new Error('big');
    } finally { URL.revokeObjectURL(url); }
  }

  /* ================= teacher ================= */
  function teacher() {
    var session = store.get('u5.sess', null);
    if (!session) { session = rid(6); store.set('u5.sess', session); }
    var raw = new Map(), subs = [], closeAt = store.get('u5.close.' + session, {}), marks = store.get('u5.marks.' + session, {}), bonus = store.get('u5.bonus.' + session, {});
    var es = null, cur = null, online = false;
    var aLink = function (A) { return BASE + '?a=' + A.id + '&s=' + session; };

    /* hide the Claude-only parts */
    $$('.qrq').forEach(function (n) { n.remove(); });
    $$('.box').forEach(function (b) { if ($('input[id^=pn]', b) || $('input[type=file]', b) || /صوّري حلّك وأرسليه/.test(b.textContent)) b.style.display = 'none'; });
    $$('h3').forEach(function (h) { if (/صور حلول الطالبات/.test(h.textContent)) { h.style.display = 'none'; if (h.nextElementSibling) h.nextElementSibling.style.display = 'none'; } });
    var ans = slideEl('ans'); if (ans) ans.innerHTML = '<h2>إجابات الطالبات</h2><div class="box">تظهر الإجابات مباشرة على كل شريحة نشاط: اضغطي على بطاقة الباركود أسفل اليسار.</div>';
    window.mcq = function (b, key, k, r) { var p = b.parentElement, all = $$('.opt', p); all.forEach(function (e) { e.disabled = true; }); b.classList.add(k === r ? 'right' : 'bad'); all[r].classList.add('right'); var d = p.nextElementSibling; if (d) { d.style.display = 'block'; d.textContent = (k === r ? '✔ إجابة صحيحة.' : '✖ الصحيح: ' + LB[r] + '.'); } };

    function qr(el, text, w) { el.innerHTML = ''; if (window.QRCode) { new QRCode(el, { text: text, width: w, height: w }); } else { el.textContent = text; } }

    /* compact card + leaderboard button */
    var card = document.createElement('div'); card.className = 'lv-card'; card.hidden = true; card.setAttribute('role', 'button'); card.tabIndex = 0;
    card.innerHTML = '<div class="qr"></div><div><b data-n>٠ حل</b><small>اضغطي للفتح</small></div>';
    document.body.appendChild(card);
    var lbBtn = document.createElement('button'); lbBtn.className = 'lv-lbbtn'; lbBtn.textContent = '🏆 لوحة الصدارة'; document.body.appendChild(lbBtn);
    var ov = document.createElement('div'); ov.className = 'lv-ov'; ov.innerHTML = '<div class="lv-box"><div data-l></div><div data-r></div></div>'; document.body.appendChild(ov);
    var lbo = document.createElement('div'); lbo.className = 'lv-lb'; lbo.innerHTML = '<div></div>'; document.body.appendChild(lbo);
    var imo = document.createElement('div'); imo.className = 'lv-img'; imo.innerHTML = '<div style="font-size:22px;font-weight:800" data-n></div><div data-t></div><img alt=""><div style="display:flex;gap:10px"><button class="lv-b" data-p>السابقة</button><button class="lv-b" data-g1>نقطة (+١)</button><button class="lv-b" data-g2>نقطتان (+٢)</button><button class="lv-b" data-nx>التالية</button><button class="lv-b alt" data-x style="color:#fff;border-color:#fff">إغلاق</button></div>'; document.body.appendChild(imo);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.classList.remove('on'); });
    lbo.addEventListener('mousedown', function (e) { if (e.target === lbo) lbo.classList.remove('on'); });

    function listOf(A) { return subs.filter(function (x) { return x.a === A.id; }).sort(function (a, b) { return a.t - b.t; }); }
    function scores() {
      var tot = new Map();
      ACTS.forEach(function (A) { listOf(A).forEach(function (x) { var r = tot.get(x.d) || { d: x.d, name: x.n, score: 0, n: 0 }; r.name = x.n; r.score += points(A, x); r.n++; tot.set(x.d, r); }); });
      try { ((window.__jk && window.__jk.roster()) || []).forEach(function (j) { var r = tot.get(j.d); if (r) { if (j.n) r.name = j.n; } else tot.set(j.d, { d: j.d, name: j.n, score: 0, n: 0 }); }); } catch (e) {}
      var board = []; tot.forEach(function (r) { r.score += (bonus[r.d] || 0); board.push(r); });
      return board.sort(function (a, b) { return b.score - a.score; });
    }
    function rebuild() {
      var first = new Map();
      Array.from(raw.values()).sort(function (a, b) { return a.t - b.t; }).forEach(function (m) {
        var ca = closeAt[m.a]; if (ca && m.t > ca + 3000) return;
        var k = m.a + '|' + m.d; if (!first.has(k)) { m.ok = !!marks[k]; m.pt = marks[k] === 1 ? 1 : (marks[k] ? 2 : 0); first.set(k, m); }
      });
      subs = Array.from(first.values()); paint();
    }
    function connect() {
      if (es) es.close(); raw.clear();
      es = new EventSource(NTFY + topicOf(session) + '/sse?since=all');
      es.onopen = function () { online = true; paint(); }; es.onerror = function () { online = false; paint(); };
      es.onmessage = function (e) {
        var o; try { o = JSON.parse(e.data); } catch (x) { return; }
        if (o.event !== 'message' || raw.has(o.id) || typeof o.message !== 'string' || o.message.indexOf('U5:') !== 0) return;
        var m; try { m = JSON.parse(b64d(o.message.slice(3))); } catch (x) { return; }
        var A = m && actById(m.a);
        if (!A || m.s !== session || typeof m.d !== 'string' || !/^[A-Za-z0-9]{4,24}$/.test(m.d)) return;
        var c = null;
        if (A.kind === 'mcq') { if (!Array.isArray(m.c) || m.c.length !== A.qs.length) return; c = m.c.map(function (v) { return Number.isInteger(v) ? v : -1; }); }
        var url = o.attachment && typeof o.attachment.url === 'string' && o.attachment.url.indexOf('https://ntfy.sh/') === 0 ? o.attachment.url : null;
        raw.set(o.id, { a: m.a, d: m.d, n: String(m.n || 'طالبة').slice(0, 40), c: c, txt: String(m.txt || '').slice(0, 600), url: url, t: (+o.time || 0) * 1000 });
        clearTimeout(connect.h); connect.h = setTimeout(rebuild, 150);
      };
    }

    function curAct() { var s = $('.slide.on'); return s ? actById(s.id) : null; }
    function paint() {
      var A = curAct();
      card.hidden = !A;
      if (A) { var n = listOf(A).length; $('[data-n]', card).textContent = n + (n === 1 ? ' حل' : ' حلول'); if (card.dataset.a !== A.id + session) { card.dataset.a = A.id + session; qr($('.qr', card), aLink(A), 84); } }
      if (ov.classList.contains('on') && cur) fillOv(cur);
      var board = scores();
      var html = board.length ? board.slice(0, 10).map(function (r, i) { return '<div class="lv-row"><span class="rk">' + (i + 1) + '</span><span class="nm">' + esc(r.name) + '</span><b>' + r.score + '</b></div>'; }).join('') : '<div class="lv-st">لا توجد نتائج بعد.</div>';
      $$('.lbx').forEach(function (l) { l.innerHTML = html; });
      if (lbo.classList.contains('on')) fillLb();
    }
    function fillOv(A) {
      var list = listOf(A), isC = !!closeAt[A.id];
      var L = $('[data-l]', ov), R = $('[data-r]', ov);
      if (!L.dataset.a || L.dataset.a !== A.id + session) { L.dataset.a = A.id + session; L.innerHTML = '<h2>' + esc(A.label) + '</h2><div class="lv-qr"></div><p class="lv-st" dir="ltr" style="word-break:break-all"></p><p>رمز الجلسة: <b>' + session + '</b></p><p class="lv-st" data-c></p>'; qr($('.lv-qr', L), aLink(A), 260); $('p.lv-st', L).textContent = aLink(A).replace(/^https?:\/\//, ''); }
      $('[data-c]', L).textContent = online ? 'متصل · الحلول تصل مباشرة' : 'جارٍ الاتصال…';
      $('.lv-qr', L).style.display = isC ? 'none' : 'inline-block';
      var h = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:20px">' + list.length + (list.length === 1 ? ' حل وصل' : ' حلول وصلت') + (isC ? ' · الاستقبال مغلق' : '') + '</b><span style="flex:1"></span><button class="lv-b" data-close>' + (isC ? 'إعادة فتح الاستقبال' : 'إنهاء الاستقبال وعرض الحل') + '</button><button class="lv-b alt" data-hide>إخفاء</button></div>';
      var rows = list.slice().sort(function (a, b) { return points(A, b) - points(A, a) || a.t - b.t; });
      h += rows.map(function (x, i) { return '<div class="lv-row"><span class="rk">' + (i + 1) + '</span><span class="nm">' + esc(x.n) + '</span><b>' + points(A, x) + '</b></div>'; }).join('') || '<div class="lv-st">بانتظار أول حل…</div>';
      if (A.kind === 'mcq' && isC) {
        A.qs.forEach(function (q, qi) {
          h += '<h3 style="margin:14px 0 4px">' + (A.qs.length > 1 ? (qi + 1) + ') ' : '') + esc(q.t.slice(0, 80)) + '</h3><div class="lv-st">الإجابة الصحيحة: ' + esc(LB[q.a]) + ') ' + esc(q.o[q.a]) + '</div>';
          var cnt = q.o.map(function () { return 0; }); list.forEach(function (x) { if (cnt[x.c[qi]] != null) cnt[x.c[qi]]++; });
          h += cnt.map(function (c, i) { return '<div class="lv-bar' + (i === q.a ? ' ok' : '') + '"><span>' + esc(LB[i]) + '</span><span class="tr"><i style="width:' + (list.length ? c / list.length * 100 : 0) + '%"></i></span><span>' + c + '</span></div>'; }).join('');
        });
      }
      if (A.kind === 'photo' && isC) {
        h += '<h3 style="margin:14px 0 6px">حلول الطالبات</h3><div class="lv-gal">' + (list.map(function (x, i) { return '<button data-i="' + i + '" class="' + (x.ok ? 'ok' : '') + '">' + (x.url ? '<img src="' + esc(x.url) + '" alt="">' : '<div style="min-height:70px;display:grid;place-items:center;font-size:13px">✍️ حل مكتوب</div>') + '<b>' + esc(x.n) + '</b>' + (x.txt ? '<div class="lv-st">' + esc(x.txt) + '</div>' : '') + '</button>'; }).join('') || '<div class="lv-st">لم تصل حلول.</div>') + '</div>';
      }
      R.innerHTML = h;
      $('[data-close]', R).onclick = function () { if (closeAt[A.id]) delete closeAt[A.id]; else closeAt[A.id] = Date.now(); store.set('u5.close.' + session, closeAt); rebuild(); };
      $('[data-hide]', R).onclick = function () { ov.classList.remove('on'); };
      $$('.lv-gal button', R).forEach(function (b) { b.onclick = function () { openImg(A, +b.dataset.i); }; });
    }
    function open(A) { cur = A; $('[data-l]', ov).dataset.a = ''; ov.classList.add('on'); fillOv(A); }
    card.onclick = function () { var A = curAct(); if (A) open(A); };
    card.onkeydown = function (e) { if (e.key === 'Enter') card.onclick(); };

    var imA = null, imI = 0;
    function openImg(A, i) {
      var list = listOf(A); if (!list.length) return; imA = A; imI = (i + list.length) % list.length; var x = list[imI];
      $('[data-n]', imo).textContent = x.n; $('[data-t]', imo).textContent = x.txt || ''; var im_ = $('img', imo); im_.style.display = x.url ? '' : 'none'; im_.src = x.url || ''; $('[data-t]', imo).style.cssText = x.url ? '' : 'font-size:26px;line-height:1.7;max-width:min(90vw,800px);background:#fff;color:#12313f;border-radius:12px;padding:16px 20px;white-space:pre-wrap;text-align:right';
      $('[data-g1]', imo).style.outline = x.pt === 2 ? '' : '4px solid #ffd000'; $('[data-g2]', imo).style.outline = x.pt === 2 ? '4px solid #ffd000' : ''; imo.classList.add('on');
    }
    $('[data-x]', imo).onclick = function () { imo.classList.remove('on'); };
    $('[data-p]', imo).onclick = function () { openImg(imA, imI - 1); };
    $('[data-nx]', imo).onclick = function () { openImg(imA, imI + 1); };
    function grade(v) { var x = listOf(imA)[imI]; if (!x) return; var k = imA.id + '|' + x.d; marks[k] = v; store.set('u5.marks.' + session, marks); rebuild(); openImg(imA, imI); }
    $('[data-g1]', imo).onclick = function () { grade(1); };
    $('[data-g2]', imo).onclick = function () { grade(2); };

    function fillLb() {
      var board = scores(), box = $('div', lbo);
      var h = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><h2 style="margin:0;flex:1">🏆 لوحة الصدارة</h2><button class="lv-b" data-end style="background:#e4553b;color:#fff">🏁 إنهاء الحصة</button><button class="lv-b alt" data-copy>نسخ</button><button class="lv-b alt" data-new>جلسة جديدة</button><button class="lv-b" data-x>إغلاق</button></div><div class="lv-st">رمز الجلسة: ' + session + ' · المشاركات: ' + board.length + '</div>';
      h += board.map(function (r, i) { return '<div class="lv-row"><span class="rk">' + (i + 1) + '</span><span class="nm">' + esc(r.name) + '</span><b>' + r.score + '</b><button class="lv-b sm" data-bn="' + r.d + '" data-v="1">+١</button><button class="lv-b sm" data-bn="' + r.d + '" data-v="2">+٢</button><button class="lv-b sm alt" data-bn="' + r.d + '" data-v="-1">−١</button></div>'; }).join('') || '<p>لا توجد نتائج بعد.</p>';
      box.innerHTML = h;
      $('[data-x]', box).onclick = function () { lbo.classList.remove('on'); };
      $('[data-end]', box).onclick = function () { if (window.Podium) Podium.show(board.map(function (r) { return { name: r.name, score: r.score }; })); };
      $$('[data-bn]', box).forEach(function (b) { b.onclick = function () { bonus[b.dataset.bn] = (bonus[b.dataset.bn] || 0) + (+b.dataset.v); store.set('u5.bonus.' + session, bonus); paint(); }; });
      $('[data-copy]', box).onclick = function () { var t = board.map(function (r, i) { return [i + 1, r.name, r.score].join('\t'); }).join('\n'); try { navigator.clipboard.writeText(t); } catch (e) {} };
      $('[data-new]', box).onclick = function () {
        if (!confirm('بدء جلسة جديدة؟ ستُصفَّر لوحة الصدارة وتتغيّر رموز QR.')) return;
        session = rid(6); store.set('u5.sess', session); closeAt = {}; marks = {}; bonus = {}; subs = []; card.dataset.a = ''; connect(); paint();
      };
    }
    lbBtn.onclick = function () { lbo.classList.add('on'); fillLb(); };

    /* barcode slide: one QR per activity for the current session */
    function paintS13() {
      var s = slideEl('s13'); if (!s) return;
      if (!s.dataset.live) { s.dataset.live = '1'; s.innerHTML = '<h2>باركودات الأنشطة</h2><div class="box">كل باركود يفتح نشاطه فقط عند الطالبة. تظهر الباركودات الحالية للجلسة <b data-s></b>.</div><div class="lv-qgrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px"></div>'; }
      $('[data-s]', s).textContent = session;
      var g = $('.lv-qgrid', s); g.innerHTML = '';
      ACTS.forEach(function (A) { var d = document.createElement('div'); d.className = 'box'; d.style.textAlign = 'center'; var q = document.createElement('div'); q.style.cssText = 'display:inline-block;background:#fff;padding:6px;border-radius:8px;line-height:0'; d.appendChild(q); var l = document.createElement('div'); l.style.cssText = 'font-size:13px;margin-top:6px'; l.textContent = A.label; d.appendChild(l); g.appendChild(d); qr(q, aLink(A), 110); });
    }
    var obs = new MutationObserver(function () { clearTimeout(obs.h); obs.h = setTimeout(function () { var cs = $('.slide.on'); if (cur && cs && cs.id !== cur.id) { ov.classList.remove('on'); imo.classList.remove('on'); } paint(); var s = $('.slide.on'); if (s && s.id === 's13') paintS13(); }, 80); });
    $$('.slide').forEach(function (s) { obs.observe(s, { attributes: true, attributeFilter: ['class'] }); });
    setInterval(function () { if (ov.classList.contains('on') && cur) fillOv(cur); }, 3000);
    connect(); paint();
    window.__jk = JoinKit.teacher({ openMount: function (b) { var t = setInterval(function () { var bar = document.querySelector('.tl-bar'); if (bar) { clearInterval(t); bar.appendChild(b); } }, 300); }, topic: topicOf, base: BASE, session: function () { return session; }, qr: qr, onChange: function () { try { paint(); } catch (e) {} }, label: '📱 باركود', mount: function (b) { var t = setInterval(function () { var bar = document.querySelector('.tl-bar'); if (bar) { clearInterval(t); bar.appendChild(b); } }, 300); },
      cur: function () { var A = curAct(); return A ? A.id : ''; }, closed: function () { return Object.keys(closeAt).filter(function (k) { return closeAt[k]; }); } });
    var rlT = setInterval(function () { var bar = document.querySelector('.tl-bar'); if (!bar) return; clearInterval(rlT); var rb = document.createElement('button'); rb.textContent = '🎡 روليت'; rb.onclick = function () { Roulette.open(function () { return ((window.__jk && window.__jk.roster()) || []).map(function (j) { return j.n; }); }); }; bar.appendChild(rb); }, 300);
    window.__u5 = { acts: ACTS, get subs() { return subs; }, session: function () { return session; } };
  }
})();
