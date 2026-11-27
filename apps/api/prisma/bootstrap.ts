/* eslint-disable no-console -- operational script output is its user interface. */
/**
 * Production-safe bootstrap. Creates the RBAC roles/permissions and, when
 * BOOTSTRAP_ADMIN_EMAIL is set, ensures that verified Google account can sign in as an admin.
 *
 * It never creates demo exams, questions, or learner accounts. Run after `prisma migrate deploy`.
 */
import { PrismaClient, type RoleName } from "@prisma/client";
import { ROLE_LABELS, ROLE_PERMISSIONS, ROLES } from "@prashnex/types";
import { loadDotEnv } from "../src/config/load-env";

loadDotEnv();

const prisma = new PrismaClient();
const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const adminRole = (process.env.BOOTSTRAP_ADMIN_ROLE?.trim() || "ADMIN") as string;

async function seedRoles(): Promise<void> {
  const permissionKeys = [...new Set(Object.values(ROLE_PERMISSIONS).flatMap((set) => [...set]))];
  const permissionIds = new Map<string, string>();

  for (const key of permissionKeys) {
    const permission = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key },
    });
    permissionIds.set(key, permission.id);
  }

  for (const roleName of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: ROLE_LABELS[roleName] },
      create: { name: roleName, description: ROLE_LABELS[roleName] },
    });

    for (const permission of ROLE_PERMISSIONS[roleName]) {
      const permissionId = permissionIds.get(permission);
      if (!permissionId) throw new Error(`Missing permission id for ${permission}`);
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  console.log(
    JSON.stringify({
      event: "bootstrap_roles_complete",
      roles: ROLES.length,
      permissions: permissionKeys.length,
    }),
  );
}

async function bootstrapAdmin(): Promise<void> {
  if (!adminEmail) {
    console.log(
      JSON.stringify({
        event: "bootstrap_admin_skipped",
        message: "Set BOOTSTRAP_ADMIN_EMAIL to create the first administrator.",
      }),
    );
    return;
  }

  if (!(ROLES as readonly string[]).includes(adminRole)) {
    throw new Error(`BOOTSTRAP_ADMIN_ROLE must be one of: ${ROLES.join(", ")}`);
  }

  const user = await prisma.user.upsert({
    where: { emailNormalized: adminEmail },
    update: { emailVerified: true, status: "ACTIVE", deletedAt: null },
    create: {
      email: adminEmail,
      emailNormalized: adminEmail,
      emailVerified: true,
      status: "ACTIVE",
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: { onboardingCompletedAt: new Date() },
    create: {
      userId: user.id,
      displayName: adminEmail.split("@")[0]?.slice(0, 80) || "Administrator",
      onboardingCompletedAt: new Date(),
    },
  });

  await prisma.userPreference.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });

  const role = await prisma.role.findUnique({ where: { name: adminRole as RoleName } });
  if (!role) throw new Error(`Role ${adminRole} is missing after bootstrap.`);

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: role.id } },
    update: {},
    create: { userId: user.id, roleId: role.id },
  });

  console.log(
    JSON.stringify({
      event: "bootstrap_admin_ready",
      userId: user.id,
      role: adminRole,
      message: "Sign in with this email using Google; the account is verified.",
    }),
  );
}

async function main(): Promise<void> {
  await seedRoles();
  await bootstrapAdmin();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
