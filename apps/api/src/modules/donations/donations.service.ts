import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHmac, createPrivateKey, randomBytes, sign, timingSafeEqual } from "node:crypto";
import type { Donation, Prisma } from "@prisma/client";
import { nepalDayKey } from "../../common/day";
import type { SessionUser } from "../../common/request-types";
import { env } from "../../config/env";
import { PrismaService } from "../../infra/prisma.service";

export const DONATION_MIN_NPR = 10;
export const DONATION_MAX_NPR = 50_000;
export const DONATION_PRESETS = [50, 100, 250, 500, 1000] as const;

export type DonationProviderKey = "esewa" | "khalti" | "connectips";

export type DonationStartResult =
  | {
      id: string;
      provider: "esewa" | "connectips";
      kind: "form";
      action: string;
      fields: Record<string, string>;
    }
  | {
      id: string;
      provider: "khalti";
      kind: "redirect";
      url: string;
    };

interface EsewaConfig {
  productCode: string;
  secretKey: string;
  formUrl: string;
  statusUrl: string;
}

interface KhaltiConfig {
  secretKey: string;
  baseUrl: string;
}

interface ConnectipsConfig {
  merchantId: string;
  appId: string;
  appName: string;
  appPassword: string;
  privateKey: string;
  passphrase?: string;
  baseUrl: string;
  successUrl: string;
  failureUrl: string;
}

function appBaseUrl(): string {
  return env.APP_URL.replace(/\/+$/, "");
}

function resolveEsewaConfig(): EsewaConfig | null {
  const live = env.ESEWA_MODE === "production";
  // Never accept sandbox payments in a production deployment.
  if (env.NODE_ENV === "production" && !live) return null;
  const sandbox = !live;
  const productCode = env.ESEWA_PRODUCT_CODE ?? (sandbox ? "EPAYTEST" : undefined);
  const secretKey = env.ESEWA_SECRET_KEY ?? (sandbox ? "8gBm/:&EnhH.1/q" : undefined);
  if (!productCode || !secretKey) return null;
  return {
    productCode,
    secretKey,
    formUrl:
      env.ESEWA_FORM_URL ??
      (live
        ? "https://epay.esewa.com.np/api/epay/main/v2/form"
        : "https://rc-epay.esewa.com.np/api/epay/main/v2/form"),
    statusUrl:
      env.ESEWA_STATUS_URL ??
      (live
        ? "https://esewa.com.np/api/epay/transaction/status/"
        : "https://rc.esewa.com.np/api/epay/transaction/status/"),
  };
}

function resolveKhaltiConfig(): KhaltiConfig | null {
  const live = env.KHALTI_MODE === "production";
  if (env.NODE_ENV === "production" && !live) return null;
  if (!env.KHALTI_SECRET_KEY) return null;
  return {
    secretKey: env.KHALTI_SECRET_KEY,
    baseUrl: (
      env.KHALTI_BASE_URL ?? (live ? "https://khalti.com/api/v2/" : "https://dev.khalti.com/api/v2/")
    ).replace(/\/+$/, ""),
  };
}

