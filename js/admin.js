// لإضافة الأعمال والفصول: Ctrl + Shift + P
var CONTENT = { v: 0, t: { ar: {}, en: {} }, yt: '', dc: '', m: null };

function db(value) {
  return new Promise(function (ok, fail) {
    var open = indexedDB.open('minetoon', 1);
    open.onupgradeneeded = function () { open.result.createObjectStore('s'); };
    open.onerror = fail;
    open.onsuccess = function () {
      var tx = open.result.transaction('s', 'readwrite'), s = tx.objectStore('s');
      var req = value === undefined ? s.get('content') : value === null ? s.delete('content') : s.put(value, 'content');
      tx.oncomplete = function () { ok(req.result); };
      tx.onerror = tx.onabort = fail;
    };
  });
}

var READY = db().catch(function () { return null; }).then(function (local) {
  var file = window.SITE_CONTENT;
  var use = local && (!file || local.v >= file.v) ? local : file;
  if (use) CONTENT = use;
  if (CONTENT.m) Array.prototype.splice.apply(MANHWA, [0, MANHWA.length].concat(CONTENT.m));
});

function save() {
  CONTENT.v = Date.now();
  CONTENT.m = MANHWA;
  return db(CONTENT).catch(function () { alert('تعذر الحفظ: قد تكون مساحة المتصفح ممتلئة'); throw new Error('save'); });
}

