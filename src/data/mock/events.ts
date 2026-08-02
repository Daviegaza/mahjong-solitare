import type { ChallengeObjective, GameEvent } from '@/types';

const clearBoard: ChallengeObjective = {
  type: 'clear-board',
  description: 'Clear the entire board',
};

/**
 * Currently active game events (relative to the 2026 summer season).
 */
export function getCurrentEvents(): GameEvent[] {
  return [
    {
      id: 'event-dragon-festival',
      name: 'Dragon Festival',
      description:
        'The great dragons have descended! Take on the Dragon layout and earn festival rewards.',
      startDate: '2026-07-25',
      endDate: '2026-08-10',
      layoutId: 'dragon',
      objectives: [
        clearBoard,
        { type: 'target-score', target: 25000, description: 'Score at least 25,000 points' },
        { type: 'maintain-combo', target: 5, description: 'Reach a combo chain of 5' },
      ],
      rewards: { coins: 1000, gems: 50, xp: 300 },
      completed: false,
    },
    {
      id: 'event-moonlight-festival',
      name: 'Moonlight Festival',
      description:
        'Under the full moon, the temple opens its gates. Finish the Temple layout before the moon sets.',
      startDate: '2026-07-28',
      endDate: '2026-08-15',
      layoutId: 'temple',
      objectives: [
        clearBoard,
        { type: 'under-time', target: 300, description: 'Finish within 300 seconds' },
        { type: 'no-hints', target: 1, description: 'Clear the board without using any hints' },
      ],
      rewards: { coins: 800, gems: 30, xp: 200 },
      completed: false,
    },
    {
      id: 'event-summer-butterflies',
      name: 'Summer Butterfly Hunt',
      description:
        'Butterflies swarm the garden all summer. Match pairs before they flutter away.',
      startDate: '2026-07-20',
      endDate: '2026-08-20',
      layoutId: 'butterfly',
      objectives: [
        clearBoard,
        { type: 'target-score', target: 18000, description: 'Score at least 18,000 points' },
        { type: 'no-shuffle', target: 1, description: 'Clear the board without shuffling' },
      ],
      rewards: { coins: 600, gems: 20, xp: 150 },
      completed: false,
    },
  ];
}
