// Compile body3d/scene.js (avec three.js) en un script embarqué dans l'application.
// À relancer après toute modification de la scène : npm run body3d:build
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const { outputFiles } = esbuild.buildSync({
  entryPoints: [path.join(root, 'body3d', 'scene.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  legalComments: 'none',
  write: false,
});

fs.writeFileSync(
  path.join(root, 'src', 'components', 'today', 'body3d', 'sceneSource.js'),
  `// Fichier généré depuis body3d/scene.js (three.js, licence MIT). Ne pas modifier à la main.\nexport default ${JSON.stringify(outputFiles[0].text)};\n`
);
console.log('sceneSource.js généré');
