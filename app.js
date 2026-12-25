(function () {
  'use strict';
  var P = window.Planner, CSV = window.CSV, $ = function (id) { return document.getElementById(id); };
  var KEY = 'social-planner-v1', DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var st = { posts: [], weekStart: 0 };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.posts)) st = s; } catch (e) {}
  var now = new Date(), view = { y: now.getFullYear(), m: now.getMonth() + 1 }, editing = null;
  function todayIso() { return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'); }
  Object.keys(P.LIMITS).forEach(function (k) { var o = document.createElement('option'); o.textContent = k; $('platform').appendChild(o); });
  $('weekStart').value = String(st.weekStart || 0);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function monthPosts() { var pre = view.y + '-' + String(view.m).padStart(2, '0'); return P.sortPosts(st.posts.filter(function (p) { return p.date.indexOf(pre) === 0; })); }
  function render() {
    $('title').textContent = new Date(view.y, view.m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    var cal = $('cal'), ws = Number(st.weekStart || 0); cal.textContent = '';
    for (var i = 0; i < 7; i++) { var h = document.createElement('div'); h.className = 'dow'; h.textContent = DOW[(ws + i) % 7]; cal.appendChild(h); }
    P.monthGrid(view.y, view.m, ws).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'day' + (c.inMonth ? '' : ' out') + (c.date === todayIso() ? ' today' : '');
      b.dataset.date = c.date; b.setAttribute('aria-label', c.date);
      var n = document.createElement('span'); n.className = 'n'; n.textContent = +c.date.slice(8); b.appendChild(n);
      P.sortPosts(st.posts.filter(function (p) { return p.date === c.date; })).forEach(function (p) {
        var ch = document.createElement('span'); ch.className = 'chip ' + p.status; ch.textContent = (p.time || '') + ' ' + (p.title || p.platform);
        ch.title = p.platform + ': ' + (p.caption || ''); ch.dataset.id = p.id; b.appendChild(ch);
      });
      b.addEventListener('click', function (ev) {
        var id = ev.target && ev.target.dataset && ev.target.dataset.id;
        if (id) edit(st.posts.filter(function (p) { return p.id === id; })[0]); else { edit(null); $('date').value = c.date; }
        $('editor').scrollIntoView({ behavior: 'smooth' });
      });
      cal.appendChild(b);
    });
    var mp = monthPosts(), ul = $('list'); ul.textContent = '';
    mp.forEach(function (p) {
      var li = document.createElement('li'), a = document.createElement('a'); a.href = '#editor';
      a.textContent = p.date + ' ' + (p.time || '') + ' · ' + p.platform + ' · ' + p.status + ' · ' + (p.title || (p.caption || '').slice(0, 40));
      a.addEventListener('click', function () { edit(p); }); li.appendChild(a); ul.appendChild(li);
    });
    var s = P.stats(mp);
    $('stats').textContent = s.total + ' posts this month' + (s.total ? ' · ' + Object.keys(s.byPlatform).map(function (k) { return k + ' ' + s.byPlatform[k]; }).join(', ') : '');
    count();
  }
  function count() {
    var c = P.checkCaption($('caption').value, $('platform').value);
    $('counter').textContent = c.length + ' / ' + (c.limit === Infinity ? '∞' : c.limit) + ' characters · ' + c.hashtags + ' hashtags' + (c.warnings.length ? ' · ' + c.warnings.join('; ') : '');
    $('counter').className = 'counter' + (c.warnings.length ? ' bad' : '');
  }
  function edit(p) {
    editing = p ? p.id : null;
    $('edTitle').textContent = p ? 'Edit post' : 'New post'; $('del').hidden = !p;
    $('date').value = p ? p.date : todayIso(); $('time').value = p ? p.time : '19:00';
    $('platform').value = p ? p.platform : 'Instagram'; $('status').value = p ? p.status : 'Idea';
    $('ptitle').value = p ? p.title : ''; $('caption').value = p ? p.caption : ''; count();
  }
  $('save').addEventListener('click', function () {
    if (!$('date').value) { $('date').focus(); return; }
    var data = { date: $('date').value, time: $('time').value, platform: $('platform').value, status: $('status').value, title: $('ptitle').value.trim(), caption: $('caption').value };
    if (editing) st.posts = st.posts.map(function (p) { return p.id === editing ? Object.assign({ id: p.id }, data) : p; });
    else { data.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); st.posts.push(data); editing = data.id; }
    var d = data.date.split('-'); view = { y: +d[0], m: +d[1] };
    save(); render(); $('edTitle').textContent = 'Edit post'; $('del').hidden = false;
  });
  $('del').addEventListener('click', function () { st.posts = st.posts.filter(function (p) { return p.id !== editing; }); save(); edit(null); render(); });
  $('new').addEventListener('click', function () { edit(null); });
  $('prev').addEventListener('click', function () { view.m--; if (view.m < 1) { view.m = 12; view.y--; } render(); });
  $('next').addEventListener('click', function () { view.m++; if (view.m > 12) { view.m = 1; view.y++; } render(); });
  $('weekStart').addEventListener('change', function () { st.weekStart = Number($('weekStart').value); save(); render(); });
  ['caption', 'platform'].forEach(function (id) { $(id).addEventListener('input', count); $(id).addEventListener('change', count); });
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; a.click(); }
  var tag = function () { return view.y + '-' + String(view.m).padStart(2, '0'); };
  $('csv').addEventListener('click', function () {
    download('posts-' + tag() + '.csv', '\uFEFF' + CSV.stringify([['date', 'time', 'platform', 'status', 'title', 'caption']].concat(monthPosts().map(function (p) { return [p.date, p.time, p.platform, p.status, p.title, p.caption]; }))), 'text/csv');
  });
  $('ics').addEventListener('click', function () {
    var d = new Date(), stamp = d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    download('posts-' + tag() + '.ics', P.toICS(monthPosts(), stamp), 'text/calendar');
  });
  $('imp').addEventListener('change', function () {
    var f = $('imp').files[0]; if (!f) return;
    f.text().then(function (t) {
      CSV.objects(t).forEach(function (o, i) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) return;
        st.posts.push({ id: 'i' + Date.now().toString(36) + i, date: o.date, time: o.time || '', platform: P.LIMITS[o.platform] ? o.platform : 'Instagram', status: o.status || 'Idea', title: o.title || '', caption: o.caption || '' });
      });
      save(); render();
    });
  });
  edit(null); render();
})();
