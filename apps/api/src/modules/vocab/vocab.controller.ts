import { Controller, Get, Header, Param } from "@nestjs/common";
import { Public } from "../../common/decorators";
import { VocabService } from "./vocab.service";

@Controller("vocab")
export class VocabController {
  constructor(private readonly vocab: VocabService) {}

  @Public()
  @Get()
  @Header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600")
  async exams() {
    return { exams: await this.vocab.listExams() };
  }

  @Public()
  @Get(":examSlug")
  @Header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600")
  async words(@Param("examSlug") examSlug: string) {
    return this.vocab.listWords(examSlug);
  }
}
