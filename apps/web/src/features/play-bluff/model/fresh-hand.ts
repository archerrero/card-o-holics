export type FreshHand = {
  ready: boolean;
  known: readonly string[];
  fresh: readonly string[];
};

export function nextFreshHand(
  current: FreshHand,
  handIds: readonly string[],
): FreshHand | null {
  if (!current.ready) {
    return { ready: true, known: handIds, fresh: [] };
  }

  if (sameIds(current.known, handIds)) {
    return null;
  }

  const known = new Set(current.known);
  const added = handIds.filter((id) => !known.has(id));
  const present = new Set(handIds);

  return {
    ready: true,
    known: handIds,
    fresh:
      added.length > 0
        ? added
        : current.fresh.filter((id) => present.has(id)),
  };
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  const rightIds = new Set(right);

  return left.every((id) => rightIds.has(id));
}
