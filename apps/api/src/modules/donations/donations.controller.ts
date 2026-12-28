import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { z } from "zod";
import { Public, RateLimit } from "../../common/decorators";
import type { RequestWithContext } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import {
  DONATION_MAX_NPR,
  DONATION_MIN_NPR,
  DonationsService,
} from "./donations.service";

const createDonationSchema = z.object({
  amountNpr: z.coerce
    .number()
    .int()
    .min(DONATION_MIN_NPR)
    .max(DONATION_MAX_NPR),
  provider: z.enum(["esewa", "khalti", "connectips", "stripe"]),
  locale: z.enum(["en", "ne"]).default("en"),
});

@Controller("donations")
export class DonationsController {
  constructor(private readonly donations: DonationsService) {}

  @Public()
  @Get("options")
  @Header("Cache-Control", "no-store")
  options() {
    return this.donations.getOptions();
  }

  @Public()
  @Post()
  @RateLimit({ limit: 10, windowMs: 10 * 60_000 })
  @Header("Cache-Control", "no-store")
  create(
    @Req() request: RequestWithContext,
    @Body(new ZodPipe(createDonationSchema)) body: z.infer<typeof createDonationSchema>,
  ) {
    return this.donations.createDonation(body, request.user);
  }

  @Public()
  @Get("esewa/callback/:ref")
  async esewaCallback(
    @Param("ref") ref: string,
    @Query("data") data: string | undefined,
    @Res() response: Response,
  ) {
    const result = await this.donations.handleEsewaSuccess(ref, data);
    response.redirect(302, result.location);
  }

  @Public()
  @Get("esewa/failure/:ref")
  async esewaFailure(@Param("ref") ref: string, @Res() response: Response) {
    const result = await this.donations.handleEsewaFailure(ref);
    response.redirect(302, result.location);
  }

  @Public()
  @Get("khalti/callback")
  async khaltiCallback(
    @Query("pidx") pidx: string | undefined,
    @Query("purchase_order_id") purchaseOrderId: string | undefined,
    @Res() response: Response,
  ) {
    const result = await this.donations.handleKhaltiCallback({ pidx, purchaseOrderId });
    response.redirect(302, result.location);
  }

  @Public()
  @Get("connectips/callback/:outcome")
  async connectipsCallback(
    @Param("outcome") outcome: string,
    @Query("TXNID") txnId: string | undefined,
    @Query("txnId") txnIdLower: string | undefined,
    @Res() response: Response,
  ) {
    const result = await this.donations.handleConnectipsCallback(
      outcome === "failure" ? "failure" : "success",
      txnId ?? txnIdLower,
    );
    response.redirect(302, result.location);
  }
}
