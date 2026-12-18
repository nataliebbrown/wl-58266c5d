// A reply that didn't come (an error, too long a wait, or an empty or cut-off answer):
// shown right under their message, with a way to try again.

import { RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReplyFailure } from '@/hooks/useSophiaChat';

export function ReplyFailed({ failure, onRetry, onDark, className }: { failure: ReplyFailure; onRetry: () => void; onDark?: boolean; className?: string }) {
  return (
    <div role="alert" className={cn('mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]', onDark ? 'text-white/75' : 'text-foreground/70', className)} data-testid="reply-failed">
      <span>{failure.message}</span>
      <button
        type="button"
        onClick={onRetry}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
          onDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-foreground/15 text-foreground hover:bg-foreground/5',
        )}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Try again
      </button>
    </div>
  );
}

/** While they wait: a way to stop waiting */
export function StopWaiting({ onCancel, onDark, className }: { onCancel: () => void; onDark?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onCancel}
      className={cn('text-xs underline-offset-2 hover:underline', onDark ? 'text-white/60 hover:text-white' : 'text-foreground/50 hover:text-foreground', className)}
    >
      Stop waiting
    </button>
  );
}
