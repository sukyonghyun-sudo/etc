// Templar pose lab: keeps ONE headless game page open and runs command files dropped into a folder, so a pose can be tried without the 25 s reload.
// No server, no port: commands are plain files. usage: node gt_repl.js <cmdDir>   (then: node gt_run.js <cmdDir> <file.js>;  create <cmdDir>/quit to stop)
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const dir = process.argv[2];
const AF = Object.getPrototypeOf(async function () {}).constructor;
(async () => { const H = await open({ query: process.argv[3] || '?fixed&hq&closeup' }); const { b, p, step, shot } = H; let pageM = 0;
  const inject = async () => { const f = path.join(__dirname, 'gt_page.js'), m = fs.statSync(f).mtimeMs; if (m !== pageM) { pageM = m; await p.evaluate(fs.readFileSync(f, 'utf8')); } };
  fs.writeFileSync(path.join(dir, 'ready'), String(Date.now())); const done = new Set(fs.readdirSync(dir).filter(f => /^cmd_.*\.js$/.test(f)));
  for (;;) { for (const f of fs.readdirSync(dir).filter(f => /^cmd_.*\.js$/.test(f) && !done.has(f)).sort()) { done.add(f); let out;
      try { await inject(); const r = await new AF('H', 'p', 'step', 'shot', 'fs', 'path', 'require', fs.readFileSync(path.join(dir, f), 'utf8'))(H, p, step, shot, fs, path, require); out = typeof r === 'string' ? r : JSON.stringify(r === undefined ? null : r); }
      catch (e) { out = 'ERROR ' + (e.stack || e); } if (H.errs.length) out += '\nPAGE ERRORS: ' + H.errs.splice(0).join(' / '); fs.writeFileSync(path.join(dir, f.replace(/\.js$/, '.out')), out); }
    if (fs.existsSync(path.join(dir, 'quit'))) break; await new Promise(r => setTimeout(r, 120)); }
  await b.close(); })();
