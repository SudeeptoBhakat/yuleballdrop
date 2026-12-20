export interface DrawParticipant {
  id: string;
  email: string;
}

export interface DrawRestriction {
  giverEmail: string;
  receiverEmail: string;
}

export type AssignmentMap = Record<string, string>;

export type RandomSource = () => number;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function shuffle<T>(items: T[], random: RandomSource): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fair Secret Santa draw. Every participant gives exactly one gift and receives
 * exactly one gift, nobody draws themselves, and no forbidden pair is created.
 *
 * Strategy:
 *  1. Rejection sampling of shuffled permutations — fast and uniform for
 *     typical circles with few restrictions.
 *  2. Randomized backtracking for tightly restricted circles.
 *
 * Returns a map of giverId -> receiverId, or null when no valid draw exists.
 */
export function drawNames(
  participants: DrawParticipant[],
  restrictions: DrawRestriction[] = [],
  random: RandomSource = Math.random,
  maxRejectionAttempts = 600,
): AssignmentMap | null {
  const n = participants.length;
  if (n < 2) return null;
  if (participants.some((p) => !p.email.trim())) return null;

  const forbidden = new Set(
    restrictions.map((r) => `${normalizeEmail(r.giverEmail)}=>${normalizeEmail(r.receiverEmail)}`),
  );

  const isAllowed = (giver: DrawParticipant, receiver: DrawParticipant) =>
    giver.id !== receiver.id &&
    normalizeEmail(giver.email) !== normalizeEmail(receiver.email) &&
    !forbidden.has(`${normalizeEmail(giver.email)}=>${normalizeEmail(receiver.email)}`);

  // Fast path: rejection sampling over full permutations.
  for (let attempt = 0; attempt < maxRejectionAttempts; attempt += 1) {
    const receivers = shuffle(participants, random);
    if (participants.every((giver, index) => isAllowed(giver, receivers[index]))) {
      const result: AssignmentMap = {};
      participants.forEach((giver, index) => {
        result[giver.id] = receivers[index].id;
      });
      return result;
    }
  }

  // Slow path: constraint-guided backtracking.
  const candidates = new Map<string, DrawParticipant[]>();
  for (const giver of participants) {
    const options = shuffle(
      participants.filter((receiver) => isAllowed(giver, receiver)),
      random,
    );
    if (options.length === 0) return null;
    candidates.set(giver.id, options);
  }

  const givers = shuffle(participants, random).sort(
    (a, b) => (candidates.get(a.id)?.length ?? 0) - (candidates.get(b.id)?.length ?? 0),
  );

  const usedReceivers = new Set<string>();
  const result: AssignmentMap = {};
  let steps = 0;
  const maxSteps = 250_000;

  const solve = (index: number): boolean => {
    if (index === givers.length) return true;
    steps += 1;
    if (steps > maxSteps) return false;
    const giver = givers[index];
    const options = candidates.get(giver.id) ?? [];
    for (const receiver of options) {
      if (usedReceivers.has(receiver.id)) continue;
      usedReceivers.add(receiver.id);
      result[giver.id] = receiver.id;
      if (solve(index + 1)) return true;
      usedReceivers.delete(receiver.id);
      delete result[giver.id];
    }
    return false;
  };

  return solve(0) ? result : null;
}

/** Checks a mapping for completeness, self-draws, and restricted pairs. */
export function isValidAssignmentMap(
  participants: DrawParticipant[],
  restrictions: DrawRestriction[],
  mapping: AssignmentMap,
): boolean {
  if (participants.length < 2) return false;
  const byId = new Map(participants.map((p) => [p.id, p]));
  const forbidden = new Set(
    restrictions.map((r) => `${normalizeEmail(r.giverEmail)}=>${normalizeEmail(r.receiverEmail)}`),
  );
  const receivers = new Set<string>();
  for (const giver of participants) {
    const receiverId = mapping[giver.id];
    if (!receiverId) return false;
    const receiver = byId.get(receiverId);
    if (!receiver) return false;
    if (receiver.id === giver.id) return false;
    if (normalizeEmail(receiver.email) === normalizeEmail(giver.email)) return false;
    if (forbidden.has(`${normalizeEmail(giver.email)}=>${normalizeEmail(receiver.email)}`)) return false;
    if (receivers.has(receiverId)) return false;
    receivers.add(receiverId);
  }
  return receivers.size === participants.length;
}
