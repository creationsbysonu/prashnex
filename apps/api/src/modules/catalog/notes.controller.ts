import { Controller, Get, Header } from "@nestjs/common";
import { Public } from "../../common/decorators";
import { CatalogService } from "./catalog.service";

@Controller("notes")
export class NotesController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get("recent")
  @Header("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300")
  recent() {
    return this.catalog.recentNotes();
  }
}
