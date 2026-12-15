/** How often friend lists refresh online status. */
export const friendsPollMs = 15_000;

export type Friend = {
  id: string;
  name: string;
  online: boolean;
};

export function presenceLabel(online: boolean): 'Online' | 'Offline' {
  return online ? 'Online' : 'Offline';
}
