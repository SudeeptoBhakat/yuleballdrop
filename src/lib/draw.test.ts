import { describe, expect, it } from 'vitest';
import {
  drawNames,
  isValidAssignmentMap,
  type DrawParticipant,
  type DrawRestriction,
} from './draw';

function makeParticipants(count: number): DrawParticipant[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    email: `guest${index + 1}@example.com`,
  }));
}

/** Deterministic pseudo-random generator so failures are reproducible. */
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function giverFor(mapping: Record<string, string>, receiverId: string) {
  return Object.entries(mapping).find(([, value]) => value === receiverId)?.[0];
}

describe('drawNames', () => {
  it('needs at least two people', () => {
    expect(drawNames([])).toBeNull();
    expect(drawNames([{ id: 'p1', email: 'a@example.com' }])).toBeNull();
  });

  it('matches two people with each other', () => {
    const people = makeParticipants(2);
    const mapping = drawNames(people);
    expect(mapping).toEqual({ p1: 'p2', p2: 'p1' });
    expect(isValidAssignmentMap(people, [], mapping!)).toBe(true);
  });

  it('produces a valid, complete draw for typical circle sizes', () => {
    for (const size of [3, 4, 5, 6, 8, 12, 20, 30]) {
      for (let seed = 1; seed <= 15; seed += 1) {
        const people = makeParticipants(size);
        const mapping = drawNames(people, [], seededRandom(seed + size * 100));
        expect(mapping, `size ${size} seed ${seed}`).not.toBeNull();
        expect(isValidAssignmentMap(people, [], mapping!)).toBe(true);
        expect(new Set(Object.values(mapping!)).size).toBe(size);
        expect(Object.keys(mapping!)).toHaveLength(size);
      }
    }
  });

  it('never assigns a giver to themselves', () => {
    const people = makeParticipants(5);
    for (let seed = 1; seed <= 30; seed += 1) {
      const mapping = drawNames(people, [], seededRandom(seed))!;
      for (const person of people) {
        expect(mapping[person.id]).not.toBe(person.id);
      }
    }
  });

  it('respects restricted pairs (directionally)', () => {
    const people = makeParticipants(4);
    // p1 cannot draw p2 or p3, so p1 must draw p4.
    const restrictions: DrawRestriction[] = [
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest3@example.com' },
    ];
    for (let seed = 1; seed <= 25; seed += 1) {
      const mapping = drawNames(people, restrictions, seededRandom(seed))!;
      expect(mapping).not.toBeNull();
      expect(mapping.p1).toBe('p4');
      expect(isValidAssignmentMap(people, restrictions, mapping)).toBe(true);
    }
  });

  it('does not treat a one-way restriction as symmetric', () => {
    const people = makeParticipants(3);
    // Only p1 -> p2 is forbidden; p2 -> p1 remains allowed.
    const restrictions: DrawRestriction[] = [
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
    ];
    for (let seed = 1; seed <= 25; seed += 1) {
      const mapping = drawNames(people, restrictions, seededRandom(seed))!;
      expect(mapping).not.toBeNull();
      expect(mapping.p1).not.toBe('p2');
      expect(isValidAssignmentMap(people, restrictions, mapping)).toBe(true);
    }
  });

  it('normalizes email casing and whitespace in restrictions', () => {
    const people = makeParticipants(4);
    const restrictions: DrawRestriction[] = [
      { giverEmail: '  GUEST1@Example.COM ', receiverEmail: 'Guest2@example.com' },
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest3@example.com' },
    ];
    const mapping = drawNames(people, restrictions, seededRandom(7))!;
    expect(mapping.p1).toBe('p4');
    expect(isValidAssignmentMap(people, restrictions, mapping)).toBe(true);
  });

  it('supports mutual restrictions', () => {
    const people = makeParticipants(4);
    const restrictions: DrawRestriction[] = [
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest1@example.com' },
    ];
    for (let seed = 1; seed <= 25; seed += 1) {
      const mapping = drawNames(people, restrictions, seededRandom(seed))!;
      expect(mapping).not.toBeNull();
      expect(mapping.p1).not.toBe('p2');
      expect(mapping.p2).not.toBe('p1');
      expect(isValidAssignmentMap(people, restrictions, mapping)).toBe(true);
    }
  });

  it('returns null when no fair draw exists', () => {
    const three = makeParticipants(3);
    // p1 is barred from everyone else, so p1 has no possible receiver.
    expect(
      drawNames(three, [
        { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
        { giverEmail: 'guest1@example.com', receiverEmail: 'guest3@example.com' },
      ]),
    ).toBeNull();

    // Two people who can each only draw the same third person: no complete matching exists,
    // even though every individual still has at least one allowed receiver.
    const four = makeParticipants(4);
    expect(
      drawNames(four, [
        { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
        { giverEmail: 'guest1@example.com', receiverEmail: 'guest4@example.com' },
        { giverEmail: 'guest2@example.com', receiverEmail: 'guest1@example.com' },
        { giverEmail: 'guest2@example.com', receiverEmail: 'guest4@example.com' },
      ]),
    ).toBeNull();
  });

  it('falls back to backtracking when rejection sampling is exhausted', () => {
    const people = makeParticipants(4);
    const restrictions: DrawRestriction[] = [
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest3@example.com' },
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest3@example.com' },
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest4@example.com' },
      { giverEmail: 'guest3@example.com', receiverEmail: 'guest4@example.com' },
    ];
    // maxRejectionAttempts = 0 forces the solver path.
    for (let seed = 1; seed <= 25; seed += 1) {
      const mapping = drawNames(people, restrictions, seededRandom(seed), 0);
      expect(mapping).not.toBeNull();
      expect(mapping!.p1).toBe('p4');
      expect(isValidAssignmentMap(people, restrictions, mapping!)).toBe(true);
    }
  });

  it('can be solved by backtracking in a tight 6-person puzzle', () => {
    const people = makeParticipants(6);
    const restrictions: DrawRestriction[] = [
      // p1 may only draw p5 or p6
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest2@example.com' },
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest3@example.com' },
      { giverEmail: 'guest1@example.com', receiverEmail: 'guest4@example.com' },
      // p2 may only draw p5 or p6
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest3@example.com' },
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest4@example.com' },
      { giverEmail: 'guest2@example.com', receiverEmail: 'guest1@example.com' },
      // p3 may only draw p1 or p2
      { giverEmail: 'guest3@example.com', receiverEmail: 'guest4@example.com' },
      { giverEmail: 'guest3@example.com', receiverEmail: 'guest5@example.com' },
      { giverEmail: 'guest3@example.com', receiverEmail: 'guest6@example.com' },
    ];
    for (let seed = 1; seed <= 25; seed += 1) {
      const mapping = drawNames(people, restrictions, seededRandom(seed), 0);
      expect(mapping).not.toBeNull();
      expect(['p5', 'p6']).toContain(mapping!.p1);
      expect(['p5', 'p6']).toContain(mapping!.p2);
      expect(['p1', 'p2']).toContain(mapping!.p3);
      expect(isValidAssignmentMap(people, restrictions, mapping!)).toBe(true);
    }
  });

  it('produces different pairings across random draws', () => {
    const people = makeParticipants(6);
    const random = seededRandom(42);
    const seen = new Set<string>();
    for (let index = 0; index < 40; index += 1) {
      const mapping = drawNames(people, [], random)!;
      seen.add(JSON.stringify(mapping));
      expect(giverFor(mapping, mapping.p1)).toBeDefined();
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  it('rejects participants without an email', () => {
    const people: DrawParticipant[] = [
      { id: 'p1', email: '' },
      { id: 'p2', email: 'guest2@example.com' },
      { id: 'p3', email: 'guest3@example.com' },
    ];
    expect(drawNames(people)).toBeNull();
  });
});

describe('isValidAssignmentMap', () => {
  const people = makeParticipants(4);
  const valid = { p1: 'p2', p2: 'p3', p3: 'p4', p4: 'p1' };

  it('accepts a valid derangement', () => {
    expect(isValidAssignmentMap(people, [], valid)).toBe(true);
  });

  it('rejects self-draws', () => {
    expect(isValidAssignmentMap(people, [], { ...valid, p1: 'p1' })).toBe(false);
  });

  it('rejects duplicate receivers', () => {
    expect(isValidAssignmentMap(people, [], { p1: 'p2', p2: 'p2', p3: 'p4', p4: 'p3' })).toBe(false);
  });

  it('rejects missing or unknown participants', () => {
    expect(isValidAssignmentMap(people, [], { p1: 'p2', p2: 'p3', p3: 'p4' })).toBe(false);
    expect(isValidAssignmentMap(people, [], { ...valid, p4: 'ghost' })).toBe(false);
  });

  it('rejects restricted pairs regardless of email casing', () => {
    expect(
      isValidAssignmentMap(
        people,
        [{ giverEmail: 'GUEST1@example.com', receiverEmail: 'guest2@EXAMPLE.com' }],
        valid,
      ),
    ).toBe(false);
  });

  it('rejects maps for fewer than two participants', () => {
    expect(isValidAssignmentMap([], [], {})).toBe(false);
    expect(isValidAssignmentMap([{ id: 'p1', email: 'a@example.com' }], [], { p1: 'p1' })).toBe(false);
  });
});
