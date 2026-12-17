import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, Minus, Plus, X } from 'lucide-react';
import { useDarkMode } from '@/components/layout/DarkModeContext';

type Box = { x: number; y: number; w: number; h: number };

const read = (key: string): Box | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};
const write = (key: string, b: Box) => {
  try {
    localStorage.setItem(key, JSON.stringify(b));
  } catch {
    /* it just isn't kept */
  }
};
/** Keep it on screen (at least its header) */
const fit = (b: Box): Box => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(Math.max(b.w, 280), vw - 16);
  const h = Math.min(Math.max(b.h, 200), vh - 16);
  return { w, h, x: Math.min(Math.max(8, b.x), vw - w - 8), y: Math.min(Math.max(8, b.y), vh - 52) };
};

/**
 * A small window that floats above the page: drag it by its header, resize it from the corner,
 * fold it down to its header. Where it was left is remembered (per `storageKey`).
 */
export function FloatingWindow({ storageKey, title, subtitle, icon, onClose, children, footer }: { storageKey: string; title: string; subtitle?: string; icon?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const [box, setBox] = useState<Box>(() => fit(read(storageKey) ?? { w: 380, h: 440, x: window.innerWidth - 380 - 32, y: window.innerHeight - 440 - 32 }));
  const [folded, setFolded] = useState(false);
  // Rendered outside the page (so it floats over everything), so it carries the theme itself
  const dark = useDarkMode();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => write(storageKey, box), [storageKey, box]);
  useEffect(() => {
    const onResize = () => setBox(b => fit(b));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  // Resizing from the corner (the browser's own handle): keep the size
  useEffect(() => {
    const el = panel.current;
    if (!el || folded) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setBox(b => (Math.abs(b.w - r.width) > 1 || Math.abs(b.h - r.height) > 1 ? fit({ ...b, w: r.width, h: r.height }) : b));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [folded]);

  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-label={title}
      className={`${dark ? 'dark' : ''} fixed z-[70] flex flex-col overflow-hidden rounded-2xl border border-foreground/10 bg-background text-foreground shadow-2xl ring-1 ring-black/5 font-sans animate-in fade-in zoom-in-95 duration-200`}
      style={{ left: box.x, top: box.y, width: box.w, height: folded ? 'auto' : box.h, resize: folded ? 'none' : 'both', minWidth: 280, minHeight: folded ? 0 : 200, maxWidth: 'calc(100vw - 16px)', maxHeight: 'calc(100vh - 16px)' }}
    >
      <div
        className="flex shrink-0 cursor-grab touch-none select-none items-center gap-2 border-b border-foreground/[0.08] px-3 py-2 active:cursor-grabbing"
        onPointerDown={e => {
          if ((e.target as HTMLElement).closest('button')) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { dx: e.clientX - box.x, dy: e.clientY - box.y };
        }}
        onPointerMove={e => drag.current && setBox(b => fit({ ...b, x: e.clientX - drag.current!.dx, y: e.clientY - drag.current!.dy }))}
        onPointerUp={() => (drag.current = null)}
        onDoubleClick={() => setFolded(f => !f)}
      >
        <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
        {icon}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-foreground/85">{title}</p>
          {subtitle && <p className="truncate text-[11px] text-foreground/45">{subtitle}</p>}
        </div>
        <button type="button" onClick={() => setFolded(f => !f)} aria-label={folded ? 'Expand' : 'Minimize'} title={folded ? 'Expand' : 'Minimize'} className="flex size-7 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.06] hover:text-foreground">
          {folded ? <Plus className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
        </button>
        <button type="button" onClick={onClose} aria-label="Close" title="Close" className="flex size-7 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.06] hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {!folded && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="shrink-0 border-t border-foreground/[0.08] px-3 py-2">{footer}</div>}
        </>
      )}
    </div>,
    document.body
  );
}
