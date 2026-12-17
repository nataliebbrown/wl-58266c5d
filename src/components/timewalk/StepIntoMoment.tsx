import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Footprints } from 'lucide-react';
import { findMoment, type MomentLink } from '@/lib/timewalk/moments';

/**
 * "Step into this moment": when a chapter (or a place) has a scene in TimeWalk, a link straight into
 * the era walk, on that scene. Renders nothing when there isn't one.
 */
export function StepIntoMoment({ book, chapter, placeId, className = '', style, label = 'Step into this moment' }: { book?: string; chapter?: number; placeId?: string; className?: string; style?: React.CSSProperties; label?: string }) {
  const navigate = useNavigate();
  const [moment, setMoment] = useState<MomentLink | null>(null);
  useEffect(() => {
    let live = true;
    setMoment(null);
    if (!placeId && (!book || !chapter)) return;
    findMoment(book ?? '', chapter ?? 0, placeId).then(m => live && setMoment(m));
    return () => {
      live = false;
    };
  }, [book, chapter, placeId]);
  if (!moment) return null;
  return (
    <button
      type="button"
      onClick={() => navigate('/timewalk', { state: { moment: { eraId: moment.eraId, stepKey: moment.stepKey } } })}
      title={`TimeWalk: ${moment.title}`}
      className={`inline-flex items-center gap-1.5 ${className}`}
      style={style}
    >
      <Footprints className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
