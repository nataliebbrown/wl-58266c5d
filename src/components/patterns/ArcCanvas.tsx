import { useEffect, useRef } from 'react';

export interface ArcGeom {
  /** Left and right ends on the line, and the half-ellipse's radii (all in viewBox units) */
  x1: number;
  rx: number;
  ry: number;
}

/**
 * Thousands of arcs drawn on one canvas (one image), instead of thousands of SVG paths.
 * Thousands of SVG paths, each animated or on their own layer, flickered and could render as
 * a black block on some graphics cards; a canvas is drawn once and simply shown.
 *
 * Coordinates are in viewBox units (W × H, arcs standing on y = base), scaled to the element's width.
 * Color comes from the element's CSS color (e.g. text-foreground).
 */
export function ArcCanvas({
  arcs,
  W,
  H,
  base,
  styleFor,
  reveal = 1,
  className = '',
  redrawKey,
}: {
  arcs: ArcGeom[];
  W: number;
  H: number;
  base: number;
  /** Opacity and width for each arc (and an optional color override) */
  styleFor: (i: number) => { alpha: number; width: number; color?: string };
  /** 0..1: arcs appear left to right up to this point of the line (for a sweep-in) */
  reveal?: number;
  className?: string;
  /** Anything that changes how arcs are styled (selection, what's read…) */
  redrawKey?: string | number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const styleRef = useRef(styleFor);
  styleRef.current = styleFor;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const cssW = canvas.clientWidth;
      if (!cssW) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssH = (cssW * H) / W;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = (cssW / W) * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const ink = getComputedStyle(canvas).color;
      const edge = reveal * W;
      for (let i = 0; i < arcs.length; i++) {
        const a = arcs[i];
        if (a.x1 > edge) continue;
        // Arcs near the sweep's edge fade in rather than pop
        const fade = reveal >= 1 ? 1 : Math.min(1, (edge - a.x1) / (W * 0.12));
        const st = styleRef.current(i);
        if (st.alpha <= 0) continue;
        ctx.globalAlpha = Math.min(1, st.alpha * fade);
        ctx.strokeStyle = st.color ?? ink;
        ctx.lineWidth = st.width * s;
        ctx.beginPath();
        ctx.ellipse((a.x1 + a.rx) * s, base * s, Math.max(a.rx, 0.01) * s, Math.max(a.ry, 0.01) * s, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [arcs, W, H, base, reveal, redrawKey]);

  return <canvas ref={ref} className={`block w-full ${className}`} style={{ aspectRatio: `${W} / ${H}` }} aria-hidden />;
}
