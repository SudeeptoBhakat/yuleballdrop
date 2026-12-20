import { useEffect, useMemo, useState } from 'react';
import { getCountdown } from '@/lib/format';

export function useCountdown(targetIso: string | null | undefined, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    if (!targetIso) return;
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [targetIso, intervalMs]);

  return useMemo(
    () => (targetIso ? getCountdown(targetIso, now) : null),
    [targetIso, now],
  );
}
