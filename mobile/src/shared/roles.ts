export const roles = ['donor', 'volunteer', 'recipient'] as const;
export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  donor: 'Donor',
  volunteer: 'Volunteer',
  recipient: 'Recipient',
};

export function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}
