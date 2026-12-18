import { Heart } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CrisisResources, NearToTheBrokenhearted } from '@/components/safety/CrisisResources';

interface CrisisModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  level: 'low' | 'medium' | 'high';
  /** About abuse or being unsafe with someone: abuse support is offered too */
  abuse?: boolean;
}

export function CrisisModal({ open, onOpenChange, level, abuse = false }: CrisisModalProps) {
  const isHighLevel = level === 'high';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Heart className="h-6 w-6 text-primary" />
            </div>
            <DialogTitle className="text-xl">{isHighLevel ? 'I’m concerned about you' : 'You’re not alone'}</DialogTitle>
          </div>
          <DialogDescription className="font-spiritual text-base leading-relaxed">
            {isHighLevel
              ? 'It sounds like you’re going through something very painful right now. Please reach out to someone who can be with you in this. You don’t have to carry it alone.'
              : abuse
                ? 'What you’re describing matters, and no one deserves to be hurt. You don’t have to face this alone, and there are people who can help you stay safe.'
                : 'It sounds like you’re carrying something heavy right now. You don’t have to carry it alone.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <CrisisResources abuse={abuse} />
          <div className="rounded-lg bg-muted/50 p-4">
            <NearToTheBrokenhearted />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
