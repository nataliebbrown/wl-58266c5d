import { useEffect, useRef, useState } from 'react';
import { getSky, milkyWayAt, starColor, starsAt, type SkyMoment } from '@/lib/timewalk/sky';

/**
 * The real night sky over a place, for a night in the scene's year: the stars precessed back to
 * that year and set in the sky for that latitude and hour, with the Milky Way's glow and a dark
 * line of hills. Drawn once on a canvas (a slow drift is a CSS move, so it's smooth and cheap).
 */
export function NightSky({ moment, facing = 180, className = '' }: { moment: SkyMoment; /** Azimuth at the centre of the view (180 = south) */ facing?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const twinkle = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    let timer = 0;
    getSky().then(sky => {
      const canvas = ref.current;
      const tw = twinkle.current;
      if (!live || !sky || !canvas || !tw) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas, tw]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d')!;
      ctx.scale(dpr, dpr);
      const horizon = h * 0.82;
      const fov = Math.max(110, Math.min(170, (w / h) * 85));
      const x = (az: number) => w / 2 + ((((az - facing + 540) % 360) - 180) / fov) * w;
      const y = (alt: number) => horizon - (Math.max(-2, alt) / 88) * horizon;

      // Night: deep blue at the horizon, nearly black overhead
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#02040a');
      g.addColorStop(0.7, '#060c1a');
      g.addColorStop(1, '#0f1a2c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // The Milky Way's glow (brighter levels drawn over fainter)
      ctx.save();
      ctx.filter = 'blur(10px)';
      for (const { level, ring } of milkyWayAt(sky, moment).sort((a, b) => a.level - b.level)) {
        if (ring.every(([alt]) => alt < 0)) continue;
        ctx.beginPath();
        let prevX: number | null = null;
        ring.forEach(([alt, az], i) => {
          const px = x(az);
          const py = y(alt);
          // Don't draw across the seam behind the viewer
          if (i === 0 || (prevX !== null && Math.abs(px - prevX) > w * 0.5)) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          prevX = px;
        });
        ctx.closePath();
        ctx.fillStyle = `rgba(205, 215, 240, ${0.03 + level * 0.022})`;
        ctx.fill();
      }
      ctx.restore();

      // The stars
      const stars = starsAt(sky, moment).filter(s => s.alt > 0);
      for (const s of stars) {
        const px = x(s.az);
        if (px < -5 || px > w + 5) continue;
        const py = y(s.alt);
        const r = Math.max(0.45, 2.9 - s.mag * 0.42);
        // Near the horizon the air dims them
        const air = Math.min(1, 0.35 + s.alt / 25);
        ctx.globalAlpha = Math.min(1, (1.4 - s.mag * 0.13) * air);
        ctx.fillStyle = starColor(s.bv);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        if (s.mag < 1.2) {
          ctx.globalAlpha = 0.18 * air;
          ctx.beginPath();
          ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // A line of dark hills (shaped from the place, so each place's skyline is its own)
      const seed = moment.lng * 13.7 + moment.lat * 7.1;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let px = 0; px <= w; px += 6) {
        const t = px / w;
        const hill = Math.sin(t * 5.3 + seed) * 14 + Math.sin(t * 11.7 + seed * 1.7) * 7 + Math.sin(t * 23 + seed * 0.3) * 3;
        ctx.lineTo(px, horizon - 10 + hill);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = '#030406';
      ctx.fill();
      setReady(true);

      // A gentle twinkle on the brightest stars
      const bright = stars.filter(s => s.mag < 2.2 && s.alt > 8).slice(0, 60);
      const tctx = tw.getContext('2d')!;
      tctx.scale(dpr, dpr);
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const tick = () => {
        tctx.clearRect(0, 0, w, h);
        for (const s of bright) {
          const a = Math.random() * 0.35;
          if (a < 0.18) continue;
          tctx.globalAlpha = a;
          tctx.fillStyle = starColor(s.bv);
          tctx.beginPath();
          tctx.arc(x(s.az), y(s.alt), Math.max(0.6, 2.6 - s.mag * 0.36), 0, Math.PI * 2);
          tctx.fill();
        }
        timer = window.setTimeout(tick, 140);
      };
      if (!reduced) tick();
    });
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [moment.year, moment.month, moment.day, moment.localHour, moment.lat, moment.lng, facing]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`absolute inset-0 overflow-hidden bg-[#02040a] ${className}`}>
      <div className={`absolute -inset-[3%] transition-opacity duration-[2000ms] ${ready ? 'opacity-100' : 'opacity-0'}`} style={{ animation: 'tw-sky-drift 90s linear infinite alternate' }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" />
        <canvas ref={twinkle} className="absolute inset-0 h-full w-full" />
      </div>
      <style>{`@keyframes tw-sky-drift { from { transform: translate3d(0,0,0) } to { transform: translate3d(-2%, 0.6%, 0) } } @media (prefers-reduced-motion: reduce) { .tw-sky-drift { animation: none } }`}</style>
    </div>
  );
}
