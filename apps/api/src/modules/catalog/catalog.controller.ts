import { Controller, Get, Header, Param } from "@nestjs/common";
import { Public } from "../../common/decorators";
import { CatalogService } from "./catalog.service";

@Controller("exams")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get()
  @Header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600")
  async list() {
    return { exams: await this.catalog.listExams() };
  }

  @Public()
  @Get(":slug")
  @Header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600")
  async detail(@Param("slug") slug: string) {
    return this.catalog.getExam(slug);
  }
}
