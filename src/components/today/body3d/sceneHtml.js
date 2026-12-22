import source from './sceneSource';

const safe = source.replace(/<\/script/gi, '<\\/script');

export default `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>html,body{margin:0;height:100%;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#173229 0%,#0a120f 75%)}
canvas{display:block;touch-action:pan-y;cursor:grab}</style></head>
<body><script>window.onerror=function(){var m=JSON.stringify({source:'mizane-body',type:'error'});
if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(m);else window.parent.postMessage(m,'*');};</script>
<script>${safe}</script></body></html>`;
