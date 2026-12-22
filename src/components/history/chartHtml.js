// Page HTML autonome affichée par la WebView.
// « < » est échappé pour qu'aucune donnée ne puisse fermer la balise <script>.
export function buildChartHtml(librarySource, config) {
  const json = JSON.stringify(config).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>html,body{margin:0;padding:0;height:100%;background:transparent;overflow:hidden}#wrap{position:relative;width:100%;height:100%}</style>
</head>
<body>
<div id="wrap"><canvas id="c"></canvas></div>
<script>${librarySource.replace(/<\/script/gi, '<\\/script')}</script>
<script>
try {
  // Masque dans l'infobulle les séries sans valeur ce jour-là.
  Chart.defaults.plugins.tooltip.filter = function (item) { return item.raw != null; };
  new Chart(document.getElementById('c'), ${json});
} catch (e) {
  window.ReactNativeWebView && window.ReactNativeWebView.postMessage('chart-error');
}
</script>
</body>
</html>`;
}
