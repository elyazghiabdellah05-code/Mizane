// iOS / Android : la scène 3D tourne dans une WebView (hors ligne).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useIsFocused } from '@react-navigation/native';
import html from './sceneHtml';

export default function Body3DViewer({ state, onSelect, onError, height }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const focused = useIsFocused();

  const push = useCallback(() => {
    ref.current?.injectJavaScript(`window.__body && window.__body(${JSON.stringify({ ...state, paused: !focused })});true;`);
  }, [state, focused]);

  useEffect(() => { if (ready) push(); }, [ready, push]);

  const onMessage = (event) => {
    let msg;
    try { msg = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'select') onSelect(msg.zone);
    if (msg.type === 'error') onError();
  };

  return (
    <View style={{ height, borderRadius: 10, overflow: 'hidden', backgroundColor: '#0a120f' }}>
      <WebView
        ref={ref}
        source={{ html }}
        originWhitelist={['about:*']}
        style={{ backgroundColor: '#0a120f' }}
        scrollEnabled={false}
        overScrollMode="never"
        onMessage={onMessage}
        onError={onError}
        onRenderProcessGone={onError}
        onContentProcessDidTerminate={onError}
      />
    </View>
  );
}
