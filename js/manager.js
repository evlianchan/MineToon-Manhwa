// مدير الأعمال والفصول — يفتح بـ Ctrl + Shift + P أو بإضافة #admin للرابط
(function () {
  'use strict';
  var root, mi = 0, openCh = -1, deleted = null, timer = null, busy = false;
  var dirty = false, queue = Promise.resolve();

  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { el[k] = props[k]; });
    [].slice.call(arguments, 2).forEach(function (c) { if (c) el.append(c); });
    return el;
  }
  function btn(label, run, cls, title) {
    return h('button', { type: 'button', textContent: label, className: cls || '', title: title || label,
      onclick: function () { if (!busy) run.call(this); } });
  }
  function status(text) { var s = root && root.querySelector('.mg-status'); if (s) s.textContent = text; }

  function chapters(m) {
    if (!m.list) {
      m.list = [];
      for (var i = 1; i <= m.chapters; i++) m.list.push({ title: '', images: (m.pages && m.pages[i]) || [] });
      m.pages = {};
    }
    return m.list;
  }
  // كل تعديل يُحفظ على الخادم ويظهر للجميع مباشرة
  function flush() {
    clearTimeout(timer); timer = null;
    queue = queue.then(publish).then(function () { dirty = false; status('✔ حُفظ وظهر للجميع'); },
      function (e) { status('لم يُحفظ: ' + e.message); });
    return queue;
  }
  function changed() {
    MANHWA.forEach(function (m) { if (m.list) m.chapters = m.list.length; });
    dirty = true;
    status('جارٍ الحفظ...');
    clearTimeout(timer);
    timer = setTimeout(flush, 600);
  }
  function move(arr, from, to) {
    if (to < 0 || to >= arr.length) return false;
    arr.splice(to, 0, arr.splice(from, 1)[0]);
    return true;
  }
  function removeAt(arr, i, what) {
    deleted = { arr: arr, i: i, item: arr.splice(i, 1)[0], what: what };
    openCh = -1; changed(); draw();
  }

  // تُرفع الصورة بملفها الأصلي دون أي ضغط. الأكبر من 4MB فقط يُعاد حفظها بأعلى جودة ممكنة
  var MAX = 4 * 1024 * 1024;
  function dataUrl(blob) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = fail;
      r.readAsDataURL(blob);
    });
  }
  function fullImage(file) {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.type) && file.size <= MAX) return dataUrl(file);
    return createImageBitmap(file).then(function (img) {
      function encode(quality, scale) {
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', quality); }).then(function (blob) {
          if (!blob) throw new Error('الصورة كبيرة جدًا على المتصفح');
          if (blob.size <= MAX) return dataUrl(blob);
          return quality > 0.9 ? encode(quality - 0.03, scale) : encode(0.95, scale * 0.9);
        });
      }
      return encode(0.96, 1);
    });
  }

  // رفع صور وترتيبها حسب اسم الملف (1، 2، 10)
  function readImages(files) {
    var list = [].filter.call(files, function (f) { return /^image\//.test(f.type); })
      .sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    var out = [];
    busy = true;
    return list.reduce(function (p, f, i) {
      return p.then(function () { status('جارٍ تجهيز الصور ' + (i + 1) + ' / ' + list.length); return fullImage(f); })
        .then(function (src) { out.push(src); });
    }, Promise.resolve()).then(function () { busy = false; return out; }, function () {
      busy = false; alert('تعذرت قراءة إحدى الصور'); return out;
    });
  }
  function picker(label, multiple, done) {
    var input = h('input', { type: 'file', accept: 'image/*', multiple: multiple, hidden: true });
    input.onchange = function () { readImages(input.files).then(done); };
    var zone = h('div', { className: 'mg-drop' }, btn(label, function () { input.click(); }), input);
    zone.ondragover = function (e) { e.preventDefault(); };
    zone.ondrop = function (e) {
      e.preventDefault();
      if (!busy) readImages(e.dataTransfer.files).then(done);
    };
    return zone;
  }
  function field(label, value, set, area) {
    var input = h(area ? 'textarea' : 'input', { value: value || '' });
    input.oninput = function () { set(input.value); changed(); };
    return h('label', {}, label, input);
  }
  function both(m, key, label, area) {
    return field(label, m[key].ar, function (v) { m[key] = { ar: v, en: v }; }, area);
  }

  function pagesView(ch) {
    var grid = h('div', { className: 'mg-pages' });
    ch.images = ch.images || [];
    ch.images.forEach(function (src, i) {
      grid.append(h('figure', {}, h('img', { src: src, loading: 'lazy', alt: 'صفحة ' + (i + 1) }),
        h('figcaption', { textContent: 'صفحة ' + (i + 1) }),
        h('div', {},
          btn('→', function () { if (move(ch.images, i, i - 1)) { changed(); draw(); } }, '', 'قدّم الصفحة'),
          btn('←', function () { if (move(ch.images, i, i + 1)) { changed(); draw(); } }, '', 'أخّر الصفحة'),
          btn('🗑', function () { removeAt(ch.images, i, 'الصفحة'); openCh = chapters(MANHWA[mi]).indexOf(ch); draw(); }, 'mg-red', 'حذف الصفحة'))));
    });
    return h('div', { className: 'mg-body' },
      picker('＋ أضف صور (أو اسحبها هنا)', true, function (srcs) {
        ch.images = ch.images.concat(srcs); changed(); draw();
      }),
      grid);
  }

  function chapterRow(list, ch, i) {
    var title = h('input', { value: ch.title || '', placeholder: 'عنوان الفصل' });
    title.oninput = function () { ch.title = title.value; changed(); };
    var row = h('li', {},
      h('div', { className: 'mg-row' }, h('b', { textContent: i + 1 }), title,
        btn('🖼 ' + (ch.images || []).length, function () { openCh = openCh === i ? -1 : i; draw(); }, 'mg-blue', 'صور الفصل'),
        btn('▲', function () { if (move(list, i, i - 1)) { openCh = -1; changed(); draw(); } }, '', 'لأعلى'),
        btn('▼', function () { if (move(list, i, i + 1)) { openCh = -1; changed(); draw(); } }, '', 'لأسفل'),
        btn('🗑', function () { removeAt(list, i, 'الفصل'); }, 'mg-red', 'حذف الفصل')));
    if (openCh === i) row.append(pagesView(ch));
    return row;
  }

  function draw() {
    var top = root.scrollTop, m = MANHWA[mi], list = chapters(m);
    var select = h('select', {});
    MANHWA.forEach(function (x, i) { select.add(new Option(x.title.ar, i)); });
    select.value = mi;
    select.onchange = function () { mi = Number(select.value); openCh = -1; deleted = null; draw(); };

    var cover = h('div', { className: 'mg-cover' }, m.cover ? h('img', { src: m.cover, alt: 'الغلاف' }) : null,
      picker(m.cover ? 'غيّر الغلاف' : '＋ أضف غلاف', false, function (s) { if (s[0]) { m.cover = s[0]; changed(); draw(); } }));

    var ol = h('ol', {});
    list.forEach(function (ch, i) { ol.append(chapterRow(list, ch, i)); });

    var box = h('div', { className: 'mg-box' },
      h('header', {}, h('h2', { textContent: 'إدارة الأعمال والفصول' }), btn('✕ إغلاق', close)),
      h('div', { className: 'mg-row' }, select,
        btn('＋ عمل جديد', function () {
          MANHWA.push({ id: 'n' + Date.now(), icon: '📖', chapters: 0, list: [], pages: {},
            title: { ar: 'عمل جديد', en: 'New manhwa' }, text: { ar: '', en: '' }, genre: { ar: '', en: '' } });
          mi = MANHWA.length - 1; openCh = -1; changed(); draw();
        }, 'mg-green'),
        btn('🗑 حذف العمل', function () {
          if (MANHWA.length < 2) return alert('يجب أن يبقى عمل واحد على الأقل');
          var i = mi; mi = 0; removeAt(MANHWA, i, 'العمل');
        }, 'mg-red')),
      deleted ? btn('↩ استرجاع ' + deleted.what + ' المحذوف', function () {
        deleted.arr.splice(deleted.i, 0, deleted.item); deleted = null; changed(); draw();
      }, 'mg-undo') : null,
      h('details', {}, h('summary', { textContent: 'معلومات العمل والغلاف والروابط' }), cover,
        both(m, 'title', 'الاسم'), both(m, 'text', 'الوصف', true), both(m, 'genre', 'التصنيفات (افصل بينها بـ ،)'),
        field('رابط YouTube', CONTENT.yt, function (v) { CONTENT.yt = /^https:\/\//.test(v) ? v : ''; }),
        field('رابط Discord', CONTENT.dc, function (v) { CONTENT.dc = /^https:\/\//.test(v) ? v : ''; })),
      h('h3', { textContent: 'الفصول (' + list.length + ')' }), ol,
      btn('＋ فصل جديد', function () {
        list.push({ title: '', images: [], pdfUrl: '', downloadUrl: '' });
        openCh = list.length - 1; changed(); draw();
      }, 'mg-green mg-wide'),
      h('footer', {}, h('span', { className: 'mg-status', textContent: 'كل تعديل يُحفظ ويظهر للجميع تلقائيًا' }),
        btn('تنزيل نسخة احتياطية', backup)));
    root.replaceChildren(box);
    root.scrollTop = top;
  }

  function backup() {
    flush().then(function () {
      h('a', { download: 'content.js', href: URL.createObjectURL(new Blob(['window.SITE_CONTENT = ' + JSON.stringify(CONTENT) + ';\n'], { type: 'text/javascript' })) }).click();
    });
  }

  // الصور تُرفع ملفات مستقلة ثم تُحفظ الفصول
  function publish() {
    var jobs = [];
    function add(obj, key) { if (/^data:image\//.test(obj[key] || '')) jobs.push([obj, key]); }
    MANHWA.forEach(function (m) {
      add(m, 'cover'); add(m, 'background');
      (m.list || []).forEach(function (c) { (c.images || []).forEach(function (s, i) { add(c.images, i); }); });
    });
    return jobs.reduce(function (p, job, n) {
      return p.then(function () {
        status('جارٍ رفع الصورة ' + (n + 1) + ' / ' + jobs.length);
        var src = job[0][job[1]];
        return fetch(src).then(function (r) { return r.blob(); }).then(function (blob) {
          var form = new FormData();
          form.append('image', blob, 'page.jpg');
          return api('api/upload', 'POST', form);
        }).then(function (d) {
          // قد يتغير ترتيب الصفحات أثناء الرفع، فنبحث عن الصورة نفسها
          if (Array.isArray(job[0])) job[1] = job[0].indexOf(src);
          if (job[0][job[1]] === src) job[0][job[1]] = d.url;
        });
      });
    }, Promise.resolve()).then(function () {
      return save().then(function () { return api('api/content', 'PUT', CONTENT); });
    });
  }

  var CSS = '#mg{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#0b1220;color:#eef2ff;font:15px Tajawal,Tahoma,sans-serif;direction:rtl;text-align:right}' +
    '#mg *{box-sizing:border-box}#mg .mg-box{max-width:760px;margin:auto;padding:14px}' +
    '#mg header{display:flex;justify-content:space-between;align-items:center;margin:0}#mg h2{font-size:20px}' +
    '#mg button{font:bold 14px Tahoma;border:0;border-radius:8px;padding:9px 12px;background:#334155;color:#fff;cursor:pointer}' +
    '#mg .mg-green{background:#15803d}#mg .mg-red{background:#9f1239}#mg .mg-blue{background:#1d4ed8}#mg .mg-wide,#mg .mg-undo{width:100%;margin:8px 0}' +
    '#mg input,#mg textarea,#mg select{width:100%;font:inherit;padding:8px;border-radius:8px;border:1px solid #475569;background:#111c30;color:#fff}' +
    '#mg label{display:block;margin:8px 0}#mg details{margin:12px 0}#mg summary{cursor:pointer}' +
    '#mg .mg-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#mg .mg-row input,#mg .mg-row select{flex:1;width:auto;min-width:140px}' +
    '#mg ol{list-style:none;padding:0;margin:0}#mg li{background:#17233a;border-radius:10px;padding:8px;margin:6px 0}#mg li b{min-width:28px;text-align:center}' +
    '#mg .mg-drop{border:2px dashed #475569;border-radius:10px;padding:12px;text-align:center;margin:8px 0;flex:1}' +
    '#mg .mg-pages{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}' +
    '#mg figure{margin:0;text-align:center}#mg figure img{width:100%;height:150px;object-fit:cover;object-position:top;border-radius:8px}' +
    '#mg figure div{display:flex;justify-content:center;gap:4px}#mg .mg-cover{display:flex;gap:10px;align-items:center}#mg .mg-cover img{width:90px;border-radius:8px}' +
    '#mg footer{position:sticky;bottom:0;background:#0b1220;padding:10px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#mg footer span{flex:1;min-width:180px}';

  function close() { (dirty ? flush() : queue).then(function () { if (!dirty) location.reload(); else if (confirm('لم تُحفظ التغييرات. إغلاق على أي حال؟')) { dirty = false; location.reload(); } }); }
  window.openManager = function () {
    READY.then(function () {
      if (root) return;
      if (!isAdmin()) return window.openLogin();
      var here = new URLSearchParams(location.search).get('id');
      MANHWA.forEach(function (m, i) { if (m.id === here) mi = i; });
      document.head.append(h('style', { textContent: CSS }));
      root = h('div', { id: 'mg' });
      root.setAttribute('data-editor-ui', '');
      document.documentElement.append(root);
      draw();
    });
  };
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); window.openManager(); }
  }, true);
  window.addEventListener('beforeunload', function (e) { if (busy || dirty) { e.preventDefault(); e.returnValue = ''; } });
  // زر الإدارة يظهر للمشرف فقط (من فتح المدير أو أدخل الرمز)
  READY.then(function () {
    if (location.hash === '#admin') window.openManager();
    if (!isAdmin()) return;
    var b = h('button', { type: 'button', textContent: '⚙️ إدارة الفصول', onclick: window.openManager });
    b.setAttribute('data-editor-ui', '');
    b.style.cssText = 'position:fixed;z-index:2147482000;bottom:70px;left:12px;border:0;border-radius:20px;padding:10px 14px;background:#15803d;color:#fff;font:bold 14px Tahoma;cursor:pointer';
    document.documentElement.append(b);
  });
})();
