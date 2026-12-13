/* Лёгкие полифиллы для старых Chromium/WebView (например, Android 8 на часах).
   ES5-синтаксис; не меняет ядро, порядок модулей или логику передачи файлов. */
(function (w) {
  'use strict';
  var A = Array.prototype, S = String.prototype;
  if (!A.includes) A.includes = function (v, from) { return this.indexOf(v, from || 0) !== -1; };
  if (!S.startsWith) S.startsWith = function (s, p) { p = p || 0; return this.substr(p, String(s).length) === String(s); };
  if (!S.endsWith) S.endsWith = function (s, e) { e = e === undefined ? this.length : e; s = String(s); return this.substring(e - s.length, e) === s; };
  if (!A.flat) A.flat = function (depth) {
    var out = [], max = depth === undefined ? 1 : Number(depth), arr = this;
    function add(xs, d) { for (var i = 0; i < xs.length; i++) { var v = xs[i]; if (Array.isArray(v) && d > 0) add(v, d - 1); else out.push(v); } }
    add(arr, max); return out;
  };
  if (!A.flatMap) A.flatMap = function (fn, ctx) { var mapped = A.map.call(this, fn, ctx); return A.flat ? A.flat.call(mapped, 1) : [].concat.apply([], mapped); };
  if (!S.matchAll) S.matchAll = function (re) {
    if (!(re instanceof RegExp) || !re.global) throw new TypeError('matchAll requires a global RegExp');
    var text = String(this), copy = new RegExp(re.source, re.flags || 'g'), out = [], m;
    copy.lastIndex = re.lastIndex;
    while ((m = copy.exec(text)) !== null) { out.push(m); if (m[0] === '') copy.lastIndex++; }
    return out;
  };
  if (!Object.fromEntries) Object.fromEntries = function (iter) { var o = {}; for (var i = 0; i < iter.length; i++) o[iter[i][0]] = iter[i][1]; return o; };
  if (w.Promise && !w.Promise.prototype.finally) w.Promise.prototype.finally = function (fn) {
    var P = this.constructor;
    return this.then(function (v) { return P.resolve(fn()).then(function () { return v; }); }, function (e) { return P.resolve(fn()).then(function () { throw e; }); });
  };
  if (w.Element && !Element.prototype.matches) Element.prototype.matches = Element.prototype.msMatchesSelector || Element.prototype.webkitMatchesSelector;
  if (w.Element && !Element.prototype.closest) Element.prototype.closest = function (sel) {
    var el = this; while (el && el.nodeType === 1) { if (el.matches && el.matches(sel)) return el; el = el.parentElement || el.parentNode; } return null;
  };
  if (w.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = A.forEach;
})(window);
