// Web : la même scène 3D dans une iframe isolée.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import html from './sceneHtml';

export default function Body3DViewer({ state, onSelect, onError, height }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const focused = useIsFocused();

  const push = useCallback(() => {
    ref.current?.contentWindow?.postMessage({ source: 'mizane-app', state: { ...state, paused: !focused } }, '*');
  }, [state, focused]);

  useEffect(() => {
    const listener = (event) => {
      if (event.source !== ref.current?.contentWindow) return;
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg.type === 'ready') setReady(true);
      if (msg.type === 'select') onSelect(msg.zone);
      if (msg.type === 'error') onError();
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onSelect, onError]);

  useEffect(() => { if (ready) push(); }, [ready, push]);

  return (
    <iframe
      ref={ref}
      title="Corps humain en 3D"
      srcDoc={html}
      sandbox="allow-scripts"
      style={{ width: '100%', height, border: 0, borderRadius: 10, background: '#0a120f' }}
    />
  );
}
