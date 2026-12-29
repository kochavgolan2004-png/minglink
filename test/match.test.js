const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../match.js');

test('parseTags splits, trims, lowercases and removes duplicates', () => {
  assert.deepEqual(M.parseTags(' Python, python ,Marketing,, '), ['python', 'marketing']);
});

test('parseTags accepts an array and caps the number of tags', () => {
  const many = Array.from({ length: 20 }, (_, i) => 'tag' + i);
  assert.equal(M.parseTags(many).length, M.MAX_TAGS);
});

test('tagsMatch: exact match and partial match of 3+ characters', () => {
  assert.ok(M.tagsMatch('react', 'react native'));
  assert.ok(M.tagsMatch('ui', 'ui'));
  assert.ok(!M.tagsMatch('ui', 'ui design'));
  assert.ok(!M.tagsMatch('python', 'marketing'));
});

test('matchProfiles scores both directions', () => {
  const me = { offers: ['python'], seeks: ['marketing', 'investors'] };
  const them = { offers: ['marketing'], seeks: ['python developer'] };
  const result = M.matchProfiles(me, them);
  assert.deepEqual(result.theyHelpMe, ['marketing']);
  assert.deepEqual(result.iHelpThem, ['python developer']);
  assert.equal(result.score, 67);
});

test('matchProfiles gives 0 when nobody is looking for anything', () => {
  assert.equal(M.matchProfiles({ offers: ['a'], seeks: [] }, { offers: ['b'], seeks: [] }).score, 0);
});

test('encodeProfile / decodeProfile round-trip Hebrew text', () => {
  const profile = { name: 'דנה', role: 'מאמנת כושר', offers: 'אימון אישי, TRX', seeks: 'שותף טכני', contact: '' };
  const decoded = M.decodeProfile(M.encodeProfile(profile));
  assert.equal(decoded.name, 'דנה');
  assert.deepEqual(decoded.offers, ['אימון אישי', 'trx']);
  assert.deepEqual(decoded.seeks, ['שותף טכני']);
});

test('decodeProfile rejects broken codes and profiles without a name', () => {
  assert.equal(M.decodeProfile('%%%'), null);
  assert.equal(M.decodeProfile('abc'), null);
  assert.equal(M.decodeProfile(M.encodeProfile({ name: '   ' })), null);
});

test('contactHref only builds safe links', () => {
  assert.equal(M.contactHref('javascript:alert(1)'), '');
  assert.equal(M.contactHref('https://www.linkedin.com/in/someone'), 'https://www.linkedin.com/in/someone');
  assert.equal(M.contactHref('dana@example.com'), 'mailto:dana@example.com');
  assert.equal(M.contactHref('+972 50-000-0000'), 'https://wa.me/972500000000');
  assert.equal(M.contactHref('050-000-0000'), 'tel:0500000000');
  assert.equal(M.contactHref('just text'), '');
});
