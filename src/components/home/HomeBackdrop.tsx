import { useEffect, useRef, useState } from 'react';
import type { HomeTheme } from './homeTheme';

/** How long the old landscape takes to dissolve into the new one */
const FADE_MS = 2500;

interface Layer {
  id: number;
  theme: HomeTheme;
  /** The first layer appears without a fade */
  fade: boolean;
}

const imageUrl = (theme: HomeTheme) => theme.background.backgroundImage.match(/url\("(.+)"\)/)?.[1];

/**
 * The full-screen landscape. When the time of day changes, the new photo is loaded
 * first and then crossfades over the old one, so there's no blank flash.
 */
export function HomeBackdrop({ theme }: { theme: HomeTheme }) {
  const nextId = useRef(1);
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, theme, fade: false }]);
  /** The design that is showing, or on its way in */
  const target = useRef(theme);

  useEffect(() => {
    if (theme === target.current) return;
    target.current = theme;
    let cancelled = false;
    let cleanup: number | undefined;

    const crossfade = () => {
      if (cancelled) return;
      const id = nextId.current++;
      setLayers(current => [...current.slice(-1), { id, theme, fade: true }]);
      // Drop the old layer once the new one is fully in
      cleanup = window.setTimeout(() => setLayers(current => current.filter(l => l.id >= id)), FADE_MS + 100);
    };

    const url = imageUrl(theme);
    if (!url) {
      crossfade();
    } else {
      const img = new Image();
      img.onload = crossfade;
      img.onerror = crossfade;
      img.src = url;
    }
    return () => {
      cancelled = true;
      if (cleanup) window.clearTimeout(cleanup);
    };
  }, [theme]);

  return (
    <div className="absolute inset-0" aria-hidden>
      {layers.map(layer => (
        <div
          key={layer.id}
          className="absolute inset-0"
          style={layer.fade ? { animation: `home-crossfade ${FADE_MS}ms ease-in-out both` } : undefined}
        >
          <div className="absolute inset-0 bg-no-repeat" style={layer.theme.background} />
          {layer.theme.overlay && <div className="absolute inset-0" style={{ backgroundImage: layer.theme.overlay }} />}
        </div>
      ))}
    </div>
  );
}
