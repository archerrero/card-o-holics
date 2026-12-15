export const seatCountLimits = { min: 2, max: 6 } as const;

export type RoomSettings = {
  name: string;
  seatCount: number;
  listed: boolean;
};

export function parseRoomSettings(
  input: {
    name: string;
    seatCount: number;
    listed: boolean;
  },
  limits: { min: number; max: number } = seatCountLimits,
): { ok: true; settings: RoomSettings } | { ok: false; message: string } {
  const name = input.name.trim().replace(/\s+/g, ' ');

  if (name.length < 2) {
    return {
      ok: false,
      message: 'Give the room a name of at least 2 characters.',
    };
  }

  if (name.length > 40) {
    return {
      ok: false,
      message: 'Keep the room name under 40 characters.',
    };
  }

  if (
    !Number.isInteger(input.seatCount) ||
    input.seatCount < limits.min ||
    input.seatCount > limits.max
  ) {
    return {
      ok: false,
      message:
        limits.min === limits.max
          ? `This game uses ${limits.min} seats.`
          : `Choose between ${limits.min} and ${limits.max} seats.`,
    };
  }

  return {
    ok: true,
    settings: {
      name,
      seatCount: input.seatCount,
      listed: input.listed,
    },
  };
}

export function seatChoices(
  playersSeated: number,
  limits: { min: number; max: number } = seatCountLimits,
): number[] {
  const floor = Math.min(limits.max, Math.max(limits.min, playersSeated));
  const choices: number[] = [];

  for (let seats = floor; seats <= limits.max; seats += 1) {
    choices.push(seats);
  }

  return choices;
}
