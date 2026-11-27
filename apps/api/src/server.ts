import "reflect-metadata";
import { createApp } from "./app";
import { env } from "./config/env";

/**
 * HTTP entrypoint.
 *
 * Vercel's Node.js runtime looks for `server.ts` in `src/` and treats a `listen()` call during
 * module startup as the server to route every request to; the port is ignored there. The same file
 * is the process entrypoint locally and in the container (`node dist/server.js`).
 */
async function start(): Promise<void> {
  const app = await createApp();
  await app.listen(env.PORT, "0.0.0.0");
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      level: "log",
      service: "api",
      message: "Prashnex API listening",
      port: env.PORT,
      env: env.NODE_ENV,
    }),
  );
}

void start();
