const fs = require('fs'), path = require('path'), crypto = require('crypto'), http = require('http');
const express = require('express'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), multer = require('multer');
const { Server } = require('socket.io');

const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOADS = path.join(DATA, 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });
const file = n => path.join(DATA, n);
const read = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return d; throw e; } };
const write = (n, v) => { fs.writeFileSync(file(n + '.tmp'), JSON.stringify(v)); fs.renameSync(file(n + '.tmp'), file(n)); };
if (!fs.existsSync(file('.secret'))) fs.writeFileSync(file('.secret'), crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
const SECRET = process.env.JWT_SECRET || fs.readFileSync(file('.secret'), 'utf8');
const users = read('users.json', {});

// حساب المشرف من متغيرات البيئة فقط، فلا يستطيع زائر أن يأخذه
const ADMIN = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
if (ADMIN && process.env.ADMIN_PASSWORD) {
  users[ADMIN] = { name: (users[ADMIN] || {}).name || ADMIN, hash: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12) };
  write('users.json', users);
} else console.warn('اضبط ADMIN_USERNAME و ADMIN_PASSWORD حتى تستطيع التعديل');

const app = express(), server = http.createServer(app), io = new Server(server);
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

const profile = u => ({ username: u, name: users[u].name, admin: u === ADMIN });
const session = u => ({ token: jwt.sign({ u }, SECRET, { expiresIn: '12h' }), user: profile(u) });
const tries = new Map();
setInterval(() => tries.clear(), 10 * 60000).unref();
const limit = (req, res, next) => {
  const n = (tries.get(req.ip) || 0) + 1;
  tries.set(req.ip, n);
  n > 30 ? res.status(429).json({ error: 'محاولات كثيرة، انتظر قليلًا' }) : next();
};
const auth = (req, res, next) => {
  try {
    const { u } = jwt.verify((req.headers.authorization || '').slice(7), SECRET);
    if (!Object.hasOwn(users, u)) throw 0;
    req.user = profile(u);
    next();
  } catch (e) { res.status(401).json({ error: 'سجّل الدخول من جديد' }); }
};
const admin = [auth, (req, res, next) => req.user.admin ? next() : res.status(403).json({ error: 'التعديل للمشرف فقط' })];

app.post('/api/register', limit, async (req, res) => {
  const u = String(req.body.username || '').trim().toLowerCase();
  const name = String(req.body.displayName || '').trim().slice(0, 30) || u;
  const pass = String(req.body.password || '');
  if (!/^[a-z0-9_]{3,20}$/.test(u)) return res.status(400).json({ error: 'اسم الحساب: من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا أو _' });
  if (pass.length < 6 || pass.length > 72) return res.status(400).json({ error: 'كلمة المرور من 6 إلى 72 حرفًا' });
  if (u === ADMIN || Object.hasOwn(users, u)) return res.status(409).json({ error: 'اسم الحساب مستعمل' });
  const hash = await bcrypt.hash(pass, 12);
  if (Object.hasOwn(users, u)) return res.status(409).json({ error: 'اسم الحساب مستعمل' });
  users[u] = { name, hash };
  write('users.json', users);
  res.json(session(u));
});
app.post('/api/login', limit, async (req, res) => {
  const u = String(req.body.username || '').trim().toLowerCase();
  const ok = Object.hasOwn(users, u) && await bcrypt.compare(String(req.body.password || ''), users[u].hash);
  ok ? res.json(session(u)) : res.status(401).json({ error: 'اسم الحساب أو كلمة المرور غير صحيحة' });
});
app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({ destination: UPLOADS, filename: (req, f, cb) => cb(null, crypto.randomUUID() + EXT[f.mimetype]) }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, Object.hasOwn(EXT, f.mimetype))
});
app.post('/api/upload', admin, upload.single('image'), (req, res) =>
  req.file ? res.json({ url: 'uploads/' + req.file.filename }) : res.status(400).json({ error: 'ملف غير مدعوم' }));

app.put('/api/content', admin, (req, res) => {
  if (!Array.isArray(req.body.m) || !req.body.m.length) return res.status(400).json({ error: 'بيانات ناقصة' });
  write('content.json', req.body);
  io.emit('content-updated', req.body);
  res.json({ ok: true });
});
app.put('/api/edits', admin, (req, res) => {
  const { key, edits } = req.body;
  if (typeof key !== 'string' || !edits || typeof edits !== 'object') return res.status(400).json({ error: 'بيانات ناقصة' });
  const all = read('edits.json', readOld('edits.js') || { v: 0, pages: {} });
  all.pages = Object.assign({}, all.pages, { [key]: edits });
  all.v = Date.now();
  write('edits.json', all);
  io.emit('edits-updated', { key, edits, v: all.v });
  res.json({ ok: true });
});

// البيانات القديمة في المستودع تبقى حتى أول حفظ
function readOld(name) {
  const m = fs.readFileSync(path.join(__dirname, 'js', name), 'utf8').match(/=\s*(\{[\s\S]*\})\s*;/);
  return m ? JSON.parse(m[1]) : null;
}
for (const [name, key] of [['content', 'SITE_CONTENT'], ['edits', 'SITE_EDITS']]) {
  app.get('/js/' + name + '.js', (req, res) => res.set('Cache-Control', 'no-store').type('js')
    .send('window.' + key + ' = ' + JSON.stringify(read(name + '.json', readOld(name + '.js'))) + ';'));
}
for (const dir of ['css', 'js', 'images']) app.use('/' + dir, express.static(path.join(__dirname, dir)));
app.use('/uploads', express.static(UPLOADS, { maxAge: '30d' }));
for (const page of ['index', 'manhwa', 'chapter'])
  app.get(page === 'index' ? ['/', '/index.html'] : '/' + page + '.html', (req, res) => res.sendFile(path.join(__dirname, page + '.html')));

server.listen(process.env.PORT || 3000, () => console.log('MineToon يعمل على المنفذ ' + (process.env.PORT || 3000)));
