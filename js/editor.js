// التعديل المباشر على الشاشة: Ctrl + P
(function () {
  'use strict';
  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  var q = new URLSearchParams(location.search);
  var KEY = page + '|' + (q.get('id') || '') + '|' + (q.get('ch') || '');
  var data = { v: 0, pages: {}, dirty: {} }, edits = {}, history = [];
  var on = false, selected = null, bar, tools, timer, lastTyped = null;
  var SKIP = 'script,style,svg,select,option,input,textarea,[data-editor-ui]';

  function idb(value) {
    return new Promise(function (ok, fail) {
      var open = indexedDB.open('minetoon-edits', 1);
      open.onupgradeneeded = function () { open.result.createObjectStore('s'); };
      open.onerror = fail;
      open.onsuccess = function () {
        var tx = open.result.transaction('s', 'readwrite'), s = tx.objectStore('s');
        var req = value === undefined ? s.get('edits') : value === null ? s.delete('edits') : s.put(value, 'edits');
        tx.oncomplete = function () { ok(req.result); };
        tx.onerror = tx.onabort = fail;
      };
    });
  }
  function save() {
    clearTimeout(timer); timer = null;
    data.v = Date.now();
    data.pages[KEY] = edits;
    data.dirty[KEY] = data.v;
    return idb(data).catch(function () { alert('تعذر الحفظ: مساحة المتصفح ممتلئة'); });
  }
  function later() { clearTimeout(timer); timer = setTimeout(save, 400); }
  function remember() { history.push(JSON.stringify(edits)); if (history.length > 30) history.shift(); }

  function path(el) {
    var parts = [];
    while (el && el !== document.body) {
      var i = 1, s = el;
      while ((s = s.previousElementSibling)) if (s.tagName === el.tagName) i++;
      parts.unshift(el.tagName.toLowerCase() + ':nth-of-type(' + i + ')');
      el = el.parentElement;
    }
    return 'body > ' + parts.join(' > ');
  }
  function lang() { return document.documentElement.lang || 'ar'; }

  function textElements() {
    var out = [];
    [].forEach.call(document.body.querySelectorAll('*'), function (el) {
      if (el.closest(SKIP) || out.some(function (p) { return p.contains(el); })) return;
      var has = [].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (has || el.hasAttribute('data-text-edited')) out.push(el);
    });
    return out;
  }

  function apply() {
    observer.disconnect();
    Object.keys(edits).forEach(function (k) {
      var p = k.split('|'), type = p[0], el = document.querySelector(p[p.length - 1]);
      if (!el) return;
      if (type === 'text') {
        if (p[1] !== lang()) return;
        if (el.innerHTML !== edits[k]) el.innerHTML = edits[k];
        el.setAttribute('data-text-edited', '');
      } else if (type === 'img') {
        if (el.getAttribute('src') !== edits[k]) el.setAttribute('src', edits[k]);
      } else if (type === 'bg') {
        el.style.setProperty('--img', "url('" + edits[k] + "')");
      } else if (type === 'del') el.style.setProperty('display', 'none', 'important');
    });
    if (on) mark();
    watch();
  }
  var observer = new MutationObserver(function () { apply(); });
  function watch() { observer.observe(document.body, { childList: true, subtree: true, characterData: true }); }

  function mark() {
    textElements().forEach(function (el) { if (el.contentEditable !== 'true') el.contentEditable = 'true'; });
  }

  function button(label, run, color) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'font:bold 14px Tahoma,sans-serif;border:0;border-radius:8px;padding:8px 12px;margin:3px;cursor:pointer;color:#fff;background:' + (color || '#334155');
    b.onmousedown = function (e) { e.preventDefault(); };
    b.onclick = run;
    return b;
  }
  function panel(css) {
    var d = document.createElement('div');
    d.setAttribute('data-editor-ui', '');
    d.dir = 'rtl';
    d.style.cssText = 'position:fixed;z-index:2147483647;background:#0f172a;border-radius:12px;padding:4px;box-shadow:0 6px 24px #000a;' + css;
    document.documentElement.appendChild(d);
    return d;
  }

  function select(el) {
    if (selected) selected.removeAttribute('data-selected');
    selected = el && el !== document.body && el !== document.documentElement ? el : null;
    if (selected) selected.setAttribute('data-selected', '');
    tools.style.display = selected ? 'block' : 'none';
  }

  function pickImage(type, el) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = function () {
      if (!input.files[0]) return;
      shrink(input.files[0]).then(function (src) {
        remember();
        edits[type + '|' + path(el)] = src;
        apply(); save();
      });
    };
    input.click();
  }

  function remove() {
    if (!selected) return;
    remember();
    edits['del|' + path(selected)] = 1;
    select(null);
    apply(); save();
  }
  function reloadWith(next) {
    edits = next;
    save().then(function () {
      sessionStorage.setItem('editing', '1');
      sessionStorage.setItem('editing-history', JSON.stringify(history));
      location.reload();
    });
  }
  function undo() { if (history.length) reloadWith(JSON.parse(history.pop())); }
  // النشر للجميع: يكتب التعديلات في GitHub برمز لا يملكه إلا المشرف
  var API = 'https://api.github.com/repos/evlianchan/MineToon-Manhwa/contents/js';
  function github(url, token, options) {
    options = options || {};
    options.cache = 'no-store';
    options.headers = { Authorization: 'Bearer ' + token, Accept: options.accept || 'application/vnd.github+json' };
    return fetch(url, options).then(function (r) { if (!r.ok) throw r.status; return r; });
  }
  function upload(name, token, build) {
    return github(API, token).then(function (r) { return r.json(); }).then(function (list) {
      var file = list.filter(function (f) { return f.name === name; })[0];
      var old = file ? github(API + '/' + name, token, { accept: 'application/vnd.github.raw+json' }).then(function (r) { return r.text(); }) : Promise.resolve('');
      return old.then(function (text) {
        var bytes = new TextEncoder().encode(build(text)), bin = '';
        for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return github(API + '/' + name, token, { method: 'PUT', body: JSON.stringify({ message: 'تعديل من الموقع: ' + name, content: btoa(bin), sha: file ? file.sha : undefined }) });
      });
    });
  }
  function publish() {
    var token = localStorage.getItem('gh-token') || (prompt('الصق رمز GitHub الخاص بالمشرف') || '').trim();
    if (!token) { alert('لم يتم النشر: التعديل يظهر لك وحدك حتى تدخل الرمز.'); return; }
    var note = panel('top:12px;left:50%;transform:translateX(-50%);color:#fff;padding:10px 16px;font:bold 14px Tahoma');
    note.textContent = 'جارٍ النشر للجميع...';
    save().then(function () {
      return upload('edits.js', token, function (text) {
        var m = text.match(/=\s*(\{[\s\S]*\})\s*;/), out = m ? JSON.parse(m[1]) : { pages: {} };
        Object.keys(data.dirty).forEach(function (k) { out.pages[k] = data.pages[k]; });
        out.v = data.v;
        return 'window.SITE_EDITS = ' + JSON.stringify(out) + ';\n';
      });
    }).then(function () {
      // الأعمال والفصول المضافة من Ctrl + Shift + P
      if (CONTENT.v > ((window.SITE_CONTENT || {}).v || 0))
        return upload('content.js', token, function () { return 'window.SITE_CONTENT = ' + JSON.stringify(CONTENT) + ';\n'; });
    }).then(function () {
      localStorage.setItem('gh-token', token);
      alert('تم النشر. سيظهر للجميع خلال دقائق.');
    }, function (status) {
      if (status === 401 || status === 403 || status === 404) localStorage.removeItem('gh-token');
      alert('فشل النشر (' + status + '). تأكد من الرمز وصلاحيته.');
    }).then(function () { note.remove(); });
  }

  function start() {
    if (on) return;
    on = true;
    var style = document.createElement('style');
    style.id = 'editor-style';
    style.textContent = '[contenteditable="true"]{outline:1px dashed #facc15;outline-offset:2px;cursor:text}' +
      'img,.xcard,.info-hero{cursor:pointer}[data-selected]{outline:3px solid #f43f5e!important;outline-offset:2px}' +
      '.ux-card,.ux-circle,.xcard,.manhwa-info{transform:none!important;transition:none!important}' +
      '.section--reveal{opacity:1!important;transform:none!important}';
    document.head.appendChild(style);
    bar = panel('bottom:12px;left:50%;transform:translateX(-50%);white-space:nowrap');
    bar.append(button('↩ تراجع', undo), 
      button('استرجاع الصفحة', function () { if (this.dataset.sure) { remember(); reloadWith({}); } else { this.dataset.sure = 1; this.textContent = 'اضغط للتأكيد'; } }),
      button('✔ حفظ ونشر', stop, '#15803d'));
    tools = panel('top:12px;left:50%;transform:translateX(-50%);display:none;white-space:nowrap');
    tools.append(button('🗑 حذف', remove, '#be123c'), button('⬆ تحديد الإطار', function () { if (selected) { document.activeElement.blur(); select(selected.parentElement); } }));
    mark();
  }
  function stop() {
    on = false;
    select(null);
    document.querySelectorAll('[contenteditable]').forEach(function (el) { el.removeAttribute('contenteditable'); });
    document.getElementById('editor-style').remove();
    bar.remove(); tools.remove();
    var changed = timer || Object.keys(data.dirty).length || CONTENT.v > ((window.SITE_CONTENT || {}).v || 0);
    (timer ? save() : Promise.resolve()).then(function () { if (changed) publish(); });
  }
  // الصفحات المفتوحة عند الزوار تتحدث تلقائياً عند وجود نشر جديد
  setInterval(function () {
    if (on || document.hidden || Object.keys(data.dirty).length) return;
    fetch('js/edits.js?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (text) {
      var m = text.match(/"v":(\d+)\}\s*;?\s*$/);
      if (m && Number(m[1]) > ((window.SITE_EDITS || {}).v || 0)) location.reload();
    }).catch(function () {});
  }, 60000);
  window.toggleEditor = function () { on ? stop() : start(); };

  window.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); window.toggleEditor(); }
    else if (on && e.key === 'Delete' && selected && !selected.isContentEditable) { e.preventDefault(); remove(); }
  }, true);

  // في وضع التعديل لا تعمل الروابط والأزرار
  window.addEventListener('click', function (e) {
    if (!on || e.target.closest('[data-editor-ui]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var el = e.target.closest('svg') ? e.target.closest('svg').parentElement : e.target;
    var card = el.closest('.xcard, .info-hero');
    select(el.closest('[contenteditable="true"]') || el);
    if (el.tagName === 'IMG') pickImage('img', el);
    else if (el === card || (card && el.classList.contains('xcard__content') || el.classList.contains('manhwa-info'))) pickImage('bg', card);
  }, true);

  document.addEventListener('beforeinput', function (e) { if (on && e.target !== lastTyped) { remember(); lastTyped = e.target; } });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!on || !el.isContentEditable) return;
    el.setAttribute('data-text-edited', '');
    edits['text|' + lang() + '|' + path(el)] = el.innerHTML;
    later();
  });
  document.addEventListener('paste', function (e) {
    if (!on) return;
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  });

  READY.then(function () { return idb().catch(function () { return null; }); }).then(function (local) {
    var file = window.SITE_EDITS || { v: 0, pages: {} };
    data = { v: file.v, pages: Object.assign({}, file.pages), dirty: {} };
    if (local) {
      var dirty = local.dirty || {};
      if (!local.dirty) Object.keys(local.pages).forEach(function (k) { dirty[k] = local.v; });
      Object.keys(dirty).forEach(function (k) {
        if (dirty[k] > file.v) { data.pages[k] = local.pages[k]; data.dirty[k] = dirty[k]; data.v = Math.max(data.v, dirty[k]); }
      });
    }
    edits = data.pages[KEY] || {};
    setTimeout(function () {
      apply();
      if (sessionStorage.getItem('editing')) {
        history = JSON.parse(sessionStorage.getItem('editing-history') || '[]');
        sessionStorage.removeItem('editing');
        start();
      }
    }, 0);
  });
})();
