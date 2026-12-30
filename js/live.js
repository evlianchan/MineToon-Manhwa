// تحديث فوري عند كل الزوار، مثل رفع الإطارات والإيموجي في Dismod
(function () {
  if (!window.io) return;
  var socket = io(), page = location.pathname.split('/').pop().replace('.html', '') || 'index';
  var q = new URLSearchParams(location.search);
  function current(list) { return JSON.stringify(page === 'index' ? list : list.filter(function (m) { return m.id === q.get('id'); })); }
  function redraw() {
    if (page === 'index') return location.reload();
    var y = scrollY;
    if (page === 'manhwa') renderManhwa(document.body, q.get('id'));
    else renderChapter(document.body, q.get('id'), q.get('ch'));
    scrollTo(0, y);
  }
  function apply(content) {
    if (document.getElementById('mg') || !content || !content.m || content.v <= CONTENT.v) return;
    var before = current(MANHWA), links = CONTENT.yt + CONTENT.dc;
    CONTENT = content;
    MANHWA.splice.apply(MANHWA, [0, MANHWA.length].concat(content.m));
    if (current(MANHWA) !== before || (page === 'index' && CONTENT.yt + CONTENT.dc !== links)) redraw();
  }
  socket.on('content-updated', apply);
  socket.on('edits-updated', function (d) {
    if (!isAdmin() && d.key === [page, q.get('id') || '', q.get('ch') || ''].join('|')) location.reload();
  });
  // بعد انقطاع الاتصال نجلب ما فاتنا
  socket.io.on('reconnect', function () {
    fetch('js/content.js', { cache: 'no-store' }).then(function (r) { return r.text(); })
      .then(function (t) { apply(JSON.parse(t.slice(t.indexOf('=') + 1, -1))); });
  });
})();
