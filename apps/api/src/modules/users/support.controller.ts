import { Body, Controller, Post, Req } from "@nestjs/common";
import { z } from "zod";
import { supportRequestSchema } from "@prashnex/types";
import { Public, RateLimit } from "../../common/decorators";
import type { RequestWithContext } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { PrismaService } from "../../infra/prisma.service";

@Controller("support")
export class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @RateLimit({ limit: 5, windowMs: 10 * 60_000 })
  @Post()
  async create(
    @Body(new ZodPipe(supportRequestSchema)) body: z.infer<typeof supportRequestSchema>,
    @Req() request: RequestWithContext,
  ) {
    const ticket = await this.prisma.supportRequest.create({
      data: {
        userId: request.user?.id,
        name: body.name,
        email: body.email.toLowerCase(),
        category: body.category,
        message: body.message,
      },
      select: { id: true, createdAt: true },
    });
    return { id: ticket.id, receivedAt: ticket.createdAt };
  }
}
