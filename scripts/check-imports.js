const fs = require('fs');
const path = require('path');
const { builtinModules } = require('module');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const deps = new Set(Object.keys(pkg.dependencies || {}));
const devDeps = new Set(Object.keys(pkg.devDependencies || {}));
const builtins = new Set(builtinModules.flatMap((m) => [m, 'node:' + m]));

// Add any Expo-provided transitive package here if needed (e.g. '@expo/vector-icons').
const allowTransitive = new Set([]);

// Skip generated vendor source bundles.
const skipFiles = new Set([
  'src/components/history/chartJsSource.js',
  'src/components/today/body3d/sceneSource.js',
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function getPkgName(spec) {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('http')) return null;
  if (/[^a-zA-Z0-9@/._-]/.test(spec)) return null;
  if (builtins.has(spec)) return null;
  if (spec.startsWith('@')) {
    const parts = spec.split('/');
    return parts.length >= 2 ? parts[0] + '/' + parts[1] : spec;
  }
  return spec.split('/')[0];
}

const files = walk('src');
for (const entry of ['App.js', 'App.tsx', 'index.js', 'index.ts']) {
  if (fs.existsSync(entry)) files.push(entry);
}

const importPatterns = [
  /^\s*import\s+['"]([^'"]+)['"]/gm,
  /^\s*import\b[^;]*?\bfrom\s+['"]([^'"]+)['"]/gm,
  /^\s*export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]([^'"]+)['"]/gm,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

const missing = [];
const devOnly = [];

for (const file of files) {
  const norm = file.replace(/\\/g, '/');
  if (skipFiles.has(norm)) continue;
  const raw = fs.readFileSync(file, 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

  for (const re of importPatterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      const name = getPkgName(m[1]);
      if (!name || deps.has(name) || allowTransitive.has(name)) continue;
      if (devDeps.has(name)) devOnly.push(norm + ' -> ' + name);
      else missing.push(norm + ' -> ' + name);
    }
  }
}

if (devOnly.length) {
  console.warn('WARNING: imported in app code but listed only in devDependencies:\n  ' + [...new Set(devOnly)].join('\n  '));
}
if (missing.length) {
  console.error('ERROR: imported in app code but missing from package.json dependencies:\n  ' + [...new Set(missing)].join('\n  '));
  process.exit(1);
}
console.log('OK: all runtime imports are declared in package.json dependencies.');