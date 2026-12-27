/* Social post planner logic. Browser: window.Planner. Node: require('./planner.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Planner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // caption length limits (characters) per platform
  var LIMITS = { Instagram: 2200, Facebook: 63206, 'X (Twitter)': 280, LinkedIn: 3000, TikTok: 2200, 'YouTube Shorts': 100, Threads: 500, WhatsApp: 700 };
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  /** 6x7 grid of ISO dates for month m (1-12); weekStart 0=Sun, 1=Mon, 6=Sat */
  function monthGrid(y, m, weekStart) {
    weekStart = weekStart || 0;
    var first = new Date(Date.UTC(y, m - 1, 1)), lead = (first.getUTCDay() - weekStart + 7) % 7, out = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(Date.UTC(y, m - 1, 1 - lead + i));
      out.push({ date: iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), inMonth: d.getUTCMonth() === m - 1 });
    }
    return out;
  }
  /** count characters as people see them (emoji = 1) */
  function length(text) { return Array.from(String(text || '')).length; }
  function checkCaption(text, platform) {
    var lim = LIMITS[platform] || Infinity, n = length(text), tags = (String(text).match(/#[\p{L}\p{N}_]+/gu) || []).length;
    var warn = [];
    if (n > lim) warn.push('Too long for ' + platform + ' (' + n + '/' + lim + ')');
    if (platform === 'Instagram' && tags > 30) warn.push('Instagram allows at most 30 hashtags');
    return { length: n, limit: lim, hashtags: tags, warnings: warn };
  }
  function sortPosts(posts) { return posts.slice().sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); }); }
  function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) {
    var out = [], cur = '', bytes = 0;
    Array.from(line).forEach(function (ch) {
      var b = unescape(encodeURIComponent(ch)).length;
      if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch; bytes += b;
    });
    out.push(cur);
    return out.join('\r\n ');
  }
  /** iCalendar with one 15-minute floating-time event per post */
  function toICS(posts, stamp) {
    stamp = stamp || '20260101T000000Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//itsmefaijas//social-post-planner//EN', 'CALSCALE:GREGORIAN'];
    sortPosts(posts).forEach(function (p, i) {
      var t = (p.time || '09:00').replace(':', ''), d = p.date.replace(/-/g, ''), h = +t.slice(0, 2), m = +t.slice(2) + 15;
      if (m >= 60) { m -= 60; h += 1; } if (h > 23) { h = 23; m = 59; }
      L.push('BEGIN:VEVENT', 'UID:' + (p.id || d + t + '-' + i) + '@social-post-planner', 'DTSTAMP:' + stamp,
        'DTSTART:' + d + 'T' + t + '00', 'DTEND:' + d + 'T' + pad(h) + pad(m) + '00',
        fold('SUMMARY:' + esc('[' + (p.platform || 'Post') + '] ' + (p.title || String(p.caption || '').slice(0, 40)))),
        fold('DESCRIPTION:' + esc(p.caption)), 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  function stats(posts) {
    var byPlatform = {}, byStatus = {};
    posts.forEach(function (p) { byPlatform[p.platform] = (byPlatform[p.platform] || 0) + 1; byStatus[p.status || 'Idea'] = (byStatus[p.status || 'Idea'] || 0) + 1; });
    return { total: posts.length, byPlatform: byPlatform, byStatus: byStatus };
  }

  function addDays(isoDate, n) {
    var p = isoDate.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
    return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  /** Copies of a post every `everyDays` days, `times` more times (ids left for the caller). */
  function repeat(post, everyDays, times) {
    var out = [];
    for (var i = 1; i <= Math.min(Number(times) || 0, 52); i++) {
      var c = {}; for (var k in post) if (k !== 'id') c[k] = post[k];
      c.date = addDays(post.date, i * (Number(everyDays) || 7)); c.status = post.status === 'Posted' ? 'Idea' : post.status;
      out.push(c);
    }
    return out;
  }
  /** Same post for other platforms on the same day. */
  function crossPost(post, platforms) {
    return (platforms || []).filter(function (pl) { return pl !== post.platform && LIMITS[pl]; }).map(function (pl) {
      var c = {}; for (var k in post) if (k !== 'id') c[k] = post[k]; c.platform = pl; return c;
    });
  }
  /** Add hashtags to a caption without repeating ones it already has. */
  function addTags(caption, tags) {
    var have = {}, text = String(caption || '');
    (text.match(/#[\p{L}\p{N}_]+/gu) || []).forEach(function (t) { have[t.toLowerCase()] = 1; });
    var add = String(tags || '').split(/[\s,]+/).filter(Boolean).map(function (t) { return t[0] === '#' ? t : '#' + t; })
      .filter(function (t) { var k = t.toLowerCase(); if (have[k]) return false; have[k] = 1; return true; });
    if (!add.length) return text;
    return text.replace(/\s+$/, '') + (text.trim() ? '\n\n' : '') + add.join(' ');
  }
  function filterPosts(posts, f) {
    f = f || {};
    return posts.filter(function (p) { return (!f.platform || p.platform === f.platform) && (!f.status || p.status === f.status); });
  }
  /** Posts per week of a month view grid, for a weekly goal. */
  function weekly(posts, y, m, weekStart) {
    var g = monthGrid(y, m, weekStart), out = [];
    for (var w = 0; w < 6; w++) {
      var days = g.slice(w * 7, w * 7 + 7);
      if (!days.some(function (d) { return d.inMonth; })) continue;
      var from = days[0].date, to = days[6].date;
      out.push({ from: from, to: to, count: posts.filter(function (p) { return p.date >= from && p.date <= to; }).length });
    }
    return out;
  }

  return { addDays: addDays, repeat: repeat, crossPost: crossPost, addTags: addTags, filterPosts: filterPosts, weekly: weekly, LIMITS: LIMITS, monthGrid: monthGrid, length: length, checkCaption: checkCaption, sortPosts: sortPosts, toICS: toICS, fold: fold, stats: stats };
});
