const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { listDriveImages, streamDriveImage } = require('./drive');
const { Readable } = require('node:stream');
const configFile = path.join(__dirname, 'config.local.json');
const localConfig = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8')) : {};
let driveKey = process.env.MPX_DRIVE_API_KEY || localConfig.driveApiKey || '';

const publicDir = path.join(__dirname, 'public');
const dataDir = process.env.MPX_DATA_DIR ? path.resolve(process.env.MPX_DATA_DIR) : path.join(__dirname, 'data');
const photoDir = path.join(dataDir, 'photos');
fs.mkdirSync(photoDir, { recursive: true });
const dbFile = path.join(dataDir, 'db.json');
let db = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile, 'utf8')) : { users: [], albums: [] };
if (!db.demo) {
  db.demo = {
    title: 'Khoảnh khắc của chúng ta',
    photos: []
  };
}
if (!db.demo.submissions) db.demo.submissions = [];
function save() {
  const tmp = dbFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, dbFile);
}
const id = () => crypto.randomBytes(18).toString('hex');
const sessions = new Map();
const publicUser = u => u ? { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status } : null;
function passwordHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function verify(password, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(passwordHash(password, salt).split(':')[1], 'hex'), Buffer.from(hash, 'hex'));
}
function session(req) {
  const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('mpx_session='))?.slice(12);
  const s = sessions.get(token);
  if (!s || s.expires < Date.now()) { if (token) sessions.delete(token); return null; }
  return db.users.find(u => u.id === s.userId) || null;
}
function signIn(res, u) {
  const token = id();
  sessions.set(token, { userId: u.id, expires: Date.now() + 86400000 });
  res.setHeader('Set-Cookie', 'mpx_session=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400' + (process.env.HTTPS === '1' ? '; Secure' : ''));
}
function reply(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function fail(message, status = 400) { const e = new Error(message); e.status = status; throw e; }
async function body(req, limit = 65536) {
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail('Dữ liệu quá lớn.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { fail('Dữ liệu không hợp lệ.'); }
}
function clean(s, max) { return String(s || '').trim().slice(0, max); }
function requireUser(u) { if (!u) fail('Vui lòng đăng nhập.', 401); }
function approved(u) { requireUser(u); if (u.status !== 'approved') fail('Tài khoản chưa được duyệt đăng ảnh.', 403); }
function admin(u) { requireUser(u); if (u.role !== 'admin') fail('Chỉ quản trị viên được thực hiện.', 403); }
function owned(u, albumId) {
  approved(u);
  const a = db.albums.find(a => a.id === albumId && a.ownerId === u.id);
  if (!a) fail('Không tìm thấy album.', 404);
  return a;
}
function albumView(a, includeSubmissions = false) {
  return { id: a.id, title: a.title, created: a.created, photos: a.photos.map(p => ({
    id: p.id, name: p.name, url: p.driveId ? '/drive-media/' + a.id + '/' + p.id : '/media/' + a.id + '/' + p.id
  })), ...(includeSubmissions ? { submissions: a.submissions } : {}) };
}
function imageType(buf) {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (buf.length > 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) return 'jpg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
function demoView() {
  return { id: 'demo', title: db.demo.title, photos: db.demo.photos.map(p => ({ id: p.id, name: p.name, url: p.url })) };
}
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const p = url.pathname;
    if (p.startsWith('/api/')) {
      if (req.method !== 'GET') {
        const origin = req.headers.origin;
        if ((origin && new URL(origin).host !== req.headers.host) || req.headers['sec-fetch-site'] === 'cross-site') fail('Yêu cầu không hợp lệ.', 403);
        if (!String(req.headers['content-type'] || '').startsWith('application/json')) fail('Cần dữ liệu JSON.', 415);
      }
      const u = session(req);
      if (p === '/api/me' && req.method === 'GET') return reply(res, 200, { user: publicUser(u), needsSetup: !db.users.some(x => x.role === 'admin') });
      if (p === '/api/drive/config' && req.method === 'GET') {
        admin(u); return reply(res, 200, { configured: !!driveKey, managedByEnv: !!process.env.MPX_DRIVE_API_KEY });
      }
      if (p === '/api/drive/config' && req.method === 'POST') {
        admin(u);
        if (process.env.MPX_DRIVE_API_KEY) fail('Drive đang được cấu hình bằng biến môi trường.');
        const b = await body(req); const key = clean(b.key, 200);
        if (!/^[A-Za-z0-9_-]{20,200}$/.test(key)) fail('API key không hợp lệ.');
        localConfig.driveApiKey = key;
        fs.writeFileSync(configFile, JSON.stringify(localConfig, null, 2));
        driveKey = key;
        return reply(res, 200, { configured: true });
      }
      if (p === '/api/drive/import' && req.method === 'POST') {
        const b = await body(req);
        const target = b.target === 'demo' ? (admin(u), db.demo) : owned(u, clean(b.target, 80));
        let listing;
        try { listing = await listDriveImages(b.link, driveKey); }
        catch (e) { fail(e.message); }
        let imported = 0, skipped = 0;
        const errors = [];
        for (const file of listing.files) {
          if (target.photos.some(p => p.driveId === file.id)) { skipped++; continue; }
          if (target.photos.length >= 500) { skipped++; continue; }
          try {
            if (!['image/jpeg','image/png','image/webp'].includes(file.mimeType) || file.capabilities?.canDownload === false) {
              throw new Error('Ảnh không được phép tải hoặc định dạng không hỗ trợ.');
            }
            const photo = { id: id(), name: clean(file.name, 180) || 'anh', driveId: file.id,
              resourceKey: file.resourceKey || '', mimeType: file.mimeType };
            if (b.target === 'demo') photo.url = '/drive-media/demo/' + photo.id;
            target.photos.push(photo); save(); imported++;
          } catch (e) {
            skipped++;
            if (errors.length < 5) errors.push(clean(file.name, 100) + ' · ' + e.message);
          }
        }
        return reply(res, 200, {
          imported, skipped, errors, truncated: listing.truncated,
          album: b.target === 'demo' ? demoView() : albumView(target, true)
        });
      }
      if (p === '/api/demo' && req.method === 'GET') return reply(res, 200, { album: demoView() });
      if (p === '/api/demo' && req.method === 'POST') {
        admin(u); const b = await body(req); const title = clean(b.title, 120);
        if (!title) fail('Nhập tên album mẫu.');
        db.demo.title = title; save(); return reply(res, 200, { album: demoView() });
      }
      if (p === '/api/demo/submissions' && req.method === 'GET') {
        admin(u); return reply(res, 200, { submissions: db.demo.submissions });
      }
      if (p === '/api/demo/selections' && req.method === 'POST') {
        const b = await body(req); const name = clean(b.name, 80);
        if (!name || !Array.isArray(b.items)) fail('Nhập tên và chọn ít nhất một ảnh.');
        const items = b.items.filter(x => db.demo.photos.some(p => p.id === x.id)).slice(0, 500).map(x => ({ id: x.id, note: clean(x.note, 500) }));
        if (!items.length) fail('Chọn ít nhất một ảnh.');
        db.demo.submissions.unshift({ id: id(), name, items, created: new Date().toISOString() });
        save(); return reply(res, 201, { ok: true });
      }
      if (p === '/api/demo/photos' && req.method === 'POST') {
        admin(u); fail('Vui lòng nhập liên kết Google Drive.');
      }
      const demoAction = p.match(/^\/api\/demo\/photos\/([a-z0-9]+)\/(delete|cover)$/);
      if (demoAction && req.method === 'POST') {
        admin(u); await body(req);
        const index = db.demo.photos.findIndex(x => x.id === demoAction[1]);
        if (index < 0) fail('Không tìm thấy ảnh.', 404);
        const photo = db.demo.photos[index];
        db.demo.photos.splice(index, 1);
        if (demoAction[2] === 'cover') db.demo.photos.unshift(photo);
        save();
        if (demoAction[2] === 'delete' && photo.ext) {
          const file = path.join(photoDir, photo.id + '.' + photo.ext);
          if (fs.existsSync(file)) fs.unlinkSync(file);
        }
        return reply(res, 200, { album: demoView() });
      }
      if ((p === '/api/register' || p === '/api/setup') && req.method === 'POST') {
        const b = await body(req);
        const name = clean(b.name, 80), email = clean(b.email, 254).toLowerCase(), password = String(b.password || '');
        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) fail('Nhập tên, email hợp lệ và mật khẩu từ 8 đến 128 ký tự.');
        if (db.users.some(x => x.email === email)) fail('Email đã được sử dụng.');
        const isSetup = p === '/api/setup';
        if (isSetup) {
          const addr = req.socket.remoteAddress;
          if (db.users.some(x => x.role === 'admin') || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(addr)) fail('Không thể thiết lập quản trị tại đây.', 403);
        }
        const user = { id: id(), name, email, hash: passwordHash(password), role: isSetup ? 'admin' : 'member', status: isSetup ? 'approved' : 'pending', created: new Date().toISOString() };
        db.users.push(user); save(); signIn(res, user);
        return reply(res, 201, { user: publicUser(user) });
      }
      if (p === '/api/login' && req.method === 'POST') {
        const b = await body(req);
        const user = db.users.find(x => x.email === clean(b.email, 254).toLowerCase());
        const password = String(b.password || '');
        if (!user || password.length > 128 || !verify(password, user.hash)) fail('Email hoặc mật khẩu không đúng.', 401);
        signIn(res, user); return reply(res, 200, { user: publicUser(user) });
      }
      if (p === '/api/logout' && req.method === 'POST') {
        const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('mpx_session='))?.slice(12);
        sessions.delete(token); res.setHeader('Set-Cookie', 'mpx_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        return reply(res, 200, { ok: true });
      }
      if (p === '/api/users' && req.method === 'GET') { admin(u); return reply(res, 200, { users: db.users.map(publicUser) }); }
      const approval = p.match(/^\/api\/users\/([a-f0-9]+)\/status$/);
      if (approval && req.method === 'POST') {
        admin(u); const b = await body(req); const target = db.users.find(x => x.id === approval[1] && x.role === 'member');
        if (!target || !['approved', 'pending', 'rejected'].includes(b.status)) fail('Không thể cập nhật tài khoản.');
        target.status = b.status; save(); return reply(res, 200, { ok: true });
      }
      if (p === '/api/albums' && req.method === 'GET') {
        requireUser(u); return reply(res, 200, { albums: db.albums.filter(a => a.ownerId === u.id).map(a => albumView(a, true)) });
      }
      if (p === '/api/albums' && req.method === 'POST') {
        approved(u); const b = await body(req); const title = clean(b.title, 120);
        if (!title) fail('Nhập tên album.');
        const a = { id: id(), ownerId: u.id, title, created: new Date().toISOString(), photos: [], submissions: [] };
        db.albums.unshift(a); save(); return reply(res, 201, { album: albumView(a, true) });
      }
      const upload = p.match(/^\/api\/albums\/([a-f0-9]+)\/photos$/);
      if (upload && req.method === 'POST') {
        owned(u, upload[1]); fail('Vui lòng nhập liên kết Google Drive.');
      }
      const album = p.match(/^\/api\/albums\/([a-f0-9]+)$/);
      if (album && req.method === 'GET') {
        const a = db.albums.find(x => x.id === album[1]); if (!a) fail('Không tìm thấy album.', 404);
        return reply(res, 200, { album: albumView(a, !!u && a.ownerId === u.id) });
      }
      const submit = p.match(/^\/api\/albums\/([a-f0-9]+)\/selections$/);
      if (submit && req.method === 'POST') {
        const a = db.albums.find(x => x.id === submit[1]); if (!a) fail('Không tìm thấy album.', 404);
        const b = await body(req); const name = clean(b.name, 80);
        if (!name || !Array.isArray(b.items)) fail('Nhập tên và chọn ít nhất một ảnh.');
        const items = b.items.filter(x => a.photos.some(p => p.id === x.id)).slice(0, 500).map(x => ({ id: x.id, note: clean(x.note, 500) }));
        if (!items.length) fail('Chọn ít nhất một ảnh.');
        a.submissions.unshift({ id: id(), name, items, created: new Date().toISOString() });
        save(); return reply(res, 201, { ok: true });
      }
      return reply(res, 404, { error: 'Không tìm thấy chức năng.' });
    }
    const driveMedia = p.match(/^\/drive-media\/([a-f0-9]+|demo)\/([a-f0-9]+)$/);
    if (driveMedia && req.method === 'GET') {
      const album = driveMedia[1] === 'demo' ? db.demo : db.albums.find(a => a.id === driveMedia[1]);
      const photo = album?.photos.find(x => x.id === driveMedia[2] && x.driveId);
      if (!photo) { res.writeHead(404); return res.end('Không tìm thấy ảnh.'); }
      let response;
      try {
        response = await streamDriveImage({id:photo.driveId,resourceKey:photo.resourceKey,mimeType:photo.mimeType}, driveKey);
      } catch { res.writeHead(502); return res.end('Không tải được ảnh từ Drive.'); }
      res.writeHead(200, { 'Content-Type': photo.mimeType, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
      const stream = Readable.fromWeb(response.body);
      stream.on('error', () => res.destroy());
      res.on('close', () => stream.destroy());
      return stream.pipe(res);
    }
    const demoMedia = p.match(/^\/demo-media\/([a-f0-9]+)$/);
    if (demoMedia) {
      const photo = db.demo.photos.find(x => x.id === demoMedia[1] && x.ext);
      if (!photo) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': types['.' + photo.ext], 'X-Content-Type-Options': 'nosniff' });
      return fs.createReadStream(path.join(photoDir, photo.id + '.' + photo.ext)).pipe(res);
    }
    const media = p.match(/^\/media\/([a-f0-9]+)\/([a-f0-9]+)$/);
    if (media) {
      const a = db.albums.find(x => x.id === media[1]); const photo = a?.photos.find(x => x.id === media[2]);
      if (!photo) { res.writeHead(404); return res.end(); }
      const file = path.join(photoDir, photo.id + '.' + photo.ext);
      res.writeHead(200, { 'Content-Type': types['.' + photo.ext], 'X-Content-Type-Options': 'nosniff' });
      return fs.createReadStream(file).pipe(res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    const relative = p === '/' ? 'index.html' : decodeURIComponent(p).replace(/^\/+/, '');
    const file = path.resolve(publicDir, relative);
    if (!file.startsWith(publicDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    if (!res.headersSent) reply(res, e.status || 500, { error: e.status ? e.message : 'Có lỗi xảy ra. Vui lòng thử lại.' });
    else res.end();
  }
});
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log('MPX đang chạy tại http://' + host + ':' + port));
