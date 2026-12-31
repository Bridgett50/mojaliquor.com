// Mo'ja Liquor public site — static build for GitHub Pages.
// Age gate mirrors the original site's behavior: a 21+ confirmation is
// remembered in this browser only (localStorage key moja-age-gate-v1).
(function () {
  var KEY = 'moja-age-gate-v1';
  function confirmed() {
    try { return localStorage.getItem(KEY) === '21-plus'; } catch (e) { return false; }
  }
  var gate = document.getElementById('age-gate');
  if (gate && !confirmed()) {
    gate.hidden = false;
    document.body.style.overflow = 'hidden';
    var form = gate.querySelector('form');
    var error = gate.querySelector('.age-gate-error');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var y = Number(data.get('year')), m = Number(data.get('month')), d = Number(data.get('day'));
      var valid = Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) &&
        y >= 1900 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= 31;
      var born = valid ? new Date(Date.UTC(y, m - 1, d)) : null;
      if (!born || born.getUTCFullYear() !== y || born.getUTCMonth() !== m - 1 || born.getUTCDate() !== d) {
        error.textContent = 'Enter your real birth date.';
        error.hidden = false;
        return;
      }
      var now = new Date();
      var age = now.getFullYear() - y;
      var md = now.getMonth() + 1 - m;
      if (md < 0 || (md === 0 && now.getDate() < d)) age -= 1;
      if (age < 21) {
        error.textContent = 'Mo’ja sells only to adults 21 and older.';
        error.hidden = false;
        return;
      }
      try { localStorage.setItem(KEY, '21-plus'); }
      catch (e) {
        error.textContent = 'This browser could not remember the 21+ confirmation.';
        error.hidden = false;
        return;
      }
      gate.hidden = true;
      document.body.style.overflow = '';
    });
  }

  // Mobile navigation toggle.
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-navigation');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Footer opening-list mini form: opens the visitor's email app.
  var footerForm = document.getElementById('footer-email-form');
  if (footerForm) {
    footerForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var email = footerForm.querySelector('input[type="email"]').value.trim();
      if (!email) return;
      var body = 'Please add me to the Mo’ja Liquor opening list. Email me opening news and event invites.\n\nMy email: ' + email + '\nI am 21 or older: Yes\n\nThis signup does not create an account or order.';
      window.location.href = 'mailto:hello@mojaliquor.com?subject=' +
        encodeURIComponent('Opening list signup') + '&body=' + encodeURIComponent(body);
    });
  }
})();

