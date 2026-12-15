import { rankName, type BooksLast, type BooksTable } from './table.ts';

export function tablePrompt(table: BooksTable): string {
  if (table.phase === 'finished') {
    return finishLine(table);
  }

  if (table.ask?.step === 'count') {
    const target = seatName(table, table.ask.targetId);

    return table.canGuess
      ? `${target} has some ${rankName(table.ask.rank)}. How many?`
      : `${seatName(table, table.currentPlayerId)} asked ${target} for ${rankName(table.ask.rank)}.`;
  }

  if (table.ask?.step === 'suits') {
    return table.canName
      ? `Name the ${table.ask.count} ${table.ask.count === 1 ? 'suit' : 'suits'}.`
      : `${seatName(table, table.currentPlayerId)} is naming ${table.ask.count} ${rankName(table.ask.rank)}.`;
  }

  if (table.canAsk) {
    return 'Ask someone for a rank you hold.';
  }

  if (table.last) {
    return lastLine(table, table.last);
  }

  return `Waiting for ${seatName(table, table.currentPlayerId)}.`;
}

export function askLine(table: BooksTable): string | null {
  if (!table.ask) {
    return null;
  }

  return `${seatName(table, table.currentPlayerId)} asked ${seatName(table, table.ask.targetId)} for ${rankName(table.ask.rank)}.`;
}

export function moveLine(table: BooksTable, last: BooksLast): string {
  if (last.kind === 'hit') {
    const count = last.cards.length;

    return `${seatName(table, last.askerId)} took ${count === 1 ? '1' : count} ${rankName(last.rank, count)} from ${seatName(table, last.targetId)}.`;
  }

  const asker = seatName(table, last.askerId);
  const target = seatName(table, last.targetId);
  const drew = last.drew ? ' Drew one card.' : ' The deck was empty.';

  if (last.step === 'count') {
    return `${asker} guessed the wrong number of ${rankName(last.rank)} from ${target}.${drew}`;
  }

  if (last.step === 'suits') {
    return `${asker} named the wrong suits for ${target}'s ${rankName(last.rank)}.${drew}`;
  }

  return `${asker} asked ${target} for ${rankName(last.rank)}. None.${drew}`;
}

function finishLine(table: BooksTable): string {
  const best = Math.max(0, ...table.players.map((player) => player.books.length));
  const tied = table.players.filter((player) => player.books.length === best);
  const count = best === 1 ? '1 book' : `${best} books`;

  if (tied.length > 1) {
    return `${names(tied.map((player) => player.nickname))} tied with ${count}.`;
  }

  return `${tied[0]?.nickname ?? 'Someone'} has the most books.`;
}

function lastLine(table: BooksTable, last: NonNullable<BooksTable['last']>): string {
  if (last.kind === 'hit') {
    return `${seatName(table, last.askerId)} took the ${rankName(last.rank)} and asks again.`;
  }

  const asker = seatName(table, last.askerId);

  return last.drew
    ? `${asker} drew one card. ${seatName(table, table.currentPlayerId)} plays next.`
    : 'The deck is empty.';
}

function seatName(table: BooksTable, playerId: string): string {
  return table.players.find((player) => player.id === playerId)?.nickname ?? 'Someone';
}

function names(values: readonly string[]): string {
  if (values.length <= 1) {
    return values[0] ?? 'Someone';
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }

  return `${values.slice(0, -1).join(', ')}, and ${values.at(-1)}`;
}
