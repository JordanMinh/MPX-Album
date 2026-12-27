// MPX: máy chủ album riêng (Google Apps Script)
const FOLDER = 'MPX-albums-data';

// Chạy 1 lần để tạo key. Xem key trong Nhật ký thực thi.
function taoKey() {
  const props = PropertiesService.getScriptProperties();
  const key = Utilities.getUuid().replace(/-/g, '');
  const keys = (props.getProperty('UPLOAD_KEYS') || '').split(',').filter(String);
  props.setProperty('UPLOAD_KEYS', keys.concat(key).join(','));
  dataFolder_();
  Logger.log('Key mới: ' + key);
}

function doGet(e) {
  return run_(() => {
    const file = find_(e.parameter.id);
    return { album: JSON.parse(file.getBlob().getDataAsString()) };
  });
}

function doPost(e) {
  return run_(() => {
    const b = JSON.parse(e.postData.contents);
    const keys = (PropertiesService.getScriptProperties().getProperty('UPLOAD_KEYS') || '').split(',').filter(String);
    if (keys.indexOf(String(b.key || '')) < 0) throw new Error('Key không đúng.');
    if (b.action === 'delete') { find_(b.id).setTrashed(true); return { ok: true }; }
    const title = String(b.title || '').trim().slice(0, 120);
    if (!title) throw new Error('Nhập tên album.');
    const photos = collect_(String(b.links || '').slice(0, 100000));
    if (!photos.length) throw new Error('Không tìm thấy ảnh nào trong liên kết.');
    const id = Utilities.getUuid().replace(/-/g, '');
    dataFolder_().createFile(id + '.json', JSON.stringify({ title: title, photos: photos }), 'application/json');
    return { id: id };
  });
}

function run_(fn) {
  let out;
  try { out = fn(); } catch (err) { out = { error: err.message }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function dataFolder_() {
  const it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}

function find_(id) {
  if (!/^[a-f0-9]{32}$/.test(String(id))) throw new Error('Liên kết album không hợp lệ.');
  const it = dataFolder_().getFilesByName(id + '.json');
  while (it.hasNext()) {
    const f = it.next();
    if (!f.isTrashed()) return f;
  }
  throw new Error('Album không tồn tại hoặc đã bị xóa.');
}

// Mỗi dòng: link ảnh, "tên | link ảnh", hoặc link thư mục Drive
function collect_(text) {
  const photos = [];
  text.split('\n').map(s => s.trim()).filter(String).forEach(line => {
    const m = line.match(/https:\/\/drive\.google\.com\/\S+/);
    if (!m) throw new Error('Dòng không phải link Drive: ' + line.slice(0, 60));
    const url = m[0];
    const folder = url.match(/\/folders\/([A-Za-z0-9_-]{10,200})/);
    if (folder) return addFolder_(folder[1], url, photos);
    if (!/\/file\/d\/[A-Za-z0-9_-]{10,}|[?&]id=[A-Za-z0-9_-]{10,}/.test(url)) throw new Error('Link không hợp lệ: ' + url.slice(0, 80));
    const name = line.slice(0, m.index).replace(/[|\s]+$/, '').slice(0, 180);
    photos.push({ name: name || 'Ảnh ' + (photos.length + 1), url: url });
  });
  return photos.slice(0, 500);
}

function addFolder_(id, url, photos) {
  const rk = (url.match(/resourcekey=([A-Za-z0-9_-]+)/) || [])[1];
  let folder, access;
  try {
    folder = rk ? DriveApp.getFolderByIdAndResourceKey(id, rk) : DriveApp.getFolderById(id);
    access = folder.getSharingAccess();
  } catch (err) {
    throw new Error('Không đọc được thư mục. Hãy dùng thư mục trong Drive của chủ trang, hoặc dán link từng ảnh.');
  }
  // Chặn việc lấy nội dung thư mục riêng tư của chủ Drive
  if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) {
    throw new Error('Thư mục phải bật "Bất kỳ ai có đường liên kết".');
  }
  const files = folder.getFiles();
  while (files.hasNext() && photos.length < 500) {
    const f = files.next();
    if (!/^image\//.test(f.getMimeType())) continue;
    const k = f.getResourceKey();
    photos.push({ name: f.getName(), url: 'https://drive.google.com/file/d/' + f.getId() + '/view' + (k ? '?resourcekey=' + k : '') });
  }
}
