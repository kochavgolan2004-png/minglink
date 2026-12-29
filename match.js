/*
 * Minglink matching logic.
 * Pure functions with no DOM access, so they run in the browser and in Node (for tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Minglink = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_TAGS = 8;
  var MAX_TAG_LENGTH = 40;
  var MIN_PARTIAL_MATCH = 3;

  function normalizeTag(tag) {
    return String(tag).trim().toLowerCase().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
  }

  /** Turns "Python, marketing ,python" (or an array) into ["python", "marketing"]. */
  function parseTags(input) {
    var text = Array.isArray(input) ? input.join(',') : String(input || '');
    var seen = {};
    var tags = [];
    text.split(/[,\u060C\n]/).forEach(function (raw) {
      var tag = normalizeTag(raw);
      if (tag && !seen[tag] && tags.length < MAX_TAGS) {
        seen[tag] = true;
        tags.push(tag);
      }
    });
    return tags;
  }

  /** Exact match, or one tag contains the other (if the shorter one has 3+ characters). */
  function tagsMatch(a, b) {
    if (a === b) return true;
    var shorter = a.length <= b.length ? a : b;
    var longer = shorter === a ? b : a;
    return shorter.length >= MIN_PARTIAL_MATCH && longer.indexOf(shorter) !== -1;
  }

  /** Returns the "seeks" tags that are covered by at least one of the "offers" tags. */
  function coveredSeeks(offers, seeks) {
    return (seeks || []).filter(function (seek) {
      return (offers || []).some(function (offer) {
        return tagsMatch(offer, seek);
      });
    });
  }

  /**
   * Compares two profiles in both directions.
   * score = share of all "seeks" (mine + theirs) that the other person can help with, 0-100.
   */
  function matchProfiles(me, them) {
    var theyHelpMe = coveredSeeks(them.offers, me.seeks);
    var iHelpThem = coveredSeeks(me.offers, them.seeks);
    var possible = (me.seeks || []).length + (them.seeks || []).length;
    var score = possible === 0 ? 0 : Math.round((100 * (theyHelpMe.length + iHelpThem.length)) / possible);
    return { score: score, theyHelpMe: theyHelpMe, iHelpThem: iHelpThem };
  }

  function cleanText(value, maxLength) {
    return String(value || '').trim().slice(0, maxLength);
  }

  function sanitizeProfile(profile) {
    var p = profile || {};
    return {
      v: 1,
      name: cleanText(p.name, 60),
      role: cleanText(p.role, 80),
      offers: parseTags(p.offers),
      seeks: parseTags(p.seeks),
      contact: cleanText(p.contact, 200)
    };
  }

  /** Builds a safe link from the contact text. Anything else (e.g. "javascript:") gives "". */
  function contactHref(contact) {
    var c = String(contact || '').trim();
    if (/^https?:\/\/[^\s]+$/i.test(c)) return c;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return 'mailto:' + c;
    if (/^\+[\d\s()-]{7,}$/.test(c)) return 'https://wa.me/' + c.replace(/\D/g, '');
    if (/^[\d\s()-]{7,}$/.test(c)) return 'tel:' + c.replace(/[^\d]/g, '');
    return '';
  }

  function toBase64Url(text) {
    var bytes = new TextEncoder().encode(text);
    var binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(encoded) {
    var b64 = String(encoded).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var binary = atob(b64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  function encodeProfile(profile) {
    return toBase64Url(JSON.stringify(sanitizeProfile(profile)));
  }

  /** Returns a clean profile, or null if the code is broken or has no name. */
  function decodeProfile(encoded) {
    try {
      var profile = sanitizeProfile(JSON.parse(fromBase64Url(encoded)));
      return profile.name ? profile : null;
    } catch (e) {
      return null;
    }
  }

  return {
    MAX_TAGS: MAX_TAGS,
    parseTags: parseTags,
    tagsMatch: tagsMatch,
    matchProfiles: matchProfiles,
    sanitizeProfile: sanitizeProfile,
    contactHref: contactHref,
    encodeProfile: encodeProfile,
    decodeProfile: decodeProfile
  };
});
