import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { env } from "../../config/env";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

const tokenResponseSchema = z.object({
  id_token: z.string().min(20),
  access_token: z.string().optional(),
  expires_in: z.number().optional(),
  token_type: z.string().optional(),
});

const claimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  email_verified: z.boolean(),
  name: z.string().max(200).optional(),
  picture: z.string().url().max(512).optional(),
  nonce: z.string().optional(),
  aud: z.union([z.string(), z.array(z.string())]).optional(),
});

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export interface OAuthPkce {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
  nonce: string;
}

@Injectable()
export class GoogleOidcService {
  private readonly logger = new Logger(GoogleOidcService.name);

  isConfigured(): boolean {
    return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  }

  createPkce(): OAuthPkce {
    const state = randomBytes(24).toString("base64url");
    const codeVerifier = randomBytes(48).toString("base64url");
    const nonce = randomBytes(24).toString("base64url");
    const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
    return { state, codeVerifier, codeChallenge, nonce };
  }

  buildAuthorizationUrl(pkce: OAuthPkce): string {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new ServiceUnavailableException("Google sign-in is not configured.");
    }
    const url = new URL(GOOGLE_AUTH_URL);
    url.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    url.searchParams.set("redirect_uri", env.GOOGLE_REDIRECT_URI);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", pkce.state);
    url.searchParams.set("nonce", pkce.nonce);
    url.searchParams.set("code_challenge", pkce.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("prompt", "select_account");
    return url.toString();
  }

  verifyState(expectedHash: string, state: string): boolean {
    const actual = createHash("sha256").update(state).digest();
    let expected: Buffer;
    try {
      expected = Buffer.from(expectedHash, "hex");
    } catch {
      return false;
    }
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  async exchangeAndVerify(input: {
    code: string;
    codeVerifier: string;
    expectedNonce: string;
  }): Promise<GoogleProfile> {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      throw new ServiceUnavailableException("Google sign-in is not configured.");
    }

    const body = new URLSearchParams({
      code: input.code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
    });

    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!response.ok) {
      this.logger.warn(
        JSON.stringify({ event: "google_token_exchange_failed", status: response.status }),
      );
      throw new UnauthorizedException("Sign-in could not be completed. Please try again.");
    }

    const parsed = tokenResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new UnauthorizedException("Sign-in could not be completed. Please try again.");
    }

    let payload: Record<string, unknown>;
    try {
      const verified = await jwtVerify(parsed.data.id_token, GOOGLE_JWKS, {
        issuer: GOOGLE_ISSUERS,
        audience: env.GOOGLE_CLIENT_ID,
      });
      payload = verified.payload as Record<string, unknown>;
    } catch {
      throw new UnauthorizedException("Sign-in could not be verified. Please try again.");
    }

    if (typeof payload.nonce !== "string" || payload.nonce !== input.expectedNonce) {
      throw new UnauthorizedException("Sign-in could not be verified. Please try again.");
    }

    const claims = claimsSchema.safeParse(payload);
    if (!claims.success) {
      throw new UnauthorizedException("Your Google account did not provide a valid email.");
    }
    if (!claims.data.email_verified) {
      throw new UnauthorizedException("Please verify your Google email address before signing in.");
    }

    return {
      sub: claims.data.sub,
      email: claims.data.email.toLowerCase(),
      emailVerified: true,
      name: claims.data.name,
      picture: claims.data.picture,
    };
  }
}
