export type Draft = {
  key: string;
  cardIds: string[];
};

export function moveCard(
  cardIds: readonly string[],
  from: number,
  to: number,
): string[] {
  if (from < 0 || to < 0 || from >= cardIds.length || from === to) {
    return [...cardIds];
  }

  const next = [...cardIds];
  const [picked] = next.splice(from, 1);

  if (!picked) {
    return [...cardIds];
  }

  next.splice(to, 0, picked);

  return next;
}

export function shuffleIds(cardIds: readonly string[]): string[] {
  if (cardIds.length < 2) {
    return [...cardIds];
  }

  let next = [...cardIds];

  for (let attempt = 0; attempt < 8; attempt += 1) {
    next = mix(next);

    if (next.some((id, index) => id !== cardIds[index])) {
      return next;
    }
  }

  return next;
}

function mix(cardIds: readonly string[]): string[] {
  const next = [...cardIds];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    const swap = next[swapIndex];

    if (current && swap) {
      next[index] = swap;
      next[swapIndex] = current;
    }
  }

  return next;
}
