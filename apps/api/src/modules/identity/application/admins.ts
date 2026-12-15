export const BOOTSTRAP_ADMIN_EMAIL = 'argntm@gmail.com';

export type ManagedUser = {
  id: string;
  email: string;
  nickname: string;
  admin: boolean;
};

export function isBootstrapAdmin(email: string): boolean {
  return email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
}

export function adminIsLocked(
  actorId: string,
  player: { id: string; email: string },
): boolean {
  return player.id === actorId || isBootstrapAdmin(player.email);
}
