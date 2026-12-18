// ============ The one crisis pop-up, for every conversation with Sophia ============

import { useEffect, useState } from 'react';
import { CrisisModal } from '@/components/chat/CrisisModal';
import type { CrisisResult } from '@/lib/crisisDetection';
import { CRISIS_EVENT } from '@/lib/safety/crisisEvents';

export function CrisisHost() {
  const [result, setResult] = useState<CrisisResult | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = (e: Event) => {
      setResult((e as CustomEvent<CrisisResult>).detail);
      setOpen(true);
    };
    window.addEventListener(CRISIS_EVENT, on);
    return () => window.removeEventListener(CRISIS_EVENT, on);
  }, []);
  if (!result || result.level === 'none') return null;
  return <CrisisModal open={open} onOpenChange={setOpen} level={result.level} abuse={result.abuse} />;
}
