/* Small RFC 4180 CSV parser and writer. Browser: window.CSV. Node: require('./csv.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CSV = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function parse(text) {
    var rows = [], row = [], cell = '', q = false, s = String(text).replace(/^\uFEFF/, '');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.length > 1 || r[0] !== ''; });
  }
  function cell(v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function stringify(rows) { return rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n'); }
  /** Rows with a header -> objects with lower-case keys */
  function objects(text) {
    var r = parse(text); if (!r.length) return [];
    var h = r[0].map(function (x) { return x.trim().toLowerCase(); });
    return r.slice(1).map(function (row) { var o = {}; h.forEach(function (k, i) { o[k] = (row[i] || '').trim(); }); return o; });
  }
  return { parse: parse, stringify: stringify, objects: objects };
});
