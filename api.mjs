// خادم الموقع على Netlify: الحسابات والفصول والصور
import { getStore } from '@netlify/blobs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error, status) => json({ error }, status);
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

export default async (req) => {
  const store = getStore({ name: 'minetoon', consistency: 'strong' });
  const path = new URL(req.url).pathname;
  const route = req.method + ' ' + path;
  const SECRET = process.env.JWT_SECRET;
  const ADMIN = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const get = key => store.get(key, { type: 'json' });

  const script = path.match(/^\/js\/(content|edits)\.js$/);
  if (script) {
    const name = script[1] === 'content' ? 'SITE_CONTENT' : 'SITE_EDITS';
    return new Response('window.' + name + ' = ' + JSON.stringify(await get(script[1])) + ';', {
      headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
  if (path.startsWith('/uploads/')) {
    const data = await store.get(path.slice(1), { type: 'arrayBuffer' });
    if (!data) return new Response('غير موجود', { status: 404 });
    const ext = path.split('.').pop();
    return new Response(data, { headers: {
      'Content-Type': Object.keys(EXT).find(t => EXT[t] === ext),
      'Cache-Control': 'public, max-age=31536000, immutable'
    } });
  }
  if (route === 'GET /api/version') return json((await get('version')) || { c: 0, e: 0 });

  if (!SECRET) return fail('أضف المتغير JWT_SECRET في إعدادات Netlify ثم أعد النشر', 500);
  const session = (u, name) => {
    const user = { username: u, name, admin: u === ADMIN };
    return json({ token: jwt.sign(user, SECRET, { expiresIn: '12h' }), user });
  };

  if (route === 'POST /api/register' || route === 'POST /api/login') {
    const body = await req.json().catch(() => ({}));
    const u = String(body.username || '').trim().toLowerCase();
    const pass = String(body.password || '');
    if (!/^[a-z0-9_]{3,20}$/.test(u)) return fail('اسم الحساب: من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا أو _', 400);
    if (pass.length < 6 || pass.length > 72) return fail('كلمة المرور من 6 إلى 72 حرفًا', 400);
    if (path === '/api/register') {
      if (u === ADMIN) return fail('اسم الحساب مستعمل', 409);
      const name = String(body.displayName || '').trim().slice(0, 30) || u;
      const saved = await store.setJSON('users/' + u, { name, hash: await bcrypt.hash(pass, 10) }, { onlyIfNew: true });
      return saved.modified ? session(u, name) : fail('اسم الحساب مستعمل', 409);
    }
    // حساب المشرف من متغيرات البيئة فقط
    if (u === ADMIN) {
      if (pass === process.env.ADMIN_PASSWORD) return session(u, u);
    } else {
      const user = await get('users/' + u);
      if (user && await bcrypt.compare(pass, user.hash)) return session(u, user.name);
    }
    return fail('اسم الحساب أو كلمة المرور غير صحيحة', 401);
  }

  let user;
  try { user = jwt.verify((req.headers.get('authorization') || '').slice(7), SECRET); }
  catch { return fail('سجّل الدخول من جديد', 401); }
  if (route === 'GET /api/me') return json({ user });
  if (user.username !== ADMIN) return fail('التعديل للمشرف فقط', 403);

  const bump = async key => {
    const v = (await get('version')) || { c: 0, e: 0 };
    v[key] = Date.now();
    await store.setJSON('version', v);
  };
  if (route === 'POST /api/upload') {
    const file = (await req.formData()).get('image');
    if (!file || !EXT[file.type]) return fail('ملف غير مدعوم', 400);
    if (file.size > 4 * 1024 * 1024) return fail('الصورة أكبر من 4MB، قسّمها إلى أجزاء', 413);
    const url = 'uploads/' + randomUUID() + '.' + EXT[file.type];
    await store.set(url, await file.arrayBuffer());
    return json({ url });
  }
  if (route === 'PUT /api/content') {
    const content = await req.json();
    if (!Array.isArray(content.m) || !content.m.length) return fail('بيانات ناقصة', 400);
    await store.setJSON('content', content);
    await bump('c');
    return json({ ok: true });
  }
  if (route === 'PUT /api/edits') {
    const { key, edits } = await req.json();
    if (typeof key !== 'string' || !edits || typeof edits !== 'object') return fail('بيانات ناقصة', 400);
    const all = (await get('edits')) || { v: 0, pages: {} };
    all.pages = { ...all.pages, [key]: edits };
    all.v = Date.now();
    await store.setJSON('edits', all);
    await bump('e');
    return json({ ok: true });
  }
  return fail('غير موجود', 404);
};

export const config = { path: ['/api/*', '/js/content.js', '/js/edits.js', '/uploads/*'] };
