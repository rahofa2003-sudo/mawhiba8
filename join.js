/* One join QR for the whole class session (used by unit5 and unit6).
   Teacher: a button on every slide opens a big QR + live count of students who joined, and the page
   publishes the current activity on a control channel. Student: enters a name, then sees "waiting for the teacher"
   until the teacher reaches an activity slide; that activity then appears automatically. */
(function () {
  'use strict';
  var NTFY = 'https://ntfy.sh/', AR = '٠١٢٣٤٥٦٧٨٩';
  var ar = function (s) { return String(s).replace(/\d/g, function (d) { return AR[d]; }); };
  var b64e = function (s) { return btoa(unescape(encodeURIComponent(s))); };
  var b64d = function (s) { return decodeURIComponent(escape(atob(s))); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var CSS = '.jk-btn{font:inherit;font-weight:800;cursor:pointer;border:0;border-radius:14px;background:#1d6f8c;color:#fff;padding:8px 14px;box-shadow:0 4px 12px rgba(0,0,0,.25);white-space:nowrap}.jk-btn.fx{position:fixed;z-index:40}.jk-btn i{font-style:normal;background:#fff;color:#12313f;border-radius:10px;padding:0 8px;margin-inline-start:6px}' +
    '.jk-ov{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;background:rgba(10,20,30,.7);direction:rtl;font-family:inherit}.jk-ov.on{display:flex}' +
    '.jk-box{background:#fffdf6;color:#12313f;border-radius:20px;padding:20px 26px;text-align:center;max-width:94vw;max-height:94vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.5)}.jk-box h2{margin:0 0 10px;font-size:24px}' +
    '.jk-qr{display:inline-block;background:#fff;padding:10px;border-radius:12px;line-height:0;border:2px solid #d9e2e8}.jk-qr svg{width:min(44vh,360px);height:auto}' +
    '.jk-link{direction:ltr;display:block;width:min(92vw,420px);box-sizing:border-box;border:0;background:transparent;resize:none;text-align:center;font:inherit;font-size:13px;color:#12313f;opacity:.7;margin:8px auto}.jk-cnt{font-size:30px;font-weight:900;margin:6px 0}.jk-cnt b{color:#1d6f8c;font-size:44px}.jk-hint{font-size:15px;opacity:.8;margin:4px 0 12px;max-width:520px}' +
    '.jk-box button.x{font:inherit;font-weight:700;border:0;border-radius:12px;background:#e8eef2;color:#12313f;padding:9px 22px;cursor:pointer}' +
    '.jk-st{font:inherit;color:#12313f;direction:rtl;max-width:620px;margin:0 auto;padding:14px 14px 40px;display:flex;flex-direction:column;gap:12px}' +
    '.jk-hd{background:var(--pri,#15607e);color:#fff;border-radius:16px;padding:12px 16px}.jk-hd small{opacity:.85}.jk-hd h1{margin:2px 0 0;font-size:21px}' +
    '.jk-card{background:var(--card,#fff);border:2px solid var(--bd,#d9e2e8);border-radius:16px;padding:18px;text-align:center}.jk-card h2{margin:0 0 6px;font-size:22px}' +
    '.jk-card input{font:inherit;padding:12px;border-radius:12px;border:2px solid var(--bd,#ccc);width:100%;box-sizing:border-box;margin:10px 0;background:#fff;color:#12313f}' +
    '.jk-go{font:inherit;font-size:20px;font-weight:800;min-height:54px;width:100%;border:0;border-radius:14px;background:var(--pri,#15607e);color:#fff;cursor:pointer}.jk-go:disabled{opacity:.45}' +
    '.jk-pulse{display:inline-block;width:12px;height:12px;border-radius:50%;background:#f5b800;animation:jkp 1.2s infinite;margin-inline-end:8px}@keyframes jkp{50%{opacity:.25}}' +
    '.jk-ok{color:#2e7d32}.jk-off{color:#c62828}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* ------------- teacher ------------- */
  function teacher(cfg) {
    var joined = new Map(), es = null, esSess = null, last = '', lastFail = 0, busy = false, online = false, shownLink = '';
    var sess = function () { return cfg.session(); };
    var link = function () { return cfg.base + '?j=1&s=' + sess(); };
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'jk-btn' + (cfg.mount ? '' : ' fx'); btn.innerHTML = (cfg.label || '📱 دخول الطالبات') + '<i>٠</i>';
    btn.title = 'باركود واحد لدخول الطالبات إلى الحصة';
    if (cfg.mount) cfg.mount(btn); else { btn.style.cssText = cfg.btnCss || 'left:12px;bottom:12px'; document.body.appendChild(btn); }
    var ov = document.createElement('div'); ov.className = 'jk-ov'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = '<div class="jk-box"><h2>امسحي للدخول إلى الحصة</h2><div class="jk-qr"></div><textarea class="jk-link" readonly rows="2"></textarea><div class="jk-cnt"><b data-n>٠</b> <span data-t>طالبة دخلن</span></div><div class="jk-hint">بعد الدخول تظهر للطالبة شاشة «بانتظار المعلمة»، ثم يظهر لها كل نشاط تلقائيًا عندما تصلين إلى شريحته.</div><div class="jk-hint" data-c></div><button class="x" type="button">إغلاق</button></div>';
    document.body.appendChild(ov);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.classList.remove('on'); });
    ov.querySelector('.x').onclick = function () { ov.classList.remove('on'); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('on')) { ov.classList.remove('on'); e.stopImmediatePropagation(); } }, true);
    btn.addEventListener('click', function (e) { e.stopPropagation(); btn.blur(); ov.classList.add('on'); fillQr(); paint(); });
    function fillQr() { var l = link(); if (l === shownLink) return; shownLink = l; cfg.qr(ov.querySelector('.jk-qr'), l, 360); ov.querySelector('.jk-link').value = l; }
    function paint() {
      var n = joined.size; btn.querySelector('i').textContent = ar(n);
      ov.querySelector('[data-n]').textContent = n ? ar(n) : ''; ov.querySelector('[data-t]').textContent = n === 0 ? 'لم تدخل أي طالبة بعد' : n === 1 ? 'طالبة دخلت' : 'طالبات دخلن';
      ov.querySelector('[data-c]').textContent = online ? 'متصل · الدخول يظهر مباشرة' : 'جارٍ الاتصال…';
      try { if (cfg.onChange) cfg.onChange(); } catch (e) {}
    }
    function listen() {
      var s = sess(); if (es && esSess === s) return; if (es) es.close(); joined.clear(); esSess = s; shownLink = ''; paint();
      es = new EventSource(NTFY + cfg.topic(s) + '-j/sse?since=all');
      es.onopen = function () { online = true; paint(); }; es.onerror = function () { online = false; paint(); };
      es.onmessage = function (e) {
        var o; try { o = JSON.parse(e.data); } catch (x) { return; }
        if (o.event !== 'message' || typeof o.message !== 'string' || o.message.indexOf('J:') !== 0) return;
        var m; try { m = JSON.parse(b64d(o.message.slice(2))); } catch (x) { return; }
        if (!m || m.s !== s || typeof m.d !== 'string' || !/^[A-Za-z0-9]{4,24}$/.test(m.d)) return;
        joined.set(m.d, String(m.n || '').slice(0, 40)); paint();
      };
    }
    var pst = null;
    function state() { return JSON.stringify({ s: sess(), a: cfg.cur() || '', cl: cfg.closed() || [] }); }
    async function publish(stt) {
      var m = JSON.parse(stt);
      try { var r = await fetch(NTFY + cfg.topic(m.s) + '-c?message=' + encodeURIComponent('C:' + b64e(stt)), { method: 'POST' }); if (r.ok) { last = stt; lastPub = Date.now(); pst = { ok: true, t: Date.now(), a: m.a }; } else { lastFail = Date.now(); pst = { ok: false, code: r.status, t: Date.now() }; } }
      catch (e) { lastFail = Date.now(); pst = { ok: false, code: 0, t: Date.now() }; }
    }
    var lastPub = 0;
    function tick() {
      listen(); var s = state();
      if ((s !== last || Date.now() - lastPub > 40000) && !busy && Date.now() - lastFail > 6000) { busy = true; publish(s).then(function () { busy = false; }, function () { busy = false; }); }
    }
    setInterval(tick, 700); tick();
    function toast(msg, ok) {
      var t = document.getElementById('jk-toast'); if (!t) { t = document.createElement('div'); t.id = 'jk-toast'; t.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:400;padding:12px 22px;border-radius:14px;font:700 18px inherit;direction:rtl;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:90vw;text-align:center'; document.body.appendChild(t); }
      t.style.background = ok ? '#2e7d32' : '#c62828'; t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 4200);
    }
    async function publishNow() {
      var m = null, tries = 0; busy = true;
      try {
        while (tries < 3) {
          tries++; var stt = state(); m = JSON.parse(stt);
          try { var r = await fetch(NTFY + cfg.topic(m.s) + '-c?message=' + encodeURIComponent('C:' + b64e(stt)), { method: 'POST' }); if (r.ok) { last = stt; lastPub = Date.now(); pst = { ok: true, t: Date.now(), a: m.a }; return pst; } pst = { ok: false, code: r.status, t: Date.now() }; if (r.status === 429) await new Promise(function (z) { setTimeout(z, 3500); }); }
          catch (e) { pst = { ok: false, code: 0, t: Date.now() }; }
          await new Promise(function (z) { setTimeout(z, 1200); });
        }
      } finally { busy = false; }
      return pst;
    }
    if (cfg.openMount) {
      var ob = document.createElement('button'); ob.type = 'button'; ob.className = 'jk-btn'; ob.textContent = '📣 افتحي النشاط'; ob.title = 'إظهار النشاط الحالي على جوالات الطالبات';
      ob.onclick = async function (e) {
        e.stopPropagation(); ob.disabled = true;
        if (!cfg.cur()) { toast('انتقلي إلى شريحة نشاط أولاً', false); ob.disabled = false; return; }
        toast('جارٍ الإرسال إلى الطالبات…', true); var r = await publishNow(); ob.disabled = false;
        if (r && r.ok) toast('✓ ظهر النشاط للطالبات (' + ar(joined.size) + ' طالبة متصلة بالحصة)', true); else toast('تعذّر الإرسال' + (r && r.code ? ' (رمز ' + ar(r.code) + ')' : '') + ' — تحققي من الإنترنت ثم أعيدي الضغط', false);
      };
      cfg.openMount(ob);
    }
    return { roster: function () { var a = []; joined.forEach(function (n, d) { a.push({ d: d, n: n || 'طالبة' }); }); return a; }, count: function () { return joined.size; }, open: function () { btn.click(); }, status: function () { return pst; }, publishNow: publishNow };
  }

  /* ------------- student ------------- */
  function student(cfg) {
    var S = cfg.session, box = cfg.shell(), dev = cfg.dev(), jk = 'jk.' + cfg.prefix + '.' + S;
    box.className = (box.className ? box.className + ' ' : '') + 'jk-st';
    var wait = null, actBox = null, shown = '', es = null, latest = null, ctl = 0;
    function head() { return '<div class="jk-hd" id="jkh"><small>' + esc(cfg.title) + '</small><h1>الدخول إلى الحصة</h1></div>'; }
    async function postJoin(name) {
      var url = NTFY + cfg.topic(S) + '-j?message=' + encodeURIComponent('J:' + b64e(JSON.stringify({ s: S, d: dev, n: name })));
      for (var i = 0; i < 4; i++) {
        try { var r = await fetch(url, { method: 'POST' }); if (r.ok) return true; if (r.status === 429) { await new Promise(function (z) { setTimeout(z, 3000 + Math.random() * 2000); }); continue; } } catch (e) {}
        await new Promise(function (z) { setTimeout(z, 1500); });
      }
      return false;
    }
    function form(msg) {
      box.innerHTML = head() + '<div class="jk-card"><h2>اكتبي اسمك للدخول</h2><input id="jkn" maxlength="40" autocomplete="name" placeholder="اسمك الأول والأخير" value="' + esc(cfg.getName()) + '"><button class="jk-go" id="jkg">دخول</button><p class="jk-off" id="jkm" role="status">' + (msg || '') + '</p></div>';
      var i = box.querySelector('#jkn'), g = box.querySelector('#jkg');
      var upd = function () { g.disabled = !i.value.trim(); }; i.addEventListener('input', upd); upd();
      g.onclick = async function () {
        var n = i.value.trim(); if (!n) return; g.disabled = true; g.textContent = 'جارٍ الدخول…';
        cfg.setName(n); var ok = await postJoin(n);
        if (ok) { ls.set(jk, { t: Date.now() }); start(); } else { g.textContent = 'دخول'; g.disabled = false; box.querySelector('#jkm').textContent = 'تعذّر الدخول. تأكدي من الإنترنت ثم حاولي مرة أخرى.'; }
      };
    }
    function waitCard(txt) {
      return '<div class="jk-card"><h2>مرحبًا ' + esc(cfg.getName()) + ' 👋</h2><p style="margin:4px 0 10px;font-weight:700"><span class="jk-pulse"></span>' + (txt || 'بانتظار المعلمة…') + '</p><p style="margin:0;opacity:.8">سيظهر النشاط هنا تلقائيًا عندما تصل إليه المعلمة. لا تغلقي هذه الصفحة.</p><p id="jkc" style="margin:10px 0 0;font-size:13px"></p></div>';
    }
    function start() {
      box.innerHTML = head() + '<div id="jkw"></div><div id="jka"></div>';
      wait = box.querySelector('#jkw'); actBox = box.querySelector('#jka'); shown = '';
      wait.innerHTML = waitCard();
      var nm = cfg.getName(); postJoin(nm); /* idempotent: the teacher de-duplicates by device id */
      connect();
    }
    var lastRaw = '', pollT = null;
    async function poll() {
      try {
        var r = await fetch(NTFY + cfg.topic(S) + '-c/json?poll=1&since=all'); if (!r.ok) return; var t = await r.text(), best = null;
        t.split('\n').forEach(function (l) {
          if (!l) return; var o; try { o = JSON.parse(l); } catch (x) { return; }
          if (o.event !== 'message' || typeof o.message !== 'string' || o.message.indexOf('C:') !== 0) return;
          var m; try { m = JSON.parse(b64d(o.message.slice(2))); } catch (x) { return; }
          if (!m || m.s !== S) return; if (!best || o.time >= best.t) best = { t: o.time, m: m };
        });
        if (best) { var raw = JSON.stringify(best.m); if (raw !== lastRaw) { lastRaw = raw; latest = best.m; clearTimeout(ctl); ctl = setTimeout(apply, 350); } }
      } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && wait) { connect(); poll(); } });
    function connect() {
      if (!pollT) { pollT = setInterval(poll, 4000); poll(); }
      if (es) es.close();
      es = new EventSource(NTFY + cfg.topic(S) + '-c/sse?since=all');
      es.onopen = function () { conn(true); }; es.onerror = function () { conn(false); };
      es.onmessage = function (e) {
        var o; try { o = JSON.parse(e.data); } catch (x) { return; }
        if (o.event !== 'message' || typeof o.message !== 'string' || o.message.indexOf('C:') !== 0) return;
        var m; try { m = JSON.parse(b64d(o.message.slice(2))); } catch (x) { return; }
        if (!m || m.s !== S) return;
        lastRaw = JSON.stringify(m); latest = m; clearTimeout(ctl); ctl = setTimeout(apply, 350);
      };
    }
    function conn(on) { var c = box.querySelector('#jkc'); if (c) { c.textContent = on ? '● متصلة' : '○ جارٍ إعادة الاتصال…'; c.className = on ? 'jk-ok' : 'jk-off'; } }
    function apply() {
      var h0 = box.querySelector('#jkh');
      var a = latest && latest.a || '', cl = latest && latest.cl || [];
      if (!a) { if (shown !== '') { shown = ''; actBox.innerHTML = ''; } if (h0) h0.style.display = ''; wait.style.display = ''; wait.innerHTML = waitCard(); return; }
      var key = a + (cl.indexOf(a) >= 0 ? '|c' : '');
      if (key === shown) return;
      if (cl.indexOf(a) >= 0) { shown = key; actBox.innerHTML = ''; if (h0) h0.style.display = ''; wait.style.display = ''; wait.innerHTML = waitCard('انتهى استقبال الإجابات لهذا النشاط. بانتظار المعلمة…'); return; }
      actBox.innerHTML = ''; var ok = cfg.renderAct(a, actBox, true);
      if (ok === false) { shown = ''; if (h0) h0.style.display = ''; wait.style.display = ''; wait.innerHTML = waitCard(); return; }
      shown = key; wait.style.display = 'none'; var h = box.querySelector('#jkh'); if (h) h.style.display = 'none';
    }
    if (ls.get(jk, null) && cfg.getName()) start(); else form();
  }

  window.JoinKit = { teacher: teacher, student: student };
})();
