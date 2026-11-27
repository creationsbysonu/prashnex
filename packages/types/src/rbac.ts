/**
 * Server-enforced RBAC matrix. The API is the source of truth; the admin UI may hide
 * controls, but every mutation and read is authorised here.
 */

export const PERMISSIONS = [
  "catalog:read",
  "question:create",
  "question:edit_own",
  "question:edit_any",
  "question:review",
  "question:publish",
  "question:retire",
  "question:report:triage",
  "question:import",
  "exam:manage",
  "user:read_limited",
  "user:manage",
  "role:manage",
  "flag:manage",
  "audit:read",
  "support:read",
  "subscription:manage",
  "analytics:read",
  "system:configure",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  "LEARNER",
  "CONTRIBUTOR",
  "REVIEWER",
  "SUPPORT",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export type Role = (typeof ROLES)[number];

const LEARNER: Permission[] = ["catalog:read"];

const CONTRIBUTOR: Permission[] = [
  ...LEARNER,
  "question:create",
  "question:edit_own",
  "question:import",
];

const REVIEWER: Permission[] = [
  ...CONTRIBUTOR,
  "question:edit_any",
  "question:review",
  "question:publish",
  "question:retire",
  "question:report:triage",
  "analytics:read",
];

const SUPPORT: Permission[] = ["catalog:read", "user:read_limited", "support:read"];

const ADMIN: Permission[] = [
  ...REVIEWER,
  "exam:manage",
  "user:read_limited",
  "user:manage",
  "flag:manage",
  "audit:read",
  "support:read",
  "subscription:manage",
  "analytics:read",
];

const SUPER_ADMIN: Permission[] = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  LEARNER: new Set(LEARNER),
  CONTRIBUTOR: new Set(CONTRIBUTOR),
  REVIEWER: new Set(REVIEWER),
  SUPPORT: new Set(SUPPORT),
  ADMIN: new Set(ADMIN),
  SUPER_ADMIN: new Set(SUPER_ADMIN),
};

export const ROLE_LABELS: Record<Role, string> = {
  LEARNER: "Learner",
  CONTRIBUTOR: "Content contributor",
  REVIEWER: "Content reviewer",
  SUPPORT: "Support staff",
  ADMIN: "Administrator",
  SUPER_ADMIN: "Super administrator",
};

/** True when at least one of the user's roles grants the permission. */
export function can(roles: readonly Role[], permission: Permission): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role].has(permission));
}

/** True when the user holds at least one privileged (non-learner) role. */
export function isPrivileged(roles: readonly Role[]): boolean {
  return roles.some((role) => role !== "LEARNER");
}

/** Roles that must complete MFA step-up before privileged mutations. */
export const MFA_REQUIRED_ROLES: ReadonlySet<Role> = new Set([
  "REVIEWER",
  "ADMIN",
  "SUPER_ADMIN",
]);
