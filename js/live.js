// تحديث تلقائي عند الزوار: نسأل الخادم كل 15 ثانية إن تغيّر شيء
(function () {
  var page = location.pathname.split('/').pop().replace('.html', '') || 'index';
  var q = new URLSearchParams(location.search);
  var key = [page, q.get('id') || '', q.get('ch') || ''].join('|');
  var seen = null;
  function current(list) { return JSON.stringify(page === 'index' ? list : list.filter(function (m) { return m.id === q.get('id'); })); }
  function script(name) {
    return fetch('/js/' + name + '.js', { cache: 'no-store' }).then(function (r) { return r.text(); })
      .then(function (t) { return JSON.parse(t.slice(t.indexOf('=') + 1, -1)); });
  }
  function apply(content) {
    if (!content || !content.m || content.v <= CONTENT.v) return;
    var before = current(MANHWA), links = CONTENT.yt + CONTENT.dc;
    CONTENT = content;
    MANHWA.splice.apply(MANHWA, [0, MANHWA.length].concat(content.m));
    if (current(MANHWA) === before && !(page === 'index' && CONTENT.yt + CONTENT.dc !== links)) return;
    if (page === 'index') return location.reload();
    var y = scrollY;
    if (page === 'manhwa') renderManhwa(document.body, q.get('id'));
    else renderChapter(document.body, q.get('id'), q.get('ch'));
    scrollTo(0, y);
  }
  function check() {
    if (document.hidden || document.getElementById('mg')) return;
    fetch('/api/version', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
      var old = seen || { c: CONTENT.v ? v.c : 0, e: v.e };
      seen = v;
      if (v.c !== old.c) script('content').then(apply);
      if (v.e !== old.e && !isAdmin()) script('edits').then(function (d) {
        var now = d && d.pages[key], before = window.SITE_EDITS && window.SITE_EDITS.pages[key];
        if (JSON.stringify(now) !== JSON.stringify(before)) location.reload();
      });
    }).catch(function () {});
  }
  READY.then(check);
  setInterval(check, 15000);
  document.addEventListener('visibilitychange', check);
})();
