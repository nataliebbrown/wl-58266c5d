import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, MicOff } from 'lucide-react';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

/** The tallest the box grows before it scrolls (px) */
const MAX_HEIGHT = 200;

/** Chat's composer, in the same style as Sophia's on Home: grows as they write, sits in the conversation's column */
export function ChatInput({ onSend, isLoading, disabled, placeholder = 'What’s on your heart?' }: ChatInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { isListening, toggleVoice, hasVoiceSupport } = useVoiceInput(transcript => setValue(transcript));

  // Grow with what they write (up to a point)
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const canSend = !!value.trim() && !isLoading && !disabled;
  const handleSubmit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
  };

  return (
    <div className="mx-auto w-full max-w-[860px] px-4 pb-5 pt-2 md:px-8">
      <div
        className={cn(
          'flex cursor-text items-end gap-3 rounded-[22px] border py-2.5 pl-5 pr-2.5 transition-colors',
          'border-foreground/10 bg-white/80 shadow-[0_2px_12px_rgba(0,0,0,0.05)] focus-within:border-foreground/25',
          'dark:border-white/10 dark:bg-white/[0.06] dark:shadow-none dark:focus-within:border-white/25',
        )}
        onClick={() => inputRef.current?.focus()}
      >
        <label className="sr-only" htmlFor="sophia-chat-main-input">
          Message Sophia
        </label>
        <textarea
          id="sophia-chat-main-input"
          ref={inputRef}
          rows={1}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          className="min-h-9 flex-1 resize-none self-center bg-transparent py-2 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-foreground/40"
          style={{ maxHeight: MAX_HEIGHT }}
        />
        <div className="flex shrink-0 items-center gap-1.5">
          {hasVoiceSupport && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                toggleVoice();
              }}
              disabled={isLoading || disabled}
              aria-label={isListening ? 'Stop voice input' : 'Speak your message'}
              className={cn(
                'flex size-9 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.06] disabled:opacity-40',
                isListening ? 'animate-pulse text-green-500' : 'text-foreground/60 hover:text-foreground',
              )}
            >
              {isListening ? <MicOff className="size-[18px]" /> : <Mic className="size-[18px]" />}
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              handleSubmit();
            }}
            disabled={!canSend}
            aria-label="Send message"
            className="flex size-9 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85 disabled:opacity-25"
          >
            <ArrowUp className="size-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}
