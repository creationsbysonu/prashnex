import { Module } from "@nestjs/common";
import { CatalogController } from "./catalog.controller";
import { CatalogService } from "./catalog.service";
import { NotesController } from "./notes.controller";

@Module({
  controllers: [CatalogController, NotesController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
