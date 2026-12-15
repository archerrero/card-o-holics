export function welcomeParts(now: Date): { lead: string; accent: string } {
  const greeting = welcomeGreeting(now);
  const space = greeting.lastIndexOf(' ');

  if (space === -1) {
    return { lead: greeting, accent: '' };
  }

  return {
    lead: greeting.slice(0, space),
    accent: greeting.slice(space + 1),
  };
}

export function welcomeGreeting(now: Date): string {
  const hour = now.getHours();

  if (hour < 12) {
    return 'Good morning';
  }

  if (hour < 18) {
    return 'Good afternoon';
  }

  return 'Good evening';
}