function shrink(file) {
  return new Promise(function (ok, fail) {
    var img = new Image();
    img.onerror = fail;
    img.onload = function () {
      var k = Math.min(1, 1000 / img.width), c = document.createElement('canvas');
      c.width = img.width * k;
      c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.src = URL.createObjectURL(file);
  });
}

function designer() {
  var old = document.getElementById('designer');
  var on = !old;
  try { sessionStorage.setItem('design', on ? '1' : ''); } catch (e) {}
  document.querySelectorAll('[data-i18n]').forEach(function (el) { el.contentEditable = on; });
  if (!on) return old.remove();

  var box = document.createElement('aside'), mi = 0, ci = 0;
  box.id = 'designer';
  box.dir = 'rtl';
  box.style.cssText = 'position:fixed;z-index:999;top:0;bottom:0;left:0;width:min(320px,100%);overflow:auto;padding:14px;background:#111827;color:#fff;font:14px Tajawal,sans-serif;box-shadow:0 0 24px #000';
  var field = function (id, label, type) {
    return '<label style="display:block;margin:8px 0">' + label + '<input id="d-' + id + '" type="' + (type || 'text') + '"' +
      (type === 'file' ? ' accept="image/*"' : '') + ' style="display:block;width:100%;box-sizing:border-box;padding:6px"></label>';
  };
  var btn = function (id, label) { return '<button type="button" id="d-' + id + '" style="margin:4px;padding:7px 10px;cursor:pointer">' + label + '</button>'; };
  box.innerHTML = '<h3>وضع المصمم</h3><p>اضغط على أي نص محدد في الصفحة لتعديله.</p>' +
    '<select id="d-m" style="width:100%;padding:6px"></select>' + btn('addm', '+ مانهوا') + btn('delm', 'حذف') +
    field('title', 'الاسم') + field('text', 'الوصف') + field('genre', 'التصنيفات') + field('cover', 'صورة الغلاف', 'file') +
    '<hr><select id="d-c" style="width:100%;padding:6px"></select>' + btn('addc', '+ فصل') + btn('delc', 'حذف الفصل') +
    field('ctitle', 'عنوان الفصل') +
    '<label style="display:block">صفحات الفصل (اختر عدة صور)<input id="d-pages" type="file" accept="image/*" multiple></label><p id="d-count"></p>' +
    '<hr>' + field('yt', 'رابط YouTube') + field('dc', 'رابط Discord') +
    btn('save', 'حفظ') + (window.HOME ? '' : btn('export', 'تصدير للنشر')) + btn('reset', 'استرجاع الأصل') + btn('close', 'إغلاق') + '<p id="d-msg"></p>';
  document.body.appendChild(box);

  var $ = function (id) { return box.querySelector('#d-' + id); };
  var list = function (m) {
    if (!m.list) {
      m.list = [];
      for (var i = 1; i <= m.chapters; i++) m.list.push({ title: '', images: (m.pages && m.pages[i]) || [] });
    }
    return m.list;
  };
  function fill() {
    var m = MANHWA[mi], l = list(m);
    ci = Math.max(0, Math.min(ci, l.length - 1));
    $('m').innerHTML = '';
    MANHWA.forEach(function (x, i) { $('m').add(new Option(x.title.ar, i)); });
    $('m').value = mi;
    $('c').innerHTML = '';
    l.forEach(function (c, i) { $('c').add(new Option('الفصل ' + (i + 1) + ' ' + c.title, i)); });
    $('c').value = ci;
    $('title').value = m.title.ar;
    $('text').value = m.text.ar;
    $('genre').value = m.genre.ar;
    $('ctitle').value = l[ci] ? l[ci].title : '';
    $('count').textContent = l[ci] ? 'الصفحات المرفوعة: ' + l[ci].images.length : 'لا توجد فصول';
    $('yt').value = CONTENT.yt;
    $('dc').value = CONTENT.dc;
  }
  function read() {
    var m = MANHWA[mi];
    ['title', 'text', 'genre'].forEach(function (k) {
      var v = $(k).value.trim();
      if (v !== m[k].ar) m[k] = { ar: v, en: v };
    });
    if (m.list[ci]) m.list[ci].title = $('ctitle').value.trim();
    m.chapters = m.list.length;
    CONTENT.yt = /^https:\/\//.test($('yt').value) ? $('yt').value : '';
    CONTENT.dc = /^https:\/\//.test($('dc').value) ? $('dc').value : '';
  }
  var done = function () { return save().then(function () { location.reload(); }); };

  $('m').onchange = function () { var next = +this.value; read(); mi = next; ci = 0; fill(); };
  $('c').onchange = function () { var next = +this.value; read(); ci = next; fill(); };
  $('addm').onclick = function () {
    read();
    var name = { ar: 'مانهوا جديدة', en: 'New manhwa' };
    MANHWA.push({ id: 'n' + Date.now(), added: true, icon: '📖', chapters: 0, title: name, text: { ar: '', en: '' }, genre: { ar: '', en: '' }, list: [] });
    mi = MANHWA.length - 1;
    fill();
  };
  $('addc').onclick = function () { read(); list(MANHWA[mi]).push({ title: '', images: [] }); ci = MANHWA[mi].list.length - 1; MANHWA[mi].chapters = ci + 1; fill(); };
  var confirmTwice = function (b, run) {
    var label = b.textContent;
    b.onclick = function () {
      if (b.textContent === label) { b.textContent = 'اضغط للتأكيد'; setTimeout(function () { b.textContent = label; }, 3000); }
      else run();
    };
  };
  confirmTwice($('delm'), function () { if (MANHWA.length > 1) { MANHWA.splice(mi, 1); mi = ci = 0; fill(); } });
  confirmTwice($('delc'), function () { var m = MANHWA[mi]; m.list.splice(ci, 1); m.chapters = m.list.length; fill(); });
  confirmTwice($('reset'), function () { db(null).then(function () { location.reload(); }); });
  $('cover').onchange = function () {
    var m = MANHWA[mi];
    shrink(this.files[0]).then(function (src) { m.cover = src; $('msg').textContent = 'تم رفع الغلاف، اضغط حفظ'; });
  };
  $('pages').onchange = function () {
    var chapterNow = MANHWA[mi].list[ci];
    if (!chapterNow) { $('msg').textContent = 'أنشئ فصلًا أولًا'; return; }
    var files = [].slice.call(this.files).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    $('msg').textContent = 'جارٍ الرفع...';
    Promise.all(files.map(shrink)).then(function (srcs) {
      chapterNow.images = srcs;
      $('msg').textContent = 'تم رفع ' + srcs.length + ' صفحة، اضغط حفظ';
      $('count').textContent = 'الصفحات المرفوعة: ' + srcs.length;
    });
  };
  $('save').onclick = function () { read(); done(); };
  $('close').onclick = designer;
  if ($('export')) $('export').onclick = function () {
    read();
    save().then(function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['window.SITE_CONTENT = ' + JSON.stringify(CONTENT) + ';'], { type: 'text/javascript' }));
      a.download = 'content.js';
      a.click();
    });
  };
  fill();
}

document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); if (window.Admin && Admin.role) READY.then(designer); }
});
// للهاتف: اضغط 5 مرات على By: Panda
var taps = 0;
document.addEventListener('click', function (e) {
  if (e.target.closest('.site-foot') && ++taps === 5) { taps = 0; window.toggleEditor(); }
  if (e.target.closest('[contenteditable="true"]')) { e.preventDefault(); e.stopPropagation(); }
}, true);
document.addEventListener('focusout', function (e) {
  var key = e.target.getAttribute && e.target.getAttribute('data-i18n');
  if (!key || e.target.contentEditable !== 'true') return;
  CONTENT.t[document.documentElement.lang][key] = e.target.textContent;
  save();
});
READY.then(function () {
  setTimeout(function () {
    try { if (sessionStorage.getItem('design') && !document.getElementById('designer')) designer(); } catch (e) {}
  }, 100);
});
