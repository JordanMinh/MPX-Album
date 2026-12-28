const app = document.querySelector('#app');
const overlay = document.querySelector('#overlay');
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = n => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+({
  logo:'<path d="M3 17V7l6 6 4-5 4 5 4-6v10"/>',
  heart:'<path d="M20.8 8.6c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  download:'<path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
}[n]||'')+'</svg>';
const brand='<a class="brand" href="./"><span class="brand-mark">'+icon('logo')+'</span>MPX</a>';
const art='<svg class="hero-illustration" viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-label="Minh họa album"><defs><linearGradient id="sky" x2=".8" y2="1"><stop stop-color="#f9e8ee"/><stop offset=".5" stop-color="#e9b6cc"/><stop offset="1" stop-color="#bb7898"/></linearGradient><linearGradient id="hill" x2="1" y2="1"><stop stop-color="#8d6880"/><stop offset="1" stop-color="#493649"/></linearGradient></defs><rect width="600" height="420" fill="url(#sky)"/><circle cx="432" cy="113" r="45" fill="#fff0e9" opacity=".85"/><path d="M0 265 110 158 195 230 306 133 420 244 510 175 600 243V420H0Z" fill="#bd88a1"/><path d="M0 312 126 218 231 291 355 207 473 298 600 232V420H0Z" fill="#9b708a"/><path d="M0 329 115 276 214 313 350 258 488 332 600 270V420H0Z" fill="url(#hill)"/><path d="M0 375 138 315 260 349 406 300 600 355V420H0Z" fill="#514052"/><path d="M0 398 170 347 300 377 470 333 600 376V420H0Z" fill="#392d3b"/></svg>';
let albums=[], current=null, marks={};
function header(){return '<header class="site-header"><div class="wrap header-inner">'+brand+'<nav class="nav"><a href="./#cach-dung">Cách sử dụng</a><a href="./#album">Album</a><a href="./?tao">Tạo album</a></nav><a class="btn btn-primary" href="./#album">Xem album</a></div></header>';}
function footer(){return '<footer><div class="wrap footer-inner">'+brand+'<span>MPX · Không gian album ảnh</span></div></footer>';}
function driveInfo(p){
  try {
    const u=new URL(p.url);
    if(u.protocol!=='https:'||u.hostname!=='drive.google.com') return null;
    const id=u.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1] || u.searchParams.get('id');
    if(!id || !/^[A-Za-z0-9_-]{10,200}$/.test(id)) return null;
    const key=u.searchParams.get('resourcekey');
    const suffix=key?'?resourcekey='+encodeURIComponent(key):'';
    let download='https://drive.google.com/file/d/'+id+'/view'+suffix;
    if(p.downloadUrl){try{const d=new URL(p.downloadUrl);if(d.protocol==='https:'&&d.hostname==='drive.google.com') download=d.href;}catch{}}
    return {id,thumb:'https://drive.google.com/thumbnail?id='+id+'&sz=w400'+(key?'&resourcekey='+encodeURIComponent(key):''),preview:'https://drive.google.com/file/d/'+id+'/preview'+suffix,view:'https://drive.google.com/file/d/'+id+'/view'+suffix,download};
  } catch {return null;}
}
function photos(a){return (a.photos||[]).map(p=>({...p,drive:driveInfo(p)})).filter(p=>p.drive);}
function home(){
  current=null;
  const first=albums[0], cover=first && photos(first)[0];
  app.innerHTML=header()+'<main><section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><div class="eyebrow">Không gian album ảnh MPX</div><h1><span>Xem ảnh đẹp.</span><span class="accent">Chọn và tải dễ dàng.</span></h1><p>Mở album để xem ảnh, đánh dấu những khoảnh khắc bạn yêu thích và tải ảnh về thiết bị. Không cần đăng nhập.</p><div class="actions"><a class="btn btn-primary" href="#album">Xem album '+icon('arrow')+'</a><a class="btn btn-light" href="#cach-dung">Cách sử dụng</a></div><div class="checks"><span>✓ Không cần đăng nhập</span><span>✓ Xem trên mọi thiết bị</span></div></div>'+
    '<div class="hero-art"><div class="album-window"><div class="window-top"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="address">MPX / album</span></div><div class="cover">'+(cover?'<img class="drive-frame" referrerpolicy="no-referrer" alt="Ảnh bìa" src="'+esc(cover.drive.thumb)+'">':art)+'<span class="cover-tag">'+icon('image')+' Album ảnh</span></div><div class="window-caption"><div><div class="caption-label">ALBUM MẪU</div><div class="caption-title">'+esc(first?.title||'Album mẫu MPX')+'</div></div><div class="avatars"><span>M</span><span>P</span><span>X</span></div></div></div><div class="float float-bottom"><span class="bubble">'+icon('heart')+'</span><div><small>Lựa chọn của bạn</small><strong>Đánh dấu ảnh yêu thích</strong></div></div></div></div></section>'+
    '<section class="section" id="album"><div class="wrap"><div class="section-heading"><div class="eyebrow">Album</div><h2>Khám phá album.</h2></div><div class="album-directory">'+albums.map(a=>'<a href="?album='+encodeURIComponent(a.id)+'"><h3>'+esc(a.title)+'</h3><p class="subtle">'+photos(a).length+' ảnh · Mở album '+icon('arrow')+'</p></a>').join('')+'</div>'+(albums.length?'':'<div class="empty">Chưa có album.</div>')+'</div></section>'+
    '<section class="section section-tint" id="cach-dung"><div class="wrap"><div class="section-heading"><div class="eyebrow">Cách sử dụng</div><h2>Xem và chọn ảnh.</h2></div><div class="process-grid">'+[['image','Mở album','Chọn album bạn muốn xem.'],['heart','Đánh dấu','Lưu ảnh yêu thích trên thiết bị.'],['download','Tải ảnh','Mở ảnh trên Drive để tải về.'],['image','Xuất lựa chọn','Tải danh sách tên ảnh và ghi chú.']].map((s,i)=>'<article class="info-card"><span class="step-num">0'+(i+1)+'</span><div class="card-icon">'+icon(s[0])+'</div><h3>'+s[1]+'</h3><p>'+s[2]+'</p></article>').join('')+'</div></div></section></main>'+footer();
}
function save(){try{localStorage.setItem('mpx_pages_'+current.id,JSON.stringify(marks));}catch{}}
function gallery(a){
  current=a;try{marks=JSON.parse(localStorage.getItem('mpx_pages_'+a.id)||'{}')||{};}catch{marks={};}
  draw();
}
let shown=120;
function draw(){
  const list=photos(current), count=list.filter(p=>marks[p.drive.id]).length;
  app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="workspace-head"><div><div class="eyebrow">Album chia sẻ</div><h1 class="page-title">'+esc(current.title)+'</h1><p class="subtle">Ảnh được mở từ Google Drive.</p></div><div class="row"><span class="pill">'+count+' ảnh đã chọn</span><button class="btn btn-primary" data-export '+(count?'':'disabled')+'>'+(String(current.id).startsWith('s_')?'Gửi lựa chọn':'Xuất lựa chọn')+'</button>'+'</div></div>'+
    (list.length?'<div class="gallery">'+list.slice(0,shown).map((p,i)=>'<article class="photo-card"><a target="_blank" rel="noopener" href="'+esc(p.drive.view)+'"><img class="drive-preview" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="'+esc(p.name)+'" src="'+esc(p.drive.thumb)+'"></a><div class="photo-body"><div class="photo-name">'+esc(p.name)+'</div><div class="row"><button class="mini-btn '+(marks[p.drive.id]?'selected':'')+'" data-mark="'+i+'">'+icon('heart')+(marks[p.drive.id]?' Đã chọn':' Chọn')+'</button><a class="mini-btn" target="_blank" rel="noopener" href="'+esc(p.drive.download)+'">'+icon('download')+' Tải trên Drive</a></div>'+(marks[p.drive.id]?'<input class="photo-note" data-note="'+p.drive.id+'" placeholder="Ghi chú" maxlength="500" value="'+esc(marks[p.drive.id].note||'')+'">':'')+'</div></article>').join('')+'</div>'+(list.length>shown?'<p style="text-align:center"><button class="btn btn-primary" data-more>Xem thêm (còn '+(list.length-shown)+' ảnh)</button></p>':''):'<div class="empty">Album chưa có liên kết ảnh.</div>')+'</div></main>'+footer();
}
// Bảng xuất: điện thoại và trình duyệt trong Zalo/Messenger hay chặn tải file
function showExport(text){
  const d=document.createElement('div');
  d.style.cssText='position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px';
  d.innerHTML='<div class="panel" role="dialog" aria-label="Ảnh đã chọn" style="width:100%;max-width:520px;display:grid;gap:10px;background:#fff;color:#18151b">'+
    '<strong>Ảnh đã chọn</strong><textarea readonly rows="10" style="width:100%;font-size:16px"></textarea>'+
    '<button class="btn btn-primary" data-x="copy">Sao chép</button>'+
    (navigator.share?'<button class="mini-btn" data-x="share">Chia sẻ (Zalo, Messenger…)</button>':'')+
    '<button class="mini-btn" data-x="save">Tải file .txt</button><button class="mini-btn" data-x="close">Đóng</button></div>';
  const area=d.querySelector('textarea');area.value=text;
  d.onclick=async e=>{
    const b=e.target.closest('[data-x]');if(!b)return;
    const x=b.dataset.x;
    if(x==='close')d.remove();
    if(x==='copy'){
      area.select();area.setSelectionRange(0,text.length);
      let ok=false;
      try{await navigator.clipboard.writeText(text);ok=true;}catch{ok=document.execCommand('copy');}
      b.textContent=ok?'Đã sao chép':'Hãy nhấn giữ vào ô trên để chép';
    }
    if(x==='share')try{await navigator.share({text});}catch{}
    if(x==='save'){
      const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;a.download='MPX-lua-chon.txt';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
  };
  document.body.append(d);
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-more]')){shown+=120;draw();return;}
  const b=e.target.closest('[data-mark],[data-export]');if(!b||!current)return;
  if(b.hasAttribute('data-mark')){
    const id=photos(current)[Number(b.dataset.mark)].drive.id;
    if(marks[id])delete marks[id];else marks[id]={note:''};
    save();draw();
  } else {
    const lines=photos(current).filter(p=>marks[p.drive.id]).map(p=>p.name+(marks[p.drive.id].note?' — '+marks[p.drive.id].note:''));
    const text=lines.join('\n');
    if(String(current.id).startsWith('s_'))sendSelection(text);else showExport(text);
  }
});
document.addEventListener('input',e=>{if(e.target.matches('[data-note]')&&marks[e.target.dataset.note]){marks[e.target.dataset.note].note=e.target.value;save();}});
(async()=>{
  const q=new URLSearchParams(location.search);
  if(q.has('tao'))return createPage();
  if(q.has('s'))return sharedPage(q.get('s'));
  try{
    const r=await fetch('./albums.json');if(!r.ok)throw new Error();
    albums=(await r.json()).albums||[];
    const id=new URLSearchParams(location.search).get('album'),a=albums.find(x=>x.id===id);
    if(id&&a)gallery(a);else home();
  }catch{app.innerHTML=header()+'<main class="workspace"><div class="wrap"><div class="empty">Không đọc được danh sách album.</div></div></main>'+footer();}
})();
