// Cross-platform version of fetch_ini.sh (works on Windows without bash/WSL).
// Copies the reference .ini files from the TIPTOP repository (tiptop/perfTest)
// into static/configs, then regenerates src/configPresets.json.
// Site-only files already in static/configs (e.g. GNAO_LTAO.ini, HARMONI_MCAO.ini)
// are kept: files are added or overwritten, never deleted.
const {execSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO_URL = 'https://github.com/astro-tiptop/TIPTOP';
const BRANCH = 'main';
const INI_PATH = 'tiptop/perfTest';
const ROOT = path.resolve(__dirname, '..');
const DEST_DIR = path.join(ROOT, 'static', 'configs');
const TMP_DIR = path.join(ROOT, 'tmp_ini_repo');

const run = (cmd, cwd = TMP_DIR) => execSync(cmd, {cwd, stdio: 'inherit'});

try {
  console.log('=== Removing the old temporary folder ===');
  fs.rmSync(TMP_DIR, {recursive: true, force: true});

  console.log('=== Sparse checkout of', REPO_URL, INI_PATH, '===');
  fs.mkdirSync(TMP_DIR, {recursive: true});
  run('git init');
  run(`git remote add origin ${REPO_URL}`);
  run('git config core.sparseCheckout true');
  fs.writeFileSync(path.join(TMP_DIR, '.git', 'info', 'sparse-checkout'), `${INI_PATH}/*\n`);
  run(`git pull --depth 1 origin ${BRANCH}`);

  console.log('=== Copying the .ini files into static/configs ===');
  const src = path.join(TMP_DIR, ...INI_PATH.split('/'));
  fs.mkdirSync(DEST_DIR, {recursive: true});
  const files = fs.readdirSync(src).filter((f) => f.endsWith('.ini'));
  for (const f of files) fs.copyFileSync(path.join(src, f), path.join(DEST_DIR, f));
  console.log(`${files.length} .ini files updated.`);
} finally {
  fs.rmSync(TMP_DIR, {recursive: true, force: true});
}

console.log('=== Converting the .ini files to JSON ===');
require('./parsePresets.js');
