import { randomInt } from 'node:crypto';

export function shuffleSecure<T>(items: readonly T[]): T[] {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    const current = next[index];
    const swap = next[swapIndex];

    if (current !== undefined && swap !== undefined) {
      next[index] = swap;
      next[swapIndex] = current;
    }
  }

  return next;
}
