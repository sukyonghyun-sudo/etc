// Sends one command file to a running gt_repl.js and prints its result. usage: node gt_run.js <cmdDir> <file.js>
const fs = require('fs'), path = require('path'); const [dir, file] = process.argv.slice(2); const id = 'cmd_' + Date.now() + '_' + path.basename(file, '.js');
fs.copyFileSync(file, path.join(dir, id + '.js')); const out = path.join(dir, id + '.out'); const t0 = Date.now();
(function w() { if (fs.existsSync(out)) { setTimeout(() => console.log(fs.readFileSync(out, 'utf8')), 60); return; } if (Date.now() - t0 > 240000) { console.log('TIMEOUT'); return; } setTimeout(w, 100); })();
