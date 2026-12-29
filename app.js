/* Minglink UI: create your card, show your QR, and see the match when you scan someone else's. */
(function () {
  'use strict';

  var M = window.Minglink;
  var STORAGE_KEY = 'minglink.profile.v1';
  var VIEWS = ['view-edit', 'view-card', 'view-match'];
  var currentThem = null;

  function $(id) {
    return document.getElementById(id);
  }

  function loadMyProfile() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var profile = raw ? M.sanitizeProfile(JSON.parse(raw)) : null;
      return profile && profile.name ? profile : null;
    } catch (e) {
      return null;
    }
  }

  function saveMyProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      /* Private mode or storage blocked: the card still works for this visit. */
    }
  }

  function cardUrl(profile) {
    return location.origin + location.pathname + '#p=' + M.encodeProfile(profile);
  }

  function show(viewId) {
    VIEWS.forEach(function (id) {
      $(id).hidden = id !== viewId;
    });
    window.scrollTo(0, 0);
  }

  function renderTags(listEl, tags, highlightAgainst) {
    listEl.textContent = '';
    if (!tags.length) {
      var empty = document.createElement('li');
      empty.className = 'empty';
      empty.textContent = '—';
      listEl.appendChild(empty);
      return;
    }
    tags.forEach(function (tag) {
      var li = document.createElement('li');
      li.textContent = tag;
      var isHit = (highlightAgainst || []).some(function (other) {
        return M.tagsMatch(tag, other);
      });
      if (isHit) li.className = 'hit';
      listEl.appendChild(li);
    });
  }

  function fillForm(profile) {
    $('name').value = profile ? profile.name : '';
    $('role').value = profile ? profile.role : '';
    $('offers').value = profile ? profile.offers.join(', ') : '';
    $('seeks').value = profile ? profile.seeks.join(', ') : '';
    $('contact').value = profile ? profile.contact : '';
  }

  function renderEdit(profile) {
    fillForm(profile);
    show('view-edit');
    $('name').focus();
  }

  function renderCard(profile) {
    $('card-name').textContent = profile.name;
    $('card-role').textContent = profile.role;
    renderTags($('card-offers'), profile.offers);
    renderTags($('card-seeks'), profile.seeks);

    var qrBox = $('qr');
    qrBox.textContent = '';
    if (typeof QRCode === 'function') {
      new QRCode(qrBox, { text: cardUrl(profile), width: 240, height: 240, correctLevel: QRCode.CorrectLevel.L });
    } else {
      qrBox.textContent = 'לא הצלחנו לטעון את יוצר הברקוד. אפשר עדיין לשתף את הקישור.';
    }
    show('view-card');
  }

  function matchSummary(result, name) {
    var parts = [];
    if (result.theyHelpMe.length) parts.push(name + ' יכול/ה לעזור לך ב: ' + result.theyHelpMe.join(', '));
    if (result.iHelpThem.length) parts.push('את/ה יכול/ה לעזור ל' + name + ' ב: ' + result.iHelpThem.join(', '));
    return parts.length ? parts.join(' · ') : 'אין חפיפה ישירה, אבל שווה להגיד שלום.';
  }

  function renderMatch(them) {
    var me = loadMyProfile();
    $('them-name').textContent = them.name;
    $('them-role').textContent = them.role;
    renderTags($('them-offers'), them.offers, me ? me.seeks : null);
    renderTags($('them-seeks'), them.seeks, me ? me.offers : null);

    var href = M.contactHref(them.contact);
    var contactLink = $('them-contact');
    $('them-contact-row').hidden = !href;
    if (href) {
      contactLink.href = href;
      contactLink.textContent = them.contact;
    }

    if (me) {
      var result = M.matchProfiles(me, them);
      $('score').textContent = result.score + '%';
      $('match-summary').textContent = matchSummary(result, them.name);
    }
    $('match-box').hidden = !me;
    $('no-profile').hidden = !!me;
    show('view-match');
  }

  function route() {
    var found = location.hash.match(/^#p=([A-Za-z0-9_-]+)$/);
    currentThem = found ? M.decodeProfile(found[1]) : null;
    if (currentThem) return renderMatch(currentThem);

    var me = loadMyProfile();
    if (me) renderCard(me);
    else renderEdit(null);
  }

  function goToMyCard() {
    history.pushState(null, '', location.pathname);
    route();
  }

  function copyLink() {
    var me = loadMyProfile();
    if (!me) return;
    var url = cardUrl(me);
    var button = $('copy-btn');
    var done = function () {
      button.textContent = 'הקישור הועתק';
      setTimeout(function () {
        button.textContent = 'העתקת קישור לכרטיס';
      }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () {
        window.prompt('העתיקו את הקישור:', url);
      });
    } else {
      window.prompt('העתיקו את הקישור:', url);
    }
  }

  function onSave(event) {
    event.preventDefault();
    var profile = M.sanitizeProfile({
      name: $('name').value,
      role: $('role').value,
      offers: $('offers').value,
      seeks: $('seeks').value,
      contact: $('contact').value
    });
    if (!profile.name) {
      $('name').focus();
      return;
    }
    saveMyProfile(profile);
    if (currentThem) renderMatch(currentThem);
    else renderCard(profile);
  }

  $('profile-form').addEventListener('submit', onSave);
  $('edit-btn').addEventListener('click', function () {
    renderEdit(loadMyProfile());
  });
  $('create-btn').addEventListener('click', function () {
    renderEdit(loadMyProfile());
  });
  $('my-card-btn').addEventListener('click', goToMyCard);
  $('copy-btn').addEventListener('click', copyLink);
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);

  route();
})();
