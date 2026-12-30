// تسجيل الدخول — الجلسة تبقى ما دام التبويب مفتوحًا
(function () {
  'use strict';
  var KEY = 'mt-session', me = null;
  try { me = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  window.isAdmin = function () { return !!(me && me.user.admin); };
  function set(value) {
    me = value;
    value ? sessionStorage.setItem(KEY, JSON.stringify(value)) : sessionStorage.removeItem(KEY);
    location.reload();
  }
  window.api = function (url, method, body) {
    var form = body instanceof FormData, headers = {};
    if (me) headers.Authorization = 'Bearer ' + me.token;
    if (body && !form) headers['Content-Type'] = 'application/json';
    return fetch(url, { method: method || 'GET', headers: headers, body: form ? body : body && JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || 'خطأ ' + r.status);
        return d;
      }); });
  };

  function el(tag, props) { return Object.assign(document.createElement(tag), props || {}); }
  function dialog() {
    var register = false;
    var d = el('dialog');
    d.setAttribute('data-editor-ui', '');
    d.dir = 'rtl';
    d.style.cssText = 'width:min(340px,92vw);border:1px solid #334155;border-radius:16px;padding:20px;background:#0f172a;color:#fff;font:15px Tajawal,Tahoma';
    var css = 'display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #475569;background:#111c30;color:#fff;font:inherit;cursor:';
    var title = el('h2'), form = el('form'), error = el('p');
    var user = el('input', { placeholder: 'اسم الحساب', autocomplete: 'username', required: true });
    var name = el('input', { placeholder: 'الاسم المعروض' });
    var pass = el('input', { placeholder: 'كلمة المرور', type: 'password', required: true, minLength: 6 });
    var submit = el('button'), swap = el('button', { type: 'button' }), close = el('button', { type: 'button', textContent: 'إغلاق' });
    [user, name, pass, submit, swap, close].forEach(function (x) { x.style.cssText = css + (x.tagName === 'BUTTON' ? 'pointer' : 'text'); });
    submit.style.background = '#15803d';
    function mode() {
      title.textContent = submit.textContent = register ? 'إنشاء حساب' : 'تسجيل الدخول';
      swap.textContent = register ? 'لدي حساب' : 'حساب جديد';
      name.style.display = register ? 'block' : 'none';
      error.textContent = '';
    }
    swap.onclick = function () { register = !register; mode(); };
    close.onclick = function () { d.remove(); };
    form.onsubmit = function (e) {
      e.preventDefault();
      api(register ? 'api/register' : 'api/login', 'POST', { username: user.value, displayName: name.value, password: pass.value })
        .then(set, function (err) { error.textContent = err.message; });
    };
    form.append(user, name, pass, submit);
    d.append(title, form, error, swap, close);
    d.addEventListener('close', function () { d.remove(); });
    document.documentElement.append(d);
    mode();
    d.showModal();
  }

  var b = el('button', { type: 'button', textContent: me ? '👤 ' + me.user.name + ' · خروج' : '👤 تسجيل الدخول' });
  b.setAttribute('data-editor-ui', '');
  b.style.cssText = 'position:fixed;z-index:2147482000;bottom:20px;left:12px;border:0;border-radius:20px;padding:10px 14px;background:#1d4ed8;color:#fff;font:bold 14px Tahoma;cursor:pointer';
  b.onclick = function () { me ? set(null) : dialog(); };
  document.documentElement.append(b);
  window.openLogin = dialog;
  if (me) api('api/me').catch(function () { set(null); });
})();
