// صفحة المانهوا وصفحة قراءة الفصل
var LINK = window.LINK || function (id, ch) {
  return ch ? 'chapter.html?id=' + id + '&ch=' + ch : 'manhwa.html?id=' + id;
};

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch (e) { return null; }
}

function findManhwa(id) {
  return MANHWA.filter(function (m) { return m.id === id; })[0] || MANHWA[0];
}

function chapterAt(m, n) {
  return (m.list && m.list[n - 1]) || { title: '', images: (m.pages && m.pages[n]) || [] };
}

function chapterName(m, n) {
  var t = chapterAt(m, n).title;
  return 'الفصل ' + n + (t ? ': ' + t : '');
}

function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  var b = document.getElementById('toggle-theme');
  if (b) b.textContent = theme === 'dark' ? '☀️ الوضع النهاري' : '🌙 الوضع الليلي';
}

function renderManhwa(box, id) {
  var m = findManhwa(id), last = Number(store('last-' + m.id)), items = '';
  for (var n = 1; n <= m.chapters; n++) items += '<li><a href="' + LINK(m.id, n) + '">' + chapterName(m, n) + '</a></li>';
  document.title = 'مانهوا: ' + m.title.ar;
  box.innerHTML = '<div class="container"><a class="back-link" href="' + (window.HOME || 'index.html') + '">→ الرئيسية</a>' +
    '<header><button class="theme-toggle" id="toggle-theme"></button><button class="reset-storage" id="reset-storage">♻️ إعادة تعيين البيانات</button>' +
    '<h1>مانهوا: ' + m.title.ar + '</h1></header>' +
    '<div class="info-hero" style="--img:url(\'' + (m.background || m.cover ? new URL(m.background || m.cover, document.baseURI).href : '') + '\')"><section class="manhwa-info">' +
    (m.cover ? '<img class="manhwa-cover" src="' + m.cover + '" alt="غلاف المانهوا">' : '') +
    '<div class="info-text"><h2>' + m.title.ar + '</h2><p class="info-desc">' + m.text.ar + '</p>' +
    '<div class="info-tags">' + m.genre.ar.split('،').filter(Boolean).map(function (g) { return '<span>' + g.trim() + '</span>'; }).join('') + '</div>' +
    '<div class="info-actions">' + (m.chapters ? '<a class="info-btn" href="' + LINK(m.id, 1) + '">ابدأ القراءة</a>' : '') +
    '<span class="info-count">عدد الفصول: ' + m.chapters + '</span></div></div></section></div>' +
    '<section class="chapters">' + (last ? '<p><a class="download-btn" href="' + LINK(m.id, last) + '">متابعة القراءة: الفصل ' + last + '</a></p>' : '') +
    '<h2>📚 قائمة الفصول:</h2><ul id="chapter-list">' + items + '</ul></section></div>';

  applyTheme(store('theme') || 'dark');
  box.querySelector('#toggle-theme').onclick = function () {
    var next = document.body.classList.contains('dark') ? 'light' : 'dark';
    store('theme', next);
    applyTheme(next);
  };
  var reset = box.querySelector('#reset-storage'), armed = false;
  reset.onclick = function () {
    if (!armed) { armed = true; reset.textContent = 'اضغط مرة أخرى للتأكيد'; return; }
    store('last-' + m.id, null);
    store('theme', null);
    renderManhwa(box, m.id);
  };
}

function embedUrl(url) {
  var match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  return match ? 'https://drive.google.com/file/d/' + match[1] + '/preview' : url;
}

function samplePage(i) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100"><rect width="800" height="1100" fill="' + (i % 2 ? '#26233a' : '#1d2b33') +
    '"/><text x="400" y="550" fill="#fff" font-size="40" text-anchor="middle">صفحة تجريبية ' + i + '</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function renderChapter(box, id, n) {
  var m = findManhwa(id);
  n = Math.min(Math.max(Number(n) || 1, 1), m.chapters);
  var ch = chapterAt(m, n), pages = ch.images || [], body = '';
  if (pages.length || !ch.pdfUrl) {
    if (!pages.length) pages = [1, 2, 3, 4].map(samplePage);
    body = '<p>عدد صور الفصل: ' + (ch.images || []).length + '</p>' + pages.map(function (src, j) {
      return '<img src="' + src + '" alt="صفحة ' + (j + 1) + '" style="display:block!important;width:100%!important;height:auto!important;min-height:40px;visibility:visible!important;opacity:1!important">';
    }).join('');
  } else {
    body = '<iframe src="' + embedUrl(ch.pdfUrl) + '" title="الفصل"></iframe>';
  }
  var nav = '<nav class="reader-nav">' + (n > 1 ? '<a href="' + LINK(m.id, n - 1) + '">الفصل السابق</a>' : '') +
    '<a href="' + LINK(m.id) + '">قائمة الفصول</a>' + (n < m.chapters ? '<a href="' + LINK(m.id, n + 1) + '">الفصل التالي</a>' : '') + '</nav>';
  document.title = m.title.ar + ' - ' + chapterName(m, n);
  box.innerHTML = '<div class="reader-page"><h2>' + m.title.ar + '</h2><h3>' + chapterName(m, n) + '</h3>' + nav +
    (ch.downloadUrl ? '<a class="download-btn" href="' + ch.downloadUrl + '" target="_blank" rel="noopener">📥 تحميل الفصل PDF</a>' : '') +
    body + nav + '</div>';
  [].forEach.call(box.querySelectorAll('.reader-page img'), function (img) {
    img.onerror = function () {
      var note = document.createElement('p');
      note.textContent = 'تعذر تحميل ' + img.alt + ': ' + img.getAttribute('src').slice(0, 80);
      img.replaceWith(note);
    };
  });
  applyTheme(store('theme') || 'dark');
  store('last-' + m.id, n);
  window.scrollTo(0, 0);
}
