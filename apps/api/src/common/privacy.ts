import { createHash } from "node:crypto";
import { env } from "../config/env";

/** Session tokens are stored only as hashes, so a database leak does not grant sessions. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Hash IP addresses with a server-side pepper; never persist raw client IPs. */
export function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`${env.SESSION_SECRET}:${ip}`).digest("hex").slice(0, 32);
}

/** Support/admin views show masked addresses by default (least privilege). */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const visible = local.slice(0, 1);
  return `${visible}${"*".repeat(Math.min(6, Math.max(3, local.length - 1)))}@${domain}`;
}
