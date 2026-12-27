const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const docs = path.join(root, 'docs');
const assets = path.join(docs, 'assets');
fs.mkdirSync(assets, {recursive:true});
fs.copyFileSync(path.join(root,'public','styles.css'),path.join(docs,'styles.css'));
const fonts = fs.readFileSync(path.join(root,'public','fonts.css'),'utf8').replaceAll('/assets/','./assets/');
fs.writeFileSync(path.join(docs,'fonts.css'),fonts);
for(const name of ['mark.svg','inter-0.woff2','inter-1.woff2','inter-2.woff2']) {
  fs.copyFileSync(path.join(root,'public','assets',name),path.join(assets,name));
}
fs.writeFileSync(path.join(docs,'.nojekyll'),'');
console.log('Đã cập nhật tài nguyên GitHub Pages trong docs/.');
