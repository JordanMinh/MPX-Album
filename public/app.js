const paths = {
  logo:'<path d="M3 17V7l6 6 4-5 4 5 4-6v10"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  heart:'<path d="M20.8 8.6c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  download:'<path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  link:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>',
  note:'<path d="M5 3h14a2 2 0 0 1 2 2v10l-5 5H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 8h10M7 12h7m2 8v-5h5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="m9 5 7 7-7 7"/>'
};
const ico = n => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[n] || '') + '</svg>';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand = '<a class="brand" href="/" data-home><span class="brand-mark">' + ico('logo') + '</span>MPX</a>';
const app = document.querySelector('#app');
const overlay = document.querySelector('#overlay');
let me = null, needsSetup = false, studioTab = 'albums', albums = [], users = [], currentAlbum = null, marked = {}, lightIndex = 0;
let demo = {id:'demo', title:'Khoảnh khắc của chúng ta', photos:[]};
let toastTimer;
function toast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.style.display = 'none', 3500);
}
async function api(url, data) {
  const r = await fetch(url, data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result = await r.json();
  if (!r.ok) throw new Error(result.error || 'Không thể thực hiện yêu cầu.');
  return result;
}
function header() {
  const publicPage = !new URLSearchParams(location.search).has('view') && !new URLSearchParams(location.search).has('manage');
  return '<header class="site-header"><div class="wrap header-inner">' + brand +
    '<nav class="nav" aria-label="Điều hướng chính"><a href="/#quy-trinh">Cách sử dụng</a><a href="/#tinh-nang">Tính năng</a><a href="/?demo=1" data-demo>Album mẫu</a></nav>' +
    '<div class="header-actions">' + (publicPage ?
      (me?'<a class="header-login" href="/?view=studio" data-studio>Tài khoản</a>':'<button class="header-login" data-action="login">Đăng nhập</button>')+
      '<a class="btn btn-primary" href="/?demo=1" data-demo>Album mẫu</a>' : me ?
      '<button class="header-login" data-action="logout">Đăng xuất</button><a class="btn btn-primary" href="/?view=studio" data-studio>Không gian MPX</a>' :
      '<button class="header-login" data-action="login">Đăng nhập</button><button class="btn btn-primary" data-action="register">Tạo tài khoản</button>') +
    '</div></div></header>';
}
function footer() {
  return '<footer><div class="wrap footer-inner">' + brand + '<span>MPX · Không gian album ảnh cá nhân</span></div></footer>';
}
function cards(items, kind) {
  return items.map((x,i) => '<article class="info-card"><span class="step-num">' + (kind === 'steps' ? '0'+(i+1) : '') + '</span><div class="card-icon">'+ico(x[0])+'</div><h3>'+x[1]+'</h3><p>'+x[2]+'</p></article>').join('');
}
function landing() {
  app.innerHTML = header() +
    '<main><section class="hero"><div class="wrap hero-grid"><div class="hero-copy">' +
    '<div class="eyebrow">Không gian album ảnh MPX</div>' +
    '<h1><span>Xem ảnh đẹp.</span><span class="accent">Chọn và tải dễ dàng.</span></h1>' +
    '<p>Mở album để xem ảnh, đánh dấu những khoảnh khắc bạn yêu thích và tải ảnh về thiết bị. Không cần đăng nhập.</p>' +
    '<div class="actions"><a class="btn btn-primary" href="/?demo=1" data-demo>Xem album mẫu '+ico('arrow')+'</a><a class="btn btn-light" href="/#quy-trinh">Cách sử dụng</a></div>' +
    '<div class="checks"><span>'+ico('check')+' Tải ảnh trực tiếp</span><span>'+ico('check')+' Không cần đăng nhập</span></div></div>' +
    '<div class="hero-art" aria-label="Minh họa album MPX"><div class="album-window"><div class="window-top"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="address">MPX / album</span></div>' +
    '<div class="cover">'+(demo.photos[0]?'<img src="'+esc(demo.photos[0].url)+'" alt="Ảnh bìa album mẫu">':'<div class="empty-cover">'+ico('image')+'</div>')+'<span class="cover-tag">'+ico('image')+' Album ảnh</span></div>' +
    '<div class="window-caption"><div><div class="caption-label">ALBUM MẪU</div><div class="caption-title">'+esc(demo.title)+'</div></div><div class="avatars"><span>M</span><span>P</span><span>X</span></div></div></div>' +
    '<div class="float float-top"><span class="bubble">'+ico('link')+'</span><div><small>Chia sẻ album</small><strong>Link đã sẵn sàng</strong></div></div>' +
    '<div class="float float-bottom"><span class="bubble">'+ico('heart')+'</span><div><small>Lựa chọn của khách</small><strong>Đánh dấu ảnh yêu thích</strong></div></div></div></div></section>' +
    '<section class="stats"><div class="wrap stats-grid">' +
    [['Xem ảnh','Mở album qua liên kết'],['Đánh dấu','Lưu ảnh yêu thích'],['Tải ảnh','Giữ tên file gốc'],['Mọi thiết bị','Điện thoại và máy tính']].map(s=>'<div class="stat"><strong>'+s[0]+'</strong><span>'+s[1]+'</span></div>').join('') +
    '</div></section>' +
    '<section class="section" id="quy-trinh"><div class="wrap"><div class="section-heading"><div class="eyebrow">Cách sử dụng</div><h2>Trải nghiệm album trong bốn bước.</h2><p>Chỉ cần mở liên kết album được chia sẻ để bắt đầu.</p></div><div class="process-grid">' +
    cards([['link','Mở album','Mở đường link album bạn nhận được.'],['image','Xem ảnh','Chạm vào ảnh để xem lớn và chuyển qua các ảnh.'],['heart','Đánh dấu','Chọn ảnh yêu thích và thêm ghi chú nếu cần.'],['download','Tải ảnh','Tải từng ảnh về thiết bị hoặc gửi danh sách đã chọn.']],'steps') +
    '</div></div></section>' +
    '<section class="section section-tint" id="tinh-nang"><div class="wrap"><div class="section-heading"><div class="eyebrow">Tính năng</div><h2>Một không gian cho ảnh và người xem.</h2><p>Những công cụ cần thiết cho album cá nhân và quá trình chọn ảnh.</p></div><div class="feature-grid">' +
    cards([['image','Xem ảnh phóng lớn','Mở từng ảnh và chuyển qua các ảnh trong album.'],['download','Tải ảnh dễ dàng','Tải từng ảnh về thiết bị với tên file gốc.'],['heart','Đánh dấu ảnh','Chọn ảnh yêu thích và lưu lựa chọn trên thiết bị.'],['note','Ghi chú từng ảnh','Thêm ghi chú cho từng ảnh đã chọn.'],['phone','Xem trên mọi thiết bị','Xem và chọn ảnh trên điện thoại hoặc máy tính.'],['link','Gửi lựa chọn','Gửi danh sách ảnh đã chọn cho người tạo album.']]) +
    '</div></div></section>' +
    '<section class="section"><div class="wrap"><div class="cta"><div><div class="eyebrow">MPX</div><h2>Thử trải nghiệm album.</h2><p class="subtle">Mở album mẫu để xem, đánh dấu và tải ảnh.</p></div><a class="btn btn-primary" href="/?demo=1" data-demo>Xem album mẫu '+ico('arrow')+'</a></div></div></section></main>' + footer();
}
function modal(content, wide=false) {
  overlay.innerHTML = '<div class="modal-backdrop" data-backdrop><section class="modal '+(wide?'wide':'')+'" role="dialog" aria-modal="true"><button class="close" data-action="close" aria-label="Đóng">'+ico('close')+'</button>'+content+'</section></div>';
  document.body.style.overflow = 'hidden';
  setTimeout(() => overlay.querySelector('input,button:not(.close),textarea')?.focus(),0);
}
function closeModal() { overlay.innerHTML=''; document.body.style.overflow=''; }
function authModal(mode) {
  const login = mode === 'login', setup = mode === 'setup';
  const title = login ? 'Đăng nhập MPX' : setup ? 'Thiết lập quản trị' : 'Tạo tài khoản';
  const desc = login ? 'Đăng nhập để quản lý album của bạn.' : setup ? 'Tạo tài khoản quản trị đầu tiên trên máy chạy MPX.' : 'Tài khoản mới cần được quản trị viên duyệt trước khi đăng ảnh.';
  modal('<h2>'+title+'</h2><p>'+desc+'</p><form class="form" data-form="'+mode+'">' +
    (login?'':'<label class="field">Tên hiển thị<input name="name" required maxlength="80" autocomplete="name"></label>') +
    '<label class="field">Email<input name="email" type="email" required autocomplete="email"></label>' +
    '<label class="field">Mật khẩu<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="'+(login?'current-password':'new-password')+'"></label>' +
    '<div class="error" role="alert"></div><button class="btn btn-primary" type="submit">'+title+'</button></form>' +
    '<div class="form-links">'+(login?'Chưa có tài khoản? <button class="text-button" data-action="register">Đăng ký</button>':'Đã có tài khoản? <button class="text-button" data-action="login">Đăng nhập</button>')+'</div>' +
    (needsSetup && login ? '<div class="form-links"><button class="text-button" data-action="setup">Thiết lập quản trị lần đầu</button></div>' : ''));
}
function navigate(url) { history.pushState({},'',url); closeModal(); route(); window.scrollTo(0,0); }
async function route() {
  const q = new URLSearchParams(location.search);
  if (q.has('demo')) {
    try {demo=(await api('/api/demo')).album;return showGallery(demo);}
    catch(e) {toast(e.message);return navigate('/');}
  }
  if (q.has('album')) {
    try { const r=await api('/api/albums/'+encodeURIComponent(q.get('album'))); return showGallery(r.album); }
    catch(e) { app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="empty">'+esc(e.message)+' <a href="/">Về trang chủ</a></div></div></main>'+footer(); return; }
  }
  if (q.get('manage')==='demo') return manageDemo();
  if (q.has('manage')) return manageAlbum(q.get('manage'));
  if (q.get('view') === 'studio') {
    if (!me) { landing(); authModal('login'); return; }
    return dashboard();
  }
  landing();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
async function dashboard() {
  app.innerHTML=header()+'<main class="workspace"><div class="wrap"><p class="subtle">Đang tải…</p></div></main>'+footer();
  try {
    const a=await api('/api/albums'); albums=a.albums;
    if(me.role==='admin') { const u=await api('/api/users'); users=u.users; }
    drawDashboard();
  } catch(e) { toast(e.message); }
}
function drawDashboard() {
  const approved=me.status==='approved';
  let content='';
  if(studioTab==='users' && me.role==='admin') {
    content='<div class="panel"><h2>Quản lý tài khoản</h2><p class="subtle">Duyệt tài khoản để thành viên có thể tạo album và đăng ảnh.</p>' +
      users.map(u=>'<div class="user-row row"><div><strong>'+esc(u.name)+'</strong><div class="subtle">'+esc(u.email)+'</div></div><div class="row"><span class="pill '+(u.status==='approved'?'ok':'')+'">'+statusName(u.status,u.role)+'</span>'+
      (u.role==='admin'?'':'<button class="mini-btn" data-action="approve" data-id="'+u.id+'">Duyệt</button><button class="mini-btn" data-action="reject" data-id="'+u.id+'">Từ chối</button>')+'</div></div>').join('')+'</div>';
  } else {
    content=albums.length ? '<div class="album-list">'+albums.map(a=>'<article class="album-item">'+
      (a.photos.length?'<img src="'+esc(a.photos[0].url)+'" alt="">':'<div class="empty-cover">'+ico('image')+'</div>')+
      '<div class="album-item-body"><h3>'+esc(a.title)+'</h3><p class="subtle">'+a.photos.length+' ảnh · '+a.submissions.length+' lượt gửi</p><button class="btn btn-light btn-small" data-action="manage" data-id="'+a.id+'">Quản lý album '+ico('arrow')+'</button></div></article>').join('')+'</div>' :
      '<div class="empty">'+(approved?'Bạn chưa có album nào. Tạo album đầu tiên để bắt đầu.':'Tài khoản của bạn '+(me.status==='rejected'?'chưa được duyệt.':'đang chờ quản trị viên duyệt.') )+'</div>';
  }
  app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="workspace-head"><div><div class="eyebrow">Không gian cá nhân</div><h1 class="page-title">Xin chào, '+esc(me.name)+'</h1><p class="subtle">'+statusName(me.status,me.role)+'</p></div>'+
    (approved?'<button class="btn btn-primary" data-action="new-album">'+ico('plus')+' Tạo album</button>':'<button class="btn btn-light" data-action="refresh-status">Kiểm tra trạng thái</button>')+'</div>'+
    '<div class="tabs"><button class="tab '+(studioTab==='albums'?'active':'')+'" data-action="tab-albums">Album của tôi</button>'+
    (me.role==='admin'?'<button class="tab '+(studioTab==='users'?'active':'')+'" data-action="tab-users">Duyệt tài khoản</button><button class="tab" data-action="manage-demo">Quản lý album mẫu</button>':'')+'</div>'+content+'</div></main>'+footer();
}
function statusName(status,role) {
  if(role==='admin') return 'Quản trị viên';
  return ({approved:'Đã duyệt',pending:'Chờ duyệt',rejected:'Chưa được duyệt'})[status] || '';
}
function newAlbumModal() {
  modal('<h2>Tạo album</h2><p>Đặt tên album. Bạn có thể nhập ảnh từ Google Drive sau khi tạo.</p><form class="form" data-form="new-album"><label class="field">Tên album<input name="title" required maxlength="120" placeholder="Ví dụ: Bộ ảnh tháng 12"></label><label class="field">Liên kết Google Drive (không bắt buộc)<input name="drive" type="url" placeholder="https://drive.google.com/drive/folders/..."></label><div class="error" role="alert"></div><button class="btn btn-primary">Tạo album</button></form>');
}
function driveForm(target) {
  return '<form class="form" data-form="drive-import" data-target="'+esc(target)+'"><label class="field">Liên kết ảnh hoặc thư mục Google Drive<input name="link" type="url" required placeholder="https://drive.google.com/drive/folders/..."></label><p class="subtle">MPX lưu liên kết và lấy ảnh từ Drive khi khách xem hoặc tải.</p><div class="error" role="alert"></div><button class="btn btn-primary">'+ico('link')+' Thêm liên kết Drive</button></form>';
}
async function manageDemo() {
  if(!me || me.role!=='admin') {toast('Chỉ quản trị viên có thể chỉnh album mẫu.');return navigate('/?view=studio');}
  try {
    const [d,config,received]=await Promise.all([api('/api/demo'),api('/api/drive/config'),api('/api/demo/submissions')]);
    demo=d.album;currentAlbum={...demo,submissions:received.submissions};
    app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="workspace-head"><div><div class="eyebrow">Quản lý</div><h1 class="page-title">Album mẫu</h1><p class="subtle">Chỉnh ảnh hiển thị cho khách trên trang chủ và album mẫu.</p></div><a class="btn btn-light" href="/?demo=1" data-demo>Xem album mẫu</a></div>'+
      '<div class="panel"><h2>Thông tin album</h2><form class="form" data-form="demo-title"><label class="field">Tên album<input name="title" required maxlength="120" value="'+esc(demo.title)+'"></label><div class="error" role="alert"></div><button class="btn btn-light">Lưu tên</button></form></div>'+
      '<div class="panel"><h2>Nhập ảnh từ Google Drive</h2>'+driveForm('demo')+
      '<details class="drive-config"><summary>Cấu hình Google Drive · '+(config.configured?'Đã thiết lập':'Chưa thiết lập')+'</summary>'+
      (config.managedByEnv?'<p class="subtle">API key được cấu hình trên máy chủ.</p>':
        '<form class="form" data-form="drive-config"><label class="field">Google Drive API key<input name="key" type="password" required autocomplete="off" placeholder="Nhập API key"></label><p class="subtle">Bật Google Drive API trong dự án Google Cloud trước khi nhập.</p><div class="error" role="alert"></div><button class="btn btn-light">Lưu cấu hình</button></form>')+'</details></div>'+
      '<div class="panel"><h2>Lựa chọn đã gửi</h2>'+(received.submissions.length?received.submissions.map((s,i)=>'<div class="user-row row"><div><strong>'+esc(s.name)+'</strong><p class="subtle">'+s.items.length+' ảnh</p></div><button class="mini-btn" data-action="export" data-index="'+i+'">'+ico('download')+' Xuất TXT</button></div>').join(''):'<p class="subtle">Chưa có lựa chọn nào được gửi.</p>')+'</div>'+
      '<div class="gallery">'+demo.photos.map(p=>'<article class="photo-card"><img class="photo-image" src="'+esc(p.url)+'" alt="'+esc(p.name)+'"><div class="photo-body"><div class="photo-name">'+esc(p.name)+'</div><div class="row">'+
        '<button class="mini-btn" data-action="demo-cover" data-id="'+p.id+'">Đặt làm bìa</button><button class="mini-btn" data-action="demo-delete" data-id="'+p.id+'">Xóa ảnh</button></div></div></article>').join('')+'</div>'+
      (demo.photos.length?'':'<div class="empty">Album mẫu chưa có ảnh.</div>')+'</div></main>'+footer();
  } catch(e) {toast(e.message);}
}
async function manageAlbum(id) {
  try {
    const r=await api('/api/albums/'+encodeURIComponent(id)); const a=r.album;
    if(!me || !a.submissions) { toast('Bạn không có quyền quản lý album.'); return navigate('/?view=studio'); }
    currentAlbum=a;
    app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="workspace-head"><div><div class="eyebrow">Quản lý album</div><h1 class="page-title">'+esc(a.title)+'</h1><p class="subtle">'+a.photos.length+' ảnh · '+a.submissions.length+' lượt gửi</p></div>'+
      '<div class="row"><button class="btn btn-light" data-action="copy-link">'+ico('link')+' Sao chép link</button><a class="btn btn-primary" href="/?album='+a.id+'" data-album>Xem album '+ico('arrow')+'</a></div></div>'+
      '<div class="panel"><h2>Nhập ảnh từ Google Drive</h2>'+driveForm(a.id)+'</div>'+
      '<div class="panel"><h2>Lựa chọn đã gửi</h2>'+ (a.submissions.length?a.submissions.map((s,i)=>'<div class="user-row row"><div><strong>'+esc(s.name)+'</strong><p class="subtle">'+s.items.length+' ảnh</p></div><button class="mini-btn" data-action="export" data-index="'+i+'">'+ico('download')+' Xuất TXT</button></div>').join(''):'<p class="subtle">Chưa có lựa chọn nào được gửi.</p>')+'</div>'+
      '<div class="gallery">'+a.photos.map(p=>'<article class="photo-card"><img class="photo-image" src="'+esc(p.url)+'" alt="'+esc(p.name)+'"><div class="photo-body"><div class="photo-name">'+esc(p.name)+'</div></div></article>').join('')+'</div></div></main>'+footer();
  } catch(e) { toast(e.message); navigate('/?view=studio'); }
}
function readMarks(id) {
  try { return JSON.parse(localStorage.getItem('mpx_marks_'+id) || '{}') || {}; } catch { return {}; }
}
function saveMarks() { try { localStorage.setItem('mpx_marks_'+currentAlbum.id,JSON.stringify(marked)); } catch {} }
function showGallery(a) {
  currentAlbum=a; marked=readMarks(a.id);
  drawGallery();
}
function drawGallery() {
  const a=currentAlbum, count=a.photos.filter(p=>marked[p.id]).length;
  app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="workspace-head"><div><div class="eyebrow">Album chia sẻ</div><h1 class="page-title">'+esc(a.title)+'</h1><p class="subtle">Xem ảnh, đánh dấu và tải ảnh tự do. Không cần đăng nhập.</p></div>'+
    '<div class="row"><span class="pill" id="mark-count">'+count+' ảnh đã chọn</span><button class="btn btn-primary" data-action="send-marks" '+(count?'':'disabled')+'>Gửi lựa chọn</button></div></div>'+
    (a.photos.length?'<div class="gallery">'+a.photos.map((p,i)=>'<article class="photo-card"><button class="image-trigger" data-action="zoom" data-index="'+i+'" aria-label="Xem '+esc(p.name)+'"><img class="photo-image" src="'+esc(p.url)+'" alt="'+esc(p.name)+'"></button><div class="photo-body">'+
      '<div class="photo-name">'+esc(p.name)+'</div><div class="row"><button class="mini-btn '+(marked[p.id]?'selected':'')+'" data-action="mark" data-index="'+i+'" aria-pressed="'+!!marked[p.id]+'">'+ico('heart')+(marked[p.id]?' Đã chọn':' Chọn')+'</button>'+
      '<a class="mini-btn" href="'+esc(p.url)+'" download="'+esc(p.name)+'">'+ico('download')+' Tải ảnh</a></div>'+
      (marked[p.id]?'<input class="photo-note" data-note="'+p.id+'" placeholder="Ghi chú cho ảnh" maxlength="500" value="'+esc(marked[p.id].note || '')+'">':'')+'</div></article>').join('')+'</div>':'<div class="empty">Album chưa có ảnh.</div>')+
    '</div></main>'+footer();
}
function zoom(i) {
  lightIndex=(i+currentAlbum.photos.length)%currentAlbum.photos.length;
  const p=currentAlbum.photos[lightIndex];
  modal('<h2>'+esc(p.name)+'</h2><img class="lightbox-img" src="'+esc(p.url)+'" alt="'+esc(p.name)+'"><div class="row"><button class="mini-btn" data-action="prev">'+ico('left')+' Trước</button><a class="mini-btn" href="'+esc(p.url)+'" download="'+esc(p.name)+'">'+ico('download')+' Tải ảnh</a><button class="mini-btn" data-action="next">Sau '+ico('right')+'</button></div>',true);
}
function sendMarksModal() {
  modal('<h2>Gửi lựa chọn</h2><p>Danh sách ảnh và ghi chú sẽ được gửi cho người tạo album.</p><form class="form" data-form="send-marks"><label class="field">Tên của bạn<input name="name" required maxlength="80" placeholder="Tên hiển thị"></label><div class="error" role="alert"></div><button class="btn btn-primary">Gửi danh sách</button></form>');
}
function exportSelection(index) {
  const s=currentAlbum.submissions[index]; if(!s) return;
  const lines=[currentAlbum.title,'Người chọn: '+s.name,'',...s.items.map(it=>{
    const p=currentAlbum.photos.find(p=>p.id===it.id); return (p?.name || it.id)+(it.note?' — '+it.note:'');
  })];
  const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='MPX-lua-chon.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function uploadFiles(albumId, files) {
  for(const file of files) {
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>8*1024*1024) throw new Error('Chỉ nhận JPG, PNG, WebP tối đa 8 MB.');
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file);});
    await api('/api/albums/'+albumId+'/photos',{name:file.name,data});
  }
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-action],[data-home],[data-demo],[data-studio],[data-album]');
  if(!el) { if(e.target.matches('[data-backdrop]')) closeModal(); return; }
  e.preventDefault();
  if(el.hasAttribute('data-home')) return navigate('/');
  if(el.hasAttribute('data-demo')) return navigate('/?demo=1');
  if(el.hasAttribute('data-studio')) return navigate('/?view=studio');
  if(el.hasAttribute('data-album')) return navigate(el.getAttribute('href'));
  const action=el.dataset.action;
  try {
    if(['login','register','setup'].includes(action)) return authModal(action);
    if(action==='close') return closeModal();
    if(action==='logout') { await api('/api/logout',{}); me=null; studioTab='albums'; navigate('/'); toast('Đã đăng xuất.'); }
    if(action==='new-album') return newAlbumModal();
    if(action==='manage-demo') return navigate('/?manage=demo');
    if(action==='demo-cover') {
      demo=(await api('/api/demo/photos/'+el.dataset.id+'/cover',{})).album;
      await manageDemo();toast('Đã đổi ảnh bìa.');return;
    }
    if(action==='demo-delete') {
      const p=demo.photos.find(x=>x.id===el.dataset.id);
      if(p) modal('<h2>Xóa ảnh khỏi album mẫu?</h2><p>'+esc(p.name)+'</p><div class="actions"><button class="btn btn-primary" data-action="confirm-demo-delete" data-id="'+p.id+'">Xóa ảnh</button><button class="btn btn-light" data-action="close">Hủy</button></div>');
      return;
    }
    if(action==='confirm-demo-delete') {
      demo=(await api('/api/demo/photos/'+el.dataset.id+'/delete',{})).album;
      closeModal();await manageDemo();toast('Đã xóa ảnh khỏi album mẫu.');return;
    }
    if(action==='refresh-status') {
      const r=await api('/api/me');me=r.user;
      if(!me) return navigate('/');
      await dashboard();toast('Đã cập nhật trạng thái tài khoản.');
    }
    if(action==='tab-albums'||action==='tab-users') {studioTab=action==='tab-users'?'users':'albums'; return drawDashboard();}
    if(action==='approve'||action==='reject') {await api('/api/users/'+el.dataset.id+'/status',{status:action==='approve'?'approved':'rejected'}); await dashboard(); toast('Đã cập nhật tài khoản.');}
    if(action==='manage') return navigate('/?manage='+el.dataset.id);
    if(action==='copy-link') {
      const url=location.origin+'/?album='+currentAlbum.id;
      try {await navigator.clipboard.writeText(url);toast('Đã sao chép link album.');}
      catch {modal('<h2>Link album</h2><label class="field">Sao chép liên kết<input readonly value="'+esc(url)+'"></label>');}
    }
    if(action==='mark') {
      const p=currentAlbum.photos[Number(el.dataset.index)];
      if(marked[p.id]) delete marked[p.id]; else marked[p.id]={note:''};
      saveMarks();drawGallery();
    }
    if(action==='zoom') return zoom(Number(el.dataset.index));
    if(action==='prev') return zoom(lightIndex-1);
    if(action==='next') return zoom(lightIndex+1);
    if(action==='send-marks') return sendMarksModal();
    if(action==='export') return exportSelection(Number(el.dataset.index));
  } catch(err) {toast(err.message);}
});
document.addEventListener('input',e=>{
  if(e.target.matches('[data-note]') && marked[e.target.dataset.note]) {marked[e.target.dataset.note].note=e.target.value;saveMarks();}
});
document.addEventListener('submit',async e=>{
  const form=e.target.closest('[data-form]'); if(!form) return; e.preventDefault();
  const mode=form.dataset.form, fd=new FormData(form), error=form.querySelector('.error'), button=form.querySelector('button[type="submit"],button:not([type])');
  if(error) error.textContent=''; if(button) button.disabled=true;
  try {
    if(['login','register','setup'].includes(mode)) {
      const r=await api('/api/'+mode,Object.fromEntries(fd)); me=r.user; if(mode==='setup') needsSetup=false;
      studioTab='albums'; navigate('/?view=studio'); toast(mode==='register'?'Đã đăng ký. Vui lòng chờ duyệt.':'Đã đăng nhập.');
    } else if(mode==='new-album') {
      const r=await api('/api/albums',{title:fd.get('title')});
      let message='Đã tạo album.';
      if(fd.get('drive')) {
        try {
          const result=await api('/api/drive/import',{target:r.album.id,link:fd.get('drive')});
          message='Đã tạo album, nhập '+result.imported+' ảnh, bỏ qua '+result.skipped+' ảnh.';
          if(result.errors.length) message+=' '+result.errors[0];
        } catch(err) {message='Album đã tạo. '+err.message;}
      }
      navigate('/?manage='+r.album.id);toast(message);
    } else if(mode==='demo-title') {
      demo=(await api('/api/demo',{title:fd.get('title')})).album;
      await manageDemo();toast('Đã lưu tên album mẫu.');
    } else if(mode==='drive-config') {
      await api('/api/drive/config',{key:fd.get('key')});
      await manageDemo();toast('Đã lưu cấu hình Drive.');
    } else if(mode==='drive-import') {
      if(button) button.textContent='Đang nhập ảnh…';
      const result=await api('/api/drive/import',{target:form.dataset.target,link:fd.get('link')});
      if(form.dataset.target==='demo') {demo=result.album;await manageDemo();}
      else await manageAlbum(form.dataset.target);
      toast('Đã thêm '+result.imported+' liên kết ảnh, bỏ qua '+result.skipped+'.'+(result.truncated?' Giới hạn 500 ảnh.':'')+(result.errors.length?' '+result.errors[0]:''));
    } else if(mode==='upload') {
      await uploadFiles(currentAlbum.id,[...form.elements.photos.files]); closeModal(); await manageAlbum(currentAlbum.id);toast('Đã tải ảnh lên.');
    } else if(mode==='send-marks') {
      const items=currentAlbum.photos.filter(p=>marked[p.id]).map(p=>({id:p.id,note:marked[p.id].note}));
      const endpoint=currentAlbum.id==='demo'?'/api/demo/selections':'/api/albums/'+currentAlbum.id+'/selections';
      await api(endpoint,{name:fd.get('name'),items});
      closeModal();toast('Đã gửi lựa chọn cho người tạo album.');
    }
  } catch(err) {if(error) error.textContent=err.message; else toast(err.message);}
  finally {if(button) {button.disabled=false;if(mode==='drive-import' && button.isConnected) button.innerHTML=ico('link')+' Thêm liên kết Drive';}}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') closeModal();
  if(overlay.querySelector('.lightbox-img')) {
    if(e.key==='ArrowLeft') zoom(lightIndex-1);
    if(e.key==='ArrowRight') zoom(lightIndex+1);
  }
});
window.addEventListener('popstate',()=>{closeModal();route();});
async function init() {
  try {
    const [r,d]=await Promise.all([api('/api/me'),api('/api/demo')]);
    me=r.user;needsSetup=r.needsSetup;demo=d.album;
  } catch { /* Landing remains available. */ }
  route();
}
init();
