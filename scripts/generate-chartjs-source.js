// Régénère la copie embarquée de Chart.js utilisée par la WebView (iOS / Android).
// À relancer après une mise à jour de chart.js : npm run chartjs:generate
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pkgDir = path.join(root, 'node_modules', 'chart.js');
const { version } = require(path.join(pkgDir, 'package.json'));
const source = fs
  .readFileSync(path.join(pkgDir, 'dist', 'chart.umd.min.js'), 'utf8')
  .replace(/\n?\/\/# sourceMappingURL=.*$/m, '');

fs.writeFileSync(
  path.join(root, 'src', 'components', 'history', 'chartJsSource.js'),
  `// Fichier généré : Chart.js ${version} (licence MIT). Ne pas modifier à la main.\nexport default ${JSON.stringify(source)};\n`
);
console.log(`chartJsSource.js généré (Chart.js ${version})`);
