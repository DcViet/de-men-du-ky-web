// Máy chủ tĩnh tối giản để xem thử: node tools/serve.js [cổng]
const http = require('http');
const fs = require('fs');
const path = require('path');
const models = require('./models.js');

const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || 8123);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  // Thả tệp .glb vào assets/models rồi tải lại trang là thấy: manifest được quét lại mỗi lần hỏi.
  if (file === models.file) models.scan();
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Không thấy ' + rel); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, () => console.log('http://localhost:' + port));
