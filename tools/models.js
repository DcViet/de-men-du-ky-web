// Quét assets/models và cập nhật manifest.json: node tools/models.js
// Mỗi tệp .glb/.gltf thành một ô theo tên tệp (men.glb -> ô "men"). Giữ nguyên các chỉnh tay (scale, rotY, y, fit, anims).
const fs = require('fs');
const path = require('path');

const dir = path.resolve(__dirname, '..', 'assets', 'models');
const file = path.join(dir, 'manifest.json');

function scan() {
  let old = {};
  try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* chưa có */ }
  const next = {};
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => /\.(glb|gltf)$/i.test(n)).sort() : [];
  for (const name of names) {
    const slot = path.basename(name, path.extname(name)).toLowerCase();
    if (next[slot]) continue;
    next[slot] = { ...(old[slot] || {}), file: name };
  }
  const text = JSON.stringify(next, null, 2) + '\n';
  let current = '';
  try { current = fs.readFileSync(file, 'utf8'); } catch { /* chưa có */ }
  if (text !== current) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, text);
  }
  return next;
}

module.exports = { scan, file };

if (require.main === module) {
  const m = scan();
  const slots = Object.keys(m);
  console.log(slots.length ? `manifest.json: ${slots.length} model (${slots.join(', ')})` : 'manifest.json: chưa có model nào trong assets/models');
}
