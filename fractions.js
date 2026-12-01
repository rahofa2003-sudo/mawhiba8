/* Shows fractions as stacked numerator/denominator: ½ ¼ ⅓ ... and numeric a/b (no spaces). */
(function () {
  'use strict';
  var V = { '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8] };
  var AR = '٠١٢٣٤٥٦٧٨٩', ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); };
  var DIG = '0-9٠-٩', NUM = '[' + DIG + ']+(?:[.٫][' + DIG + ']+)?';
  var RE = new RegExp('([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])|(?<![' + DIG + '/.:\\w])(' + NUM + ')\\/(' + NUM + ')(?![' + DIG + '/\\w])', 'g');
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|A|TITLE|NOSCRIPT)$/;

  var st = document.createElement('style');
  st.textContent = '.fr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 .18em;line-height:1.15;font-size:.92em;text-align:center;unicode-bidi:isolate;direction:ltr}' +
    '.fr>span{display:block;padding:0 .2em}.fr>span:first-child{border-bottom:.09em solid currentColor}';
  document.head.appendChild(st);

  function frag(num, den) {
    var f = document.createElement('span'); f.className = 'fr'; f.setAttribute('role', 'math');
    f.setAttribute('aria-label', num + ' على ' + den);
    var a = document.createElement('span'), b = document.createElement('span'); a.textContent = num; b.textContent = den;
    f.appendChild(a); f.appendChild(b); return f;
  }
  function fixText(n) {
    var t = n.nodeValue; RE.lastIndex = 0; if (!RE.test(t)) return; RE.lastIndex = 0;
    var out = document.createDocumentFragment(), last = 0, m;
    while ((m = RE.exec(t))) {
      if (m.index > last) out.appendChild(document.createTextNode(t.slice(last, m.index)));
      out.appendChild(m[1] ? frag(ar(V[m[1]][0]), ar(V[m[1]][1])) : frag(/[٠-٩]/.test(m[2] + m[3]) ? m[2] : ar(m[2]), /[٠-٩]/.test(m[2] + m[3]) ? m[3] : ar(m[3])));
      last = m.index + m[0].length;
    }
    if (last < t.length) out.appendChild(document.createTextNode(t.slice(last)));
    n.parentNode.replaceChild(out, n);
  }
  function ok(el) { while (el && el !== document.body) { if (el.nodeType === 1 && (SKIP.test(el.tagName) || el.classList.contains('fr') || el.namespaceURI === 'http://www.w3.org/2000/svg' || el.hasAttribute('data-nofr'))) return false; el = el.parentNode; } return true; }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentNode && ok(root.parentNode)) fixText(root); return; }
    if (root.nodeType !== 1 || !ok(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { if (x.parentNode && ok(x.parentNode)) fixText(x); });
  }
  var q = new Set(), sched = false;
  function flush() { sched = false; var items = Array.from(q); q.clear(); items.forEach(walk); }
  var mo = new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'characterData') q.add(m.target);
      else m.addedNodes.forEach(function (n) { if (!(n.nodeType === 1 && n.classList.contains('fr'))) q.add(n); });
    });
    if (!sched && q.size) { sched = true; (window.requestAnimationFrame || setTimeout)(flush); }
  });
  function start() { walk(document.body); mo.observe(document.body, { childList: true, characterData: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
