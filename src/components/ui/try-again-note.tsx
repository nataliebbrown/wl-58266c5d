// A friendly "that didn't work" with a Try again button (for Sophia's tools when a request fails)

import { RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export function TryAgainNote({ message, onRetry, className, tone = 'default' }: { message: string; onRetry: () => void; className?: string; tone?: 'default' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <div role="alert" className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 py-3', className)}>
      <p className={cn('min-w-0 flex-1 text-sm leading-relaxed', dark ? 'text-[#f3e7d3]/70' : 'text-foreground/65')}>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={cn(
          'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
          dark ? 'border-white/25 text-[#f3e7d3] hover:bg-white/10' : 'border-foreground/25 text-foreground hover:bg-foreground/[0.06]'
        )}
      >
        <RotateCw className="size-3.5" aria-hidden /> Try again
      </button>
    </div>
  );
}
