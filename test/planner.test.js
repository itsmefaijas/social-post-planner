const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../planner.js');

test('month grid', () => {
  const g = P.monthGrid(2027, 1, 0); // Jan 1 2027 is a Friday
  assert.equal(g.length, 42);
  assert.equal(g[5].date, '2027-01-01'); assert.ok(g[5].inMonth);
  assert.equal(g[0].date, '2026-12-27'); assert.ok(!g[0].inMonth);
  assert.equal(P.monthGrid(2027, 1, 6)[6].date, '2027-01-01');
});

test('caption checks', () => {
  assert.equal(P.length('hi 👋'), 4);
  const c = P.checkCaption('x'.repeat(281), 'X (Twitter)');
  assert.equal(c.warnings.length, 1);
  assert.equal(P.checkCaption('#a #b #ഓണം', 'Instagram').hashtags, 3);
});

test('ics output', () => {
  const ics = P.toICS([{ date: '2027-01-05', time: '18:50', platform: 'Instagram', caption: 'Hello, world; new\nline' }]);
  assert.match(ics, /DTSTART:20270105T185000/);
  assert.match(ics, /DTEND:20270105T190500/);
  assert.match(ics, /DESCRIPTION:Hello\\, world\\; new\\nline/);
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
  const long = P.fold('DESCRIPTION:' + 'മ'.repeat(60));
  for (const l of long.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});

test('sort and stats', () => {
  const s = P.sortPosts([{ date: '2027-01-02', time: '10:00' }, { date: '2027-01-01', time: '23:00' }]);
  assert.equal(s[0].date, '2027-01-01');
  assert.deepEqual(P.stats([{ platform: 'Instagram', status: 'Draft' }, { platform: 'Instagram' }]).byStatus, { Draft: 1, Idea: 1 });
});