function resolveConnectipsConfig(logger?: Logger): ConnectipsConfig | null {
  const live = env.CONNECTIPS_MODE === "production";
  if (env.NODE_ENV === "production" && !live) return null;
  const {
    CONNECTIPS_MERCHANT_ID: merchantId,
    CONNECTIPS_APP_ID: appId,
    CONNECTIPS_APP_NAME: appName,
    CONNECTIPS_APP_PASSWORD: appPassword,
    CONNECTIPS_PRIVATE_KEY: rawKey,
  } = env;
  if (!merchantId || !appId || !appName || !appPassword || !rawKey) return null;
  const privateKey = rawKey.replace(/\\n/g, "\n");
  try {
    // Fail early when the certificate key is missing, malformed or has the wrong passphrase.
    createPrivateKey({ key: privateKey, passphrase: env.CONNECTIPS_PRIVATE_KEY_PASSPHRASE });
  } catch {
    logger?.warn(JSON.stringify({ event: "connectips_key_invalid" }));
    return null;
  }
  const baseUrl = (
    env.CONNECTIPS_BASE_URL ?? (live ? "https://login.connectips.com" : "https://uat.connectips.com")
  ).replace(/\/+$/, "");
  const base = appBaseUrl();
  return {
    merchantId,
    appId,
    appName,
    appPassword,
    privateKey,
    passphrase: env.CONNECTIPS_PRIVATE_KEY_PASSPHRASE,
    baseUrl,
    successUrl: env.CONNECTIPS_SUCCESS_URL ?? `${base}/api/v1/donations/connectips/callback/success`,
    failureUrl: env.CONNECTIPS_FAILURE_URL ?? `${base}/api/v1/donations/connectips/callback/failure`,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function numeric(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function signaturesMatch(expected: string, provided: string): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(provided);
  return left.length === right.length && timingSafeEqual(left, right);
}

function valueString(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

function safeLocale(locale: string): "en" | "ne" {
  return locale === "ne" ? "ne" : "en";
}

async function requestJson(
  url: string,
  init: RequestInit,
  timeoutMs = 15_000,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    return { ok: response.ok, status: response.status, body };
  } finally {
    clearTimeout(timeout);
  }
}

@Injectable()
export class DonationsService {
  private readonly logger = new Logger(DonationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  getOptions() {
    return {
      currency: "NPR",
      minAmount: DONATION_MIN_NPR,
      maxAmount: DONATION_MAX_NPR,
      presets: [...DONATION_PRESETS],
      providers: [
        { id: "esewa", available: Boolean(resolveEsewaConfig()) },
        { id: "khalti", available: Boolean(resolveKhaltiConfig()) },
        { id: "connectips", available: Boolean(resolveConnectipsConfig(this.logger)) },
      ],
      international: { provider: "stripe", comingSoon: true },
    };
  }

  async createDonation(
    input: { amountNpr: number; provider: "esewa" | "khalti" | "connectips" | "stripe"; locale: "en" | "ne" },
    viewer?: SessionUser,
  ): Promise<DonationStartResult> {
    if (input.provider === "stripe") {
      throw new BadRequestException("International card payments are coming soon.");
    }
    if (
      input.amountNpr < DONATION_MIN_NPR ||
      input.amountNpr > DONATION_MAX_NPR ||
      !Number.isInteger(input.amountNpr)
    ) {
      throw new BadRequestException(
        `Enter a whole amount between Rs ${DONATION_MIN_NPR} and Rs ${DONATION_MAX_NPR}.`,
      );
    }

    const providerConfig =
      input.provider === "esewa"
        ? resolveEsewaConfig()
        : input.provider === "khalti"
          ? resolveKhaltiConfig()
          : resolveConnectipsConfig(this.logger);
    if (!providerConfig) {
      throw new ServiceUnavailableException("This payment method is not available right now.");
    }

    const providerRef = `px${randomBytes(8).toString("hex")}`;
    const donation = await this.prisma.donation.create({
      data: {
        userId: viewer?.id ?? null,
        provider: input.provider.toUpperCase() as "ESEWA" | "KHALTI" | "CONNECTIPS",
        amountNpr: input.amountNpr,
        providerRef,
        locale: input.locale,
      },
    });

    if (input.provider === "esewa") {
      const config = providerConfig as EsewaConfig;
      const amount = String(donation.amountNpr);
      const base = appBaseUrl();
      const message = `total_amount=${amount},transaction_uuid=${providerRef},product_code=${config.productCode}`;
      const signature = createHmac("sha256", config.secretKey).update(message).digest("base64");
      return {
        id: donation.id,
        provider: "esewa",
        kind: "form",
        action: config.formUrl,
        fields: {
          amount,
          tax_amount: "0",
          product_service_charge: "0",
          product_delivery_charge: "0",
          total_amount: amount,
          transaction_uuid: providerRef,
          product_code: config.productCode,
          success_url: `${base}/api/v1/donations/esewa/callback/${providerRef}`,
          failure_url: `${base}/api/v1/donations/esewa/failure/${providerRef}`,
          signed_field_names: "total_amount,transaction_uuid,product_code",
          signature,
        },
      };
    }

    if (input.provider === "khalti") {
      const config = providerConfig as KhaltiConfig;
      try {
        const result = await requestJson(`${config.baseUrl}/epayment/initiate/`, {
          method: "POST",
          headers: {
            authorization: `Key ${config.secretKey}`,
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({
            return_url: `${appBaseUrl()}/api/v1/donations/khalti/callback`,
            website_url: appBaseUrl(),
            amount: donation.amountNpr * 100,
            purchase_order_id: providerRef,
            purchase_order_name: "Prashnex donation",
            ...(viewer
              ? { customer_info: { name: viewer.displayName, email: viewer.email } }
              : {}),
          }),
        });
        const body = asRecord(result.body);
        if (!result.ok || typeof body.pidx !== "string" || typeof body.payment_url !== "string") {
          throw new Error(`khalti initiate failed (${result.status})`);
        }
        await this.prisma.donation.update({
          where: { id: donation.id },
          data: { providerSessionId: body.pidx, providerResponse: toJson(body) },
        });
        return {
          id: donation.id,
          provider: "khalti",
          kind: "redirect",
          url: body.payment_url,
        };
      } catch (error) {
        this.logger.warn(
          JSON.stringify({
            event: "khalti_initiate_failed",
            donationId: donation.id,
            reason: error instanceof Error ? error.name : "unknown",
          }),
        );
        await this.markFailed(donation, "initiate_failed");
        throw new BadGatewayException("Could not start the Khalti payment. Please try again.");
      }
    }

    const config = providerConfig as ConnectipsConfig;
    try {
      const amountPaisa = donation.amountNpr * 100;
      const [year, month, date] = nepalDayKey().split("-");
      const fields: Record<string, string> = {
        MERCHANTID: sanitizeConnectips(config.merchantId, 20),
        APPID: sanitizeConnectips(config.appId, 15),
        APPNAME: sanitizeConnectips(config.appName, 30),
        TXNID: providerRef,
        TXNDATE: `${date}-${month}-${year}`,
        TXNCRNCY: "NPR",
        TXNAMT: String(amountPaisa),
        REFERENCEID: providerRef,
        REMARKS: "Prashnex donation",
        PARTICULARS: "Support Prashnex",
      };
      const message = [
        `MERCHANTID=${fields.MERCHANTID}`,
        `APPID=${fields.APPID}`,
        `APPNAME=${fields.APPNAME}`,
        `TXNID=${fields.TXNID}`,
        `TXNDATE=${fields.TXNDATE}`,
        `TXNCRNCY=${fields.TXNCRNCY}`,
        `TXNAMT=${fields.TXNAMT}`,
        `REFERENCEID=${fields.REFERENCEID}`,
        `REMARKS=${fields.REMARKS}`,
        `PARTICULARS=${fields.PARTICULARS}`,
        "TOKEN=TOKEN",
      ].join(",");
      fields.TOKEN = signRsa(message, config);
      return {
        id: donation.id,
        provider: "connectips",
        kind: "form",
        action: `${config.baseUrl}/connectipswebgw/loginpage`,
        fields,
      };
    } catch {
      await this.markFailed(donation, "initiate_failed");
      throw new ServiceUnavailableException("connectIPS is not available right now.");
    }
  }

  async handleEsewaSuccess(ref: string, data: string | undefined) {
    const config = resolveEsewaConfig();
    const donation = await this.findDonation(ref, "ESEWA");
    if (!donation) return this.redirect("failed", "esewa", "en");
    if (donation.status === "COMPLETED") return this.redirect("success", "esewa", donation.locale);
    if (!config || !data) {
      await this.markFailed(donation, "missing_response");
      return this.redirect("failed", "esewa", donation.locale);
    }
    try {
      const decoded = decodeEsewaData(data);
      const names = valueString(decoded.signed_field_names)
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
      const providedSignature = valueString(decoded.signature);
      if (names.length === 0 || !providedSignature) throw new Error("bad response payload");
      const messages = [
        names.map((name) => `${name}=${valueString(decoded[name])}`).join(","),
        names
          .map((name) => `${name}=${valueString(decoded[name]).replace(/,/g, "")}`)
          .join(","),
      ];
      const validSignature = messages.some((message) =>
        signaturesMatch(
          createHmac("sha256", config.secretKey).update(message).digest("base64"),
          providedSignature,
        ),
      );
      if (!validSignature) throw new Error("invalid response signature");
      if (decoded.status !== "COMPLETE") throw new Error("payment not complete");
      if (
        valueString(decoded.transaction_uuid) !== ref ||
        valueString(decoded.product_code) !== config.productCode
      ) {
        throw new Error("donation reference mismatch");
      }
      if (numeric(decoded.total_amount) !== donation.amountNpr) {
        throw new Error("amount mismatch");
      }
      const statusBody = await this.esewaStatus(config, ref, donation.amountNpr);
      const status = asRecord(statusBody);
      if (
        status.status !== "COMPLETE" ||
        numeric(status.total_amount ?? status.totalAmount) !== donation.amountNpr
      ) {
        throw new Error("status check did not confirm payment");
      }
      await this.markCompleted(donation, {
        providerTxnId: valueString(decoded.transaction_code ?? status.ref_id) || null,
        response: { callback: decoded, statusCheck: statusBody },
      });
      return this.redirect("success", "esewa", donation.locale);
    } catch {
      this.logger.warn(JSON.stringify({ event: "esewa_verification_failed", donationId: donation.id }));
      await this.markFailed(donation, "verification_failed");
      return this.redirect("failed", "esewa", donation.locale);
    }
  }

  async handleEsewaFailure(ref: string) {
    const donation = await this.findDonation(ref, "ESEWA");
    if (!donation) return this.redirect("failed", "esewa", "en");
    if (donation.status === "COMPLETED") return this.redirect("success", "esewa", donation.locale);
    await this.markFailed(donation, "cancelled");
    return this.redirect("failed", "esewa", donation.locale);
  }

  async handleKhaltiCallback(query: {
    pidx?: string;
    purchaseOrderId?: string;
  }) {
    const config = resolveKhaltiConfig();
    const donation = query.purchaseOrderId
      ? await this.findDonation(query.purchaseOrderId, "KHALTI")
      : null;
    if (!donation) return this.redirect("failed", "khalti", "en");
    if (donation.status === "COMPLETED") return this.redirect("success", "khalti", donation.locale);
    if (!config || !donation.providerSessionId) {
      await this.markFailed(donation, "missing_session");
      return this.redirect("failed", "khalti", donation.locale);
    }
    if (query.pidx && query.pidx !== donation.providerSessionId) {
      await this.markFailed(donation, "session_mismatch");
      return this.redirect("failed", "khalti", donation.locale);
    }
    try {
      const result = await requestJson(`${config.baseUrl}/epayment/lookup/`, {
        method: "POST",
        headers: {
          authorization: `Key ${config.secretKey}`,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ pidx: donation.providerSessionId }),
      });
      const body = asRecord(result.body);
      const status = valueString(body.status);
      if (status === "Completed" && numeric(body.total_amount) === donation.amountNpr * 100) {
        await this.markCompleted(donation, {
          providerTxnId: valueString(body.transaction_id) || null,
          response: body,
        });
        return this.redirect("success", "khalti", donation.locale);
      }
      if (
        ["Completed", "Expired", "User canceled", "User cancelled", "Refunded"].includes(status)
      ) {
        await this.markFailed(donation, status === "Completed" ? "amount_mismatch" : status);
      }
      return this.redirect("failed", "khalti", donation.locale);
    } catch {
      this.logger.warn(JSON.stringify({ event: "khalti_lookup_failed", donationId: donation.id }));
      return this.redirect("failed", "khalti", donation.locale);
    }
  }

  async handleConnectipsCallback(outcome: string, txnId: string | undefined) {
    const config = resolveConnectipsConfig(this.logger);
    const donation = txnId ? await this.findDonation(txnId, "CONNECTIPS") : null;
    if (!donation) return this.redirect("failed", "connectips", "en");
    if (donation.status === "COMPLETED") {
      return this.redirect("success", "connectips", donation.locale);
    }
    if (!config) {
      await this.markFailed(donation, "provider_unavailable");
      return this.redirect("failed", "connectips", donation.locale);
    }
    try {
      const amountPaisa = donation.amountNpr * 100;
      const message = `MERCHANTID=${sanitizeConnectips(config.merchantId, 20)},APPID=${sanitizeConnectips(config.appId, 15)},REFERENCEID=${donation.providerRef},TXNAMT=${amountPaisa}`;
      const token = signRsa(message, config);
      const result = await requestJson(
        `${config.baseUrl}/connectipswebws/api/creditor/validatetxn`,
        {
          method: "POST",
          headers: {
            authorization: `Basic ${Buffer.from(
              `${sanitizeConnectips(config.appId, 15)}:${config.appPassword}`,
            ).toString("base64")}`,
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({
            merchantId: Number(sanitizeConnectips(config.merchantId, 20)),
            appId: sanitizeConnectips(config.appId, 15),
            referenceId: donation.providerRef,
            txnAmt: amountPaisa,
            token,
          }),
        },
      );
      const body = asRecord(result.body);
      const status = valueString(body.status);
      if (
        result.ok &&
        status === "SUCCESS" &&
        numeric(body.txnAmt) === amountPaisa &&
        (body.referenceId === undefined || valueString(body.referenceId) === donation.providerRef)
      ) {
        await this.markCompleted(donation, {
          providerTxnId: donation.providerRef,
          response: body,
        });
        return this.redirect("success", "connectips", donation.locale);
      }
      if (status === "FAILED" || outcome === "failure") {
        await this.markFailed(donation, status === "SUCCESS" ? "amount_mismatch" : "not_completed");
      }
      return this.redirect("failed", "connectips", donation.locale);
    } catch {
      this.logger.warn(JSON.stringify({ event: "connectips_validation_failed", donationId: donation.id }));
      return this.redirect("failed", "connectips", donation.locale);
    }
  }

  private async esewaStatus(config: EsewaConfig, ref: string, amountNpr: number): Promise<unknown> {
    const url = new URL(config.statusUrl);
    url.searchParams.set("product_code", config.productCode);
    url.searchParams.set("total_amount", String(amountNpr));
    url.searchParams.set("transaction_uuid", ref);
    const result = await requestJson(
      url.toString(),
      { method: "GET", headers: { accept: "application/json" } },
      10_000,
    );
    if (!result.ok) throw new Error(`status check failed (${result.status})`);
    return result.body;
  }

  private async findDonation(
    ref: string,
    provider: "ESEWA" | "KHALTI" | "CONNECTIPS",
  ): Promise<Donation | null> {
    if (!/^[A-Za-z0-9-]{6,120}$/.test(ref)) return null;
    const donation = await this.prisma.donation.findUnique({ where: { providerRef: ref } });
    if (!donation || donation.provider !== provider) return null;
    return donation;
  }

  private async markCompleted(
    donation: Donation,
    input: { providerTxnId: string | null; response: unknown },
  ) {
    await this.prisma.donation.updateMany({
      where: { id: donation.id, status: { not: "COMPLETED" } },
      data: {
        status: "COMPLETED",
        verifiedAt: new Date(),
        providerTxnId: input.providerTxnId,
        failedReason: null,
        providerResponse: toJson(input.response),
      },
    });
  }

  private async markFailed(donation: Donation, reason: string) {
    await this.prisma.donation.updateMany({
      where: { id: donation.id, status: "PENDING" },
      data: { status: "FAILED", failedReason: reason.slice(0, 200) },
    });
  }

  private redirect(status: "success" | "failed", provider: DonationProviderKey, locale: string) {
    return {
      location: `${appBaseUrl()}/${safeLocale(locale)}/support?donation=${status}&provider=${provider}`,
    };
  }
}

function decodeEsewaData(data: string): Record<string, unknown> {
  // A decoded query string can turn base64 "+" into spaces.
  const normalized = data.replace(/ /g, "+");
  const parsed: unknown = JSON.parse(Buffer.from(normalized, "base64").toString("utf8"));
  return asRecord(parsed);
}

function sanitizeConnectips(value: string, maxLength: number): string {
  return value
    .replace(/[,=]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function signRsa(message: string, config: ConnectipsConfig): string {
  const key = createPrivateKey({ key: config.privateKey, passphrase: config.passphrase });
  return sign("sha256", Buffer.from(message, "utf8"), key).toString("base64");
}
