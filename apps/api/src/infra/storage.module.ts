import { Global, Module } from "@nestjs/common";
import { SupabaseStorageService } from "./supabase-storage.service";

/**
 * Global so question authoring, attempts and results can all resolve signed asset URLs without
 * circular module imports.
 */
@Global()
@Module({
  providers: [SupabaseStorageService],
  exports: [SupabaseStorageService],
})
export class StorageModule {}