// Shop page: bottle finder over the static catalog, request list by email.
(function () {
  var root = document.getElementById('shop-app');
  if (!root) return;
  var searchInput = document.getElementById('shop-search');
  var sizeSelect = document.getElementById('shop-size');
  var chipsWrap = document.getElementById('shop-categories');
  var countEl = document.getElementById('shop-count');
  var grid = document.getElementById('shop-grid');
  var moreBtn = document.getElementById('shop-more');
  var emptyEl = document.getElementById('shop-empty');
  var clearBtn = document.getElementById('shop-clear');
  var requestBtn = document.getElementById('shop-request');
  var requestCount = document.getElementById('request-count');
  var items = [];
  var category = 'All bottles';
  var limit = 24;
  var basket = new Map();

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function matches(p) {
    var q = searchInput.value.trim().toLowerCase();
    if (category !== 'All bottles' && p.category !== category) return false;
    if (sizeSelect.value !== 'All sizes' && p.size !== sizeSelect.value) return false;
    if (q && p.name.toLowerCase().indexOf(q) === -1) return false;
    return true;
  }
  function basketCount() {
    var n = 0;
    basket.forEach(function (q) { n += q; });
    return n;
  }
  function render() {
    var filtered = items.filter(matches);
    countEl.textContent = filtered.length.toLocaleString('en-US') + ' matching bottle' + (filtered.length === 1 ? '' : 's');
    grid.innerHTML = '';
    filtered.slice(0, limit).forEach(function (p) {
      var card = document.createElement('article');
      card.className = 'bottle-card';
      var inList = basket.get(p.id) || 0;
      var head = '<p class="eyebrow">' + esc(p.category) + '</p><h2>' + esc(p.name) + '</h2><p class="bottle-size">' + esc(p.size) + '</p>';
      if (inList > 0) {
        head += '<div class="quantity"><button type="button" data-dec="' + p.id + '" aria-label="Remove one ' + esc(p.name) + '">−</button>' +
          '<span aria-live="polite">' + inList + ' in request</span>' +
          '<button type="button" data-inc="' + p.id + '" aria-label="Add one ' + esc(p.name) + '">+</button></div>';
      } else {
        head += '<button type="button" class="button compact" data-add="' + p.id + '">Add to request +</button>';
      }
      card.innerHTML = head;
      grid.appendChild(card);
    });
    emptyEl.hidden = filtered.length !== 0;
    moreBtn.hidden = filtered.length <= limit;
    requestCount.textContent = basketCount();
  }
  grid.addEventListener('click', function (event) {
    var add = event.target.closest('[data-add]');
    var inc = event.target.closest('[data-inc]');
    var dec = event.target.closest('[data-dec]');
    var id = add ? add.getAttribute('data-add') : inc ? inc.getAttribute('data-inc') : dec ? dec.getAttribute('data-dec') : null;
    if (!id) return;
    var q = basket.get(id) || 0;
    if (dec) { q -= 1; if (q <= 0) basket.delete(id); else basket.set(id, q); }
    else { basket.set(id, Math.min(999, q + 1)); }
    render();
  });
  function resetLimit() { limit = 24; render(); }
  searchInput.addEventListener('input', resetLimit);
  sizeSelect.addEventListener('change', resetLimit);
  moreBtn.addEventListener('click', function () { limit += 24; render(); });
  clearBtn.addEventListener('click', function () {
    searchInput.value = '';
    sizeSelect.value = 'All sizes';
    category = 'All bottles';
    chipsWrap.querySelectorAll('button').forEach(function (b) {
      var on = b.textContent === 'All bottles';
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    resetLimit();
  });
  requestBtn.addEventListener('click', function (event) {
    event.preventDefault();
    if (!basket.size) {
      window.location.href = 'mailto:hello@mojaliquor.com?subject=' + encodeURIComponent('Bottle request');
      return;
    }
    var lines = ['Mo’ja Liquor — bottle request', ''];
    basket.forEach(function (q, id) {
      var p = items.find(function (x) { return x.id === id; });
      if (p) lines.push(q + ' × ' + p.name + ' (' + p.size + ')');
    });
    lines.push('', 'Please confirm prices, sourcing and availability. A request does not place an order or reserve stock.');
    window.location.href = 'mailto:hello@mojaliquor.com?subject=' +
      encodeURIComponent('Bottle request') + '&body=' + encodeURIComponent(lines.join('\n'));
  });

  fetch('/data/products.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      items = Array.isArray(data) ? data : [];
      var sizes = ['All sizes'].concat(Array.from(new Set(items.map(function (p) { return p.size; }))).sort());
      sizes.forEach(function (s) {
        var o = document.createElement('option');
        o.textContent = s;
        sizeSelect.appendChild(o);
      });
      var cats = ['All bottles'].concat(Array.from(new Set(items.map(function (p) { return p.category; }))).sort());
      cats.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = c;
        if (c === 'All bottles') { b.className = 'selected'; b.setAttribute('aria-pressed', 'true'); }
        b.addEventListener('click', function () {
          category = c;
          chipsWrap.querySelectorAll('button').forEach(function (x) {
            var on = x === b;
            x.classList.toggle('selected', on);
            x.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          resetLimit();
        });
        chipsWrap.appendChild(b);
      });
      render();
    })
    .catch(function () {
      countEl.textContent = '';
      emptyEl.hidden = false;
    });
})();

// Opening list page: review step, then send by email app (same flow as the
// original signup, which offered the email app route).
(function () {
  var form = document.getElementById('opening-form');
  if (!form) return;
  var reviewBox = document.getElementById('opening-review');
  var reviewPre = document.getElementById('opening-body');
  var sendLink = document.getElementById('opening-send');
  var copyBtn = document.getElementById('opening-copy');
  var editBtn = document.getElementById('opening-edit');
  var body = '';
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var name = String(data.get('name') || '').trim();
    var email = String(data.get('email') || '').trim();
    body = ['Mo’ja Liquor — opening list signup', '',
      'Name: ' + name, 'Email: ' + email, 'I am 21 or older: Yes', '',
      'Please add me to the Mo’ja Liquor opening list. Email me opening news and event invites.',
      'This signup does not create an account or order.'].join('\n');
    reviewPre.textContent = body;
    sendLink.href = 'mailto:hello@mojaliquor.com?subject=' +
      encodeURIComponent('Opening list signup — ' + name) + '&body=' + encodeURIComponent(body);
    var mailLink = document.getElementById('opening-mail');
    if (mailLink) mailLink.href = sendLink.href;
    form.hidden = true;
    reviewBox.hidden = false;
    reviewBox.querySelector('h3').focus();
  });
  copyBtn.addEventListener('click', function () {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(body).then(function () { copyBtn.textContent = 'Copied'; });
    }
  });
  editBtn.addEventListener('click', function () {
    reviewBox.hidden = true;
    form.hidden = false;
  });
})();

// Celebrations page: occasion picker feeds the email request.
(function () {
  var select = document.getElementById('celebration-occasion');
  var link = document.getElementById('celebration-send');
  if (!select || !link) return;
  function update() {
    var body = 'Occasion: ' + select.value + '\n\nTell us about your gathering: guests (21+), date, bottles or budget you have in mind.\n\nPlease prepare a celebration quote for review. A request does not place an order or reserve stock.';
    link.href = 'mailto:celebrations@mojaliquor.com?subject=' +
      encodeURIComponent('Celebration quote — ' + select.value) + '&body=' + encodeURIComponent(body);
  }
  select.addEventListener('change', update);
  update();
  document.querySelectorAll('[data-occasion]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      select.value = btn.getAttribute('data-occasion');
      update();
      document.getElementById('celebration-inquiry').scrollIntoView({ block: 'start' });
    });
  });
})();
