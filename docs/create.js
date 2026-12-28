async function api(url, options) {
  if (!MPX_API) throw new Error('Chưa cấu hình MPX_API trong config.js.');
  const data = await (await fetch(url, options)).json();
  if (data.error) throw new Error(data.error);
  return data;
}
// Không đặt Content-Type để tránh preflight CORS mà Apps Script không hỗ trợ
const apiPost = body => api(MPX_API, { method: 'POST', body: JSON.stringify(body) });

function page(content) {
  app.innerHTML = header() + '<main class="workspace"><div class="wrap">' + content + '</div></main>' + footer();
}

function createPage() {
  page('<form class="create-form" id="create-form"><h1 class="page-title">Tạo album</h1>' +
    '<p class="subtle">Album không hiện ở trang chủ. Chỉ người có link mới xem được.</p>' +
    '<label>Key đăng ảnh<input name="key" type="password" required autocomplete="current-password"></label>' +
    '<label>Tên album<input name="title" required maxlength="120"></label>' +
    '<label>Link Google Drive, mỗi dòng một link<textarea name="links" rows="8" required placeholder="Link thư mục, link ảnh, hoặc: Tên ảnh | link ảnh"></textarea></label>' +
    '<p class="subtle">Ảnh hoặc thư mục phải bật “Bất kỳ ai có đường liên kết”.</p>' +
    '<button class="btn btn-primary">Tạo album</button><p id="create-result" role="status"></p></form>');
}

async function sharedPage(id) {
  const robots = document.createElement('meta');
  robots.name = 'robots'; robots.content = 'noindex,nofollow';
  document.head.append(robots);
  page('<div class="empty">Đang mở album…</div>');
  try {
    const { album } = await api(MPX_API + '?id=' + encodeURIComponent(id));
    gallery({ ...album, id: 's_' + id });
  } catch (e) {
    page('<div class="empty">' + esc(e.message) + '</div>');
  }
}

document.addEventListener('submit', async e => {
  if (e.target.id !== 'create-form') return;
  e.preventDefault();
  const form = e.target, button = form.querySelector('button'), out = form.querySelector('#create-result');
  button.disabled = true; out.textContent = 'Đang tạo album…';
  try {
    const { id } = await apiPost(Object.fromEntries(new FormData(form)));
    const link = location.origin + location.pathname + '?s=' + id;
    out.innerHTML = 'Đã tạo. Hãy lưu link này vì trang không liệt kê lại:<input readonly value="' + esc(link) + '">' +
      '<span class="row"><button type="button" class="mini-btn" data-copy="' + esc(link) + '">Sao chép link</button>' +
      '<a class="mini-btn" href="' + esc(link) + '">Mở album</a>' +
      '<button type="button" class="mini-btn" data-delete="' + id + '">Xóa album này</button></span>';
  } catch (err) {
    out.textContent = err.message;
  }
  button.disabled = false;
});

document.addEventListener('click', async e => {
  const copy = e.target.closest('[data-copy]'), del = e.target.closest('[data-delete]');
  if (copy) {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Đã sao chép'; }
    catch { copy.textContent = 'Hãy chép link ở ô trên'; }
  }
  if (del) {
    // Bấm hai lần để xác nhận
    if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Bấm lần nữa để xóa'; return; }
    try {
      await apiPost({ action: 'delete', id: del.dataset.delete, key: document.querySelector('#create-form [name=key]').value });
      document.querySelector('#create-result').textContent = 'Đã xóa album.';
    } catch (err) { del.textContent = err.message; }
  }
});

let sending = false;
async function sendSelection(text) {
  if (sending) return;
  const customer = (prompt('Tên của bạn (gửi lại cùng tên để cập nhật lựa chọn):') || '').trim();
  if (!customer) return;
  const picks = photos(current).filter(p => marks[p.drive.id]).map(p => ({ id: p.drive.id, note: marks[p.drive.id].note || '' }));
  const box = document.createElement('div');
  box.setAttribute('role', 'status');
  box.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;padding:16px;border-radius:12px;background:#18151b;color:#fff;text-align:center;z-index:99';
  box.textContent = 'Đang gửi danh sách, vui lòng không đóng trang…';
  document.body.append(box);
  sending = true;
  try {
    const r = await apiPost({ action: 'select', id: new URLSearchParams(location.search).get('s'), customer, picks });
    box.textContent = 'Đã gửi danh sách ' + r.total + ' ảnh.';
  } catch (err) {
    box.textContent = 'Chưa gửi được: ' + err.message;
    showExport(text); // để khách sao chép gửi tay
  }
  sending = false;
  setTimeout(() => box.remove(), 8000);
}
