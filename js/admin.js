// حفظ الأعمال والفصول (الواجهة في manager.js)
var CONTENT = { v: 0, t: { ar: {}, en: {} }, yt: '', dc: '', m: null };

var READY = Promise.resolve().then(function () {
  if (window.SITE_CONTENT) CONTENT = window.SITE_CONTENT;
  if (CONTENT.m) Array.prototype.splice.apply(MANHWA, [0, MANHWA.length].concat(CONTENT.m));
});

function save() {
  CONTENT.v = Date.now();
  CONTENT.m = MANHWA;
  return Promise.resolve();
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

// للهاتف: اضغط 5 مرات على By: Panda
var taps = 0;
document.addEventListener('click', function (e) {
  if (e.target.closest('.site-foot') && ++taps === 5) { taps = 0; window.toggleEditor(); }
  if (e.target.closest('[contenteditable="true"]')) { e.preventDefault(); e.stopPropagation(); }
}, true);
