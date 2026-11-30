/* Lets the lesson run outside Claude: same db/user calls, backed by /api/db on Vercel. */
(function(){
  if (window.claude) return;
  if (/github\.io$/.test(location.hostname)) { location.replace('https://mawhiba8-6vak.vercel.app/unit5/' + location.hash); return; }
  var H = location.hostname;
  if (/github\.io$/.test(H) || location.protocol === 'file:') return; // no backend here
  var API = '/api/db';
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  var uid = ls('mw_uid'); if (!uid) { uid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); ls('mw_uid', uid); }
  var key = ls('mw_key') || '';
  function call(body){
    body.key = key;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function(r){ return r.json().then(function(j){ if (!r.ok) throw new Error(j.error || 'http'); return j; }); });
  }
  var adminP = key ? call({ op: 'check' }).then(function(j){ return !!j.admin; }, function(){ return false; }) : Promise.resolve(false);
  function mkDoc(v){ return { id: v.id, data: function(){ return v.data; } }; }
  function snapOf(docs){ return { docs: docs.map(mkDoc), size: docs.length }; }
  function poll(fn, cb, eb){
    var last = null, stop = false;
    function tick(){
      if (stop) return;
      fn().then(function(r){ var s = JSON.stringify(r); if (s !== last) { last = s; cb(r); } }, function(e){ if (eb) eb(e); });
    }
    tick(); var t = setInterval(tick, 6000);
    return function(){ stop = true; clearInterval(t); };
  }
  function docRef(col, id){
    return {
      get: function(){ return call({ op: 'get', col: col, id: id }).then(function(j){ return { exists: !!j.exists, data: function(){ return j.data; } }; }); },
      set: function(d){ return call({ op: 'set', col: col, id: id, data: d }); },
      delete: function(){ return call({ op: 'delete', col: col, id: id }); },
      onSnapshot: function(cb, eb){
        return poll(function(){ return call({ op: 'get', col: col, id: id }); },
          function(j){ cb({ exists: !!j.exists, data: function(){ return j.data; } }); }, eb);
      }
    };
  }
  function colRef(col, q){
    q = q || {};
    function load(){ return call({ op: 'list', col: col }).then(function(j){
      var d = j.docs || [];
      if (q.by) d.sort(function(a, b){ var x = a.data[q.by] || 0, y = b.data[q.by] || 0; return q.dir === 'desc' ? y - x : x - y; });
      if (q.n) d = d.slice(0, q.n);
      return d; }); }
    return {
      doc: function(id){ return docRef(col, id); },
      get: function(){ return load().then(snapOf); },
      orderBy: function(f, dir){ return colRef(col, { by: f, dir: dir, n: q.n }); },
      limit: function(n){ return colRef(col, { by: q.by, dir: q.dir, n: n }); },
      onSnapshot: function(cb, eb){ return poll(load, function(d){ cb(snapOf(d)); }, eb); }
    };
  }
  var db = {
    collection: function(c){ return colRef(c); },
    doc: function(p){ var a = p.split('/'); return docRef(a[0], a[1]); }
  };
  var user = {
    id: function(){ return Promise.resolve(uid); },
    isOwner: function(){ return adminP; },
    canEdit: function(){ return adminP; }
  };
  window.claude = { use: function(n){ return Promise.resolve(n === 'db' ? db : n === 'user' ? user : null); } };
  window.mwTeacherLogin = function(){
    var k = window.prompt('كلمة سر المعلمة'); if (!k) return;
    key = k; call({ op: 'check' }).then(function(j){
      if (j.admin) { ls('mw_key', k); location.reload(); } else { key = ''; window.alert('كلمة السر غير صحيحة'); }
    }, function(){ key = ''; window.alert('تعذّر الاتصال'); });
  };
  document.addEventListener('DOMContentLoaded', function(){
    var b = document.createElement('button');
    b.textContent = key ? 'خروج المعلمة' : 'دخول المعلمة';
    b.style.cssText = 'position:fixed;left:8px;bottom:56px;z-index:30;font:12px sans-serif;opacity:.5;border:1px solid #888;background:#fff;color:#333;border-radius:8px;padding:3px 8px;cursor:pointer';
    b.onclick = function(){ if (key) { ls('mw_key', ''); location.reload(); } else window.mwTeacherLogin(); };
    document.body.appendChild(b);
  });
})();
