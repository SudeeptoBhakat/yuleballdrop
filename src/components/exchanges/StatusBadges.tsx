import { Crown, LockKeyhole, Sparkles, UserRound } from 'lucide-react';
import type { ExchangeStatus, ParticipantRole } from '@/types';
import { Badge } from '@/components/ui/Badge';

export function ExchangeStatusBadge({ status, isPast = false }: { status: ExchangeStatus; isPast?: boolean }) {
  if (status === 'drawn') {
    return (
      <Badge variant="ice" dot>
        <LockKeyhole className="mr-0.5 h-3 w-3" aria-hidden="true" />
        Names drawn
      </Badge>
    );
  }
  if (isPast) {
    return (
      <Badge variant="muted" dot>
        Closed
      </Badge>
    );
  }
  return (
    <Badge variant="gold" dot>
      <Sparkles className="mr-0.5 h-3 w-3" aria-hidden="true" />
      Gathering guests
    </Badge>
  );
}

export function RoleBadge({ role }: { role: ParticipantRole }) {
  if (role === 'organizer') {
    return (
      <Badge variant="gold">
        <Crown className="mr-0.5 h-3 w-3" aria-hidden="true" />
        Host
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <UserRound className="mr-0.5 h-3 w-3" aria-hidden="true" />
      Guest
    </Badge>
  );
}
