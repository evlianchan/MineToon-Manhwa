// التعديل المباشر على الشاشة: Ctrl + P
(function () {
  'use strict';
  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  var q = new URLSearchParams(location.search);
  var KEY = page + '|' + (q.get('id') || '') + '|' + (q.get('ch') || '');
  var data = { v: 0, pages: {} }, edits = {}, history = [];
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
  function publish() {
    save().then(function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['window.SITE_EDITS = ' + JSON.stringify(data) + ';\n'], { type: 'text/javascript' }));
      a.download = 'edits.js';
      a.click();
    });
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
    bar.append(button('↩ تراجع', undo), button('⬇ نشر', publish, '#15803d'),
      button('استرجاع الصفحة', function () { if (this.dataset.sure) { remember(); reloadWith({}); } else { this.dataset.sure = 1; this.textContent = 'اضغط للتأكيد'; } }),
      button('✕ إنهاء', stop));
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
    save();
  }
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
    else if (el === card || (card && el.classList.contains('xcard__content'))) pickImage('bg', card);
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
    var file = window.SITE_EDITS;
    var use = local && (!file || local.v >= file.v) ? local : file;
    if (use) data = use;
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
