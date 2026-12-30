// المالك والمشرفون: Ctrl + .
(function () {
  'use strict';
  var V = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  var A = window.Admin = { role: null, db: null };
  var auth, box, note = '';

  function load(name) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = V + name + '-compat.js'; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function email() { return auth && auth.currentUser ? auth.currentUser.email.toLowerCase() : ''; }

  function findRole() {
    if (!email()) return Promise.resolve(null);
    var owner = A.db.doc('config/owner');
    return owner.get().then(function (d) {
      // أول من يسجل الدخول يصبح المالك (قواعد Firestore تمنع تغييره بعدها)
      if (!d.exists) return owner.set({ email: email() }).then(function () { return 'owner'; });
      if (d.data().email === email()) return 'owner';
      return A.db.doc('admins/' + email()).get().then(function (a) { return a.exists ? 'admin' : null; });
    });
  }

  A.ready = !window.FIREBASE_CONFIG ? Promise.resolve(false) :
    (window.firebase ? Promise.resolve() : load('app').then(function () { return Promise.all([load('auth'), load('firestore')]); }))
      .then(function () {
        firebase.initializeApp(window.FIREBASE_CONFIG);
        auth = firebase.auth(); A.db = firebase.firestore();
        return new Promise(function (ok) {
          auth.onAuthStateChanged(function () {
            findRole().catch(function () { return null; }).then(function (r) {
              A.role = r; ok(true);
              if (box) draw();
            });
          });
        });
      }).catch(function () { return false; });

  function el(tag, text, run) {
    var e = document.createElement(tag);
    e.textContent = text || '';
    e.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:8px;border-radius:8px;border:0;font:14px Tahoma,sans-serif;' +
      (tag === 'button' ? 'background:#0369a1;color:#fff;cursor:pointer;font-weight:bold' : tag === 'input' ? 'background:#fff;color:#000' : 'color:#fff');
    if (tag === 'button') e.type = 'button';
    if (run) e.onclick = run;
    box.appendChild(e);
    return e;
  }
  function fail() { note = 'تعذرت العملية. تأكد من قواعد Firestore والنطاقات المسموحة.'; draw(); }

  function draw() {
    box.textContent = '';
    el('p', 'المشرفون');
    if (!A.db) el('p', 'لم يتم إعداد Firebase بعد (js/firebase-config.js)');
    else if (!email()) el('button', 'تسجيل الدخول بـ Google', function () {
      auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(fail);
    });
    else {
      el('p', email() + ' — ' + (A.role === 'owner' ? 'المالك' : A.role === 'admin' ? 'مشرف' : 'ليست لديك صلاحية'));
      if (A.role === 'owner') {
        var input = el('input'); input.type = 'email'; input.placeholder = 'بريد المشرف (Gmail)'; input.dir = 'ltr';
        el('button', 'إضافة مشرف', function () {
          var v = input.value.trim().toLowerCase();
          if (!/^[^@\s\/]+@[^@\s\/]+\.[^@\s\/]+$/.test(v)) { note = 'البريد غير صحيح'; return draw(); }
          A.db.doc('admins/' + v).set({ added: Date.now() }).then(function () { note = 'تمت الإضافة'; draw(); }, fail);
        });
        var list = el('div');
        A.db.collection('admins').get().then(function (snap) {
          snap.forEach(function (d) {
            var b = el('button', 'حذف ' + d.id, function () { d.ref.delete().then(draw, fail); });
            b.style.background = '#be123c';
            list.appendChild(b);
          });
        }, fail);
      }
      el('button', 'تسجيل الخروج', function () { auth.signOut().then(function () { location.reload(); }); });
    }
    if (note) el('p', note);
    el('button', 'إغلاق', A.toggle);
  }

  A.toggle = function () {
    if (box) { box.remove(); box = null; note = ''; return; }
    box = document.createElement('div');
    box.setAttribute('data-editor-ui', '');
    box.dir = 'rtl';
    box.style.cssText = 'position:fixed;z-index:2147483647;top:50%;left:50%;transform:translate(-50%,-50%);width:min(340px,92%);max-height:85vh;overflow:auto;background:#0f172a;border-radius:14px;padding:14px;box-shadow:0 10px 40px #000c';
    document.documentElement.appendChild(box);
    A.ready.then(function () { if (box) draw(); });
    draw();
  };

  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.code === 'Period') { e.preventDefault(); A.toggle(); }
  });
})();
