const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const folderType = 'application/vnd.google-apps.folder';

function parseDriveLink(input) {
  let url;
  try { url = new URL(String(input).trim()); } catch { throw new Error('Liên kết Google Drive không hợp lệ.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') throw new Error('Hãy dùng liên kết https://drive.google.com.');
  const match = url.pathname.match(/\/(?:folders|file\/d)\/([A-Za-z0-9_-]+)/);
  const id = match?.[1] || url.searchParams.get('id');
  const resourceKey = url.searchParams.get('resourcekey') || '';
  if (!id || !/^[A-Za-z0-9_-]{10,200}$/.test(id) || (resourceKey && !/^[A-Za-z0-9_-]{1,200}$/.test(resourceKey))) {
    throw new Error('Không tìm thấy mã file hoặc thư mục Drive trong liên kết.');
  }
  return { id, resourceKey };
}
async function driveRequest(endpoint, params, key, resource, fetcher) {
  const url = new URL('https://www.googleapis.com/drive/v3/' + endpoint);
  for (const [k,v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  url.searchParams.set('key', key);
  const headers = resource?.resourceKey ? {'X-Goog-Drive-Resource-Keys': resource.id + '/' + resource.resourceKey} : {};
  let response;
  try { response = await fetcher(url, {headers, signal:AbortSignal.timeout(30000)}); }
  catch { throw new Error('Không kết nối được Google Drive.'); }
  if (!response.ok) throw new Error('Drive từ chối yêu cầu (' + response.status + '). Kiểm tra liên kết công khai và cấu hình API.');
  return response;
}
async function listDriveImages(link, key, fetcher = fetch) {
  if (!key) throw new Error('Máy chủ chưa cấu hình MPX_DRIVE_API_KEY. Xem hướng dẫn README.');
  const resource = parseDriveLink(link);
  const fields = 'id,name,mimeType,size,resourceKey,capabilities(canDownload)';
  const meta = await (await driveRequest('files/' + resource.id, {fields, supportsAllDrives:'true'}, key, resource, fetcher)).json();
  if (meta.mimeType !== folderType) {
    if (!imageTypes.has(meta.mimeType)) throw new Error('Liên kết phải trỏ đến ảnh JPG, PNG, WebP hoặc thư mục.');
    return {files:[{...meta,resourceKey:meta.resourceKey || resource.resourceKey}], truncated:false};
  }
  let files = [], pageToken = '', truncated = false;
  do {
    const q = "'" + resource.id + "' in parents and trashed = false and (" +
      [...imageTypes].map(t => "mimeType = '" + t + "'").join(' or ') + ')';
    const result = await (await driveRequest('files', {
      q, fields:'nextPageToken,files(' + fields + ')', pageSize:'100',
      pageToken, supportsAllDrives:'true', includeItemsFromAllDrives:'true'
    }, key, resource, fetcher)).json();
    files.push(...(result.files || []));
    pageToken = result.nextPageToken || '';
    if (files.length >= 500) { truncated = files.length > 500 || !!pageToken; files = files.slice(0,500); break; }
  } while (pageToken);
  return {files,truncated};
}
async function downloadDriveImage(file, key, fetcher = fetch) {
  if (!imageTypes.has(file.mimeType) || file.capabilities?.canDownload === false || Number(file.size || 0) > 8 * 1024 * 1024) {
    throw new Error('Ảnh không tải được hoặc lớn hơn 8 MB.');
  }
  const response = await driveRequest('files/' + file.id, {alt:'media',supportsAllDrives:'true'}, key, file, fetcher);
  const chunks = []; let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > 8 * 1024 * 1024) throw new Error('Ảnh lớn hơn 8 MB.');
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
async function streamDriveImage(file, key, fetcher = fetch) {
  if (!key || !imageTypes.has(file.mimeType) || file.capabilities?.canDownload === false) {
    throw new Error('Ảnh Drive không khả dụng.');
  }
  return driveRequest('files/' + file.id, {alt:'media',supportsAllDrives:'true'}, key,
    {id:file.id,resourceKey:file.resourceKey}, fetcher);
}
module.exports = {parseDriveLink,listDriveImages,downloadDriveImage,streamDriveImage};
