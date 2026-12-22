// iOS / Android : Chart.js dans une WebView. La bibliothèque est embarquée dans
// l'application (chartJsSource.js) : aucun accès réseau n'est nécessaire.
// En cas d'échec, les valeurs sont affichées sous forme de tableau.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import chartJsSource from './chartJsSource';
import ChartTable from './ChartTable';
import { buildChartHtml } from './chartHtml';

export default function ChartCanvas({ config, height = 220, accessibilityLabel }) {
  const [failed, setFailed] = useState(false);
  const html = useMemo(() => buildChartHtml(chartJsSource, config), [config]);

  // De nouvelles données méritent un nouvel essai.
  useEffect(() => setFailed(false), [html]);

  if (failed) return <ChartTable config={config} />;

  return (
    <View style={{ height, width: '100%' }} accessible accessibilityLabel={accessibilityLabel}>
      <WebView
        source={{ html }}
        originWhitelist={['about:*']}
        style={{ backgroundColor: 'transparent' }}
        scrollEnabled={false}
        overScrollMode="never"
        onMessage={(e) => e.nativeEvent.data === 'chart-error' && setFailed(true)}
        onError={() => setFailed(true)}
        onRenderProcessGone={() => setFailed(true)}
        onContentProcessDidTerminate={() => setFailed(true)}
      />
    </View>
  );
}
