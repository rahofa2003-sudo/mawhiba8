/* podium.js — final leaderboard (podium + ranked list). Podium.show([{name, score}]) */
(function () {
  var css = '.pd-ov{position:fixed;inset:0;z-index:300;background:linear-gradient(160deg,#d9d6ff,#c9c3fb 60%,#e4defc);display:flex;flex-direction:column;font-family:inherit;color:#2b2a4c;direction:rtl}' +
    '.pd-top{display:flex;align-items:center;gap:12px;padding:14px 26px}.pd-top h2{margin:0;flex:1;text-align:center;font-size:34px}' +
    '.pd-top button{border:0;border-radius:14px;background:#fff;color:#2b2a4c;font:inherit;font-weight:700;font-size:18px;padding:8px 18px;cursor:pointer;box-shadow:0 3px 0 #b3acec}' +
    '.pd-body{flex:1;min-height:0;display:flex;gap:26px;padding:0 26px 22px;direction:ltr}' +
    '.pd-list{flex:1.1;overflow:auto;display:flex;flex-direction:column;gap:12px;padding:4px 6px 4px 2px;direction:rtl}' +
    '.pd-row{display:flex;align-items:center;gap:14px;background:#fff;border-radius:18px;padding:10px 18px;box-shadow:0 4px 10px rgba(80,70,160,.15)}' +
    '.pd-row .rk{width:36px;font-size:24px;font-weight:800;text-align:center}.pd-row .av{width:52px;height:52px;border-radius:50%;background:#d4d4dc;color:#fff;display:grid;place-items:center;font-size:22px;font-weight:700;flex:none}' +
    '.pd-row .nm{flex:1;font-size:24px;font-weight:700}.pd-row .sc{font-size:26px;font-weight:800;display:flex;align-items:center;gap:6px}.pd-row .sc i{font-style:normal;color:#f5b800}' +
    '.pd-stage{flex:1;display:flex;align-items:flex-end;justify-content:center;gap:0;padding-bottom:10px}' +
    '.pd-col{width:30%;max-width:210px;display:flex;flex-direction:column;align-items:center;text-align:center}' +
    '.pd-col .avs{display:flex;justify-content:center;margin-bottom:6px;position:relative}.pd-col .av{width:76px;height:76px;border-radius:50%;background:#d4d4dc;border:5px solid #fff;color:#fff;display:grid;place-items:center;font-size:32px;font-weight:700;margin-inline:-10px}' +
    '.pd-col .cr{position:absolute;top:-34px;font-size:40px}.pd-col .nm{font-size:22px;font-weight:700;min-height:30px}.pd-col .sc{font-size:24px;font-weight:800;margin:4px 0 8px}.pd-col .sc i{font-style:normal;color:#f5b800}' +
    '.pd-blk{width:100%;border-radius:20px 20px 0 0;display:grid;place-items:end center;padding-bottom:14px;font-size:64px;font-weight:900;animation:pdUp .8s cubic-bezier(.2,.9,.3,1.2) both}' +
    '.pd-b1{height:270px;background:#ffd95c;color:#e0a000}.pd-b2{height:200px;background:#e6e6e9;color:#8b8b95}.pd-b3{height:150px;background:#ffcdb0;color:#d4642a}' +
    '@keyframes pdUp{from{transform:scaleY(.1);transform-origin:bottom;opacity:0}to{transform:none;opacity:1}}';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var AR = '٠١٢٣٤٥٦٧٨٩'; function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function show(rows) {
    if (!document.getElementById('pd-css')) { var st = document.createElement('style'); st.id = 'pd-css'; st.textContent = css; document.head.appendChild(st); }
    var old = document.querySelector('.pd-ov'); if (old) old.remove();
    rows = (rows || []).slice().sort(function (a, b) { return b.score - a.score; });
    var rank = 0, prev = null, ranked = rows.map(function (r) { if (r.score !== prev) { rank++; prev = r.score; } return { name: r.name, score: r.score, rank: rank }; });
    var groups = [1, 2, 3].map(function (k) { return ranked.filter(function (r) { return r.rank === k; }); });
    var init = function (n) { return esc((String(n).trim()[0] || '؟').toUpperCase()); };
    function col(k) {
      var g = groups[k - 1]; if (!g.length) return '<div class="pd-col"></div>';
      var avs = g.slice(0, 3).map(function (r) { return '<span class="av">' + init(r.name) + '</span>'; }).join('');
      return '<div class="pd-col"><div class="avs">' + (k === 1 ? '<span class="cr">👑</span>' : '') + avs + '</div><div class="nm">' + esc(g[0].name) + (g.length > 1 ? ' + ' + ar(g.length - 1) : '') + '</div><div class="sc">' + ar(g[0].score) + ' <i>★</i></div><div class="pd-blk pd-b' + k + '">' + ar(k) + '</div></div>';
    }
    var ov = document.createElement('div'); ov.className = 'pd-ov';
    ov.innerHTML = '<div class="pd-top"><button data-x>إغلاق</button><h2>🏁 لوحة الصدارة — نهاية الحصة</h2><span style="width:90px"></span></div><div class="pd-body"><div class="pd-list">' +
      (ranked.map(function (r) { return '<div class="pd-row"><span class="sc">' + ar(r.score) + ' <i>★</i></span><span class="nm">' + esc(r.name) + '</span><span class="av">' + init(r.name) + '</span><span class="rk">' + ar(r.rank) + '</span></div>'; }).join('') || '<p style="text-align:center;font-size:22px">لا توجد مشاركات.</p>') + '</div><div class="pd-stage">' + col(3) + col(1) + col(2) + '</div></div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-x]').onclick = function () { ov.remove(); };
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', esc2); } });
  }
  window.Podium = { show: show };
})();
