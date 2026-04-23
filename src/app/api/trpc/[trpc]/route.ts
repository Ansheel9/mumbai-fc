import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { type NextRequest } from "next/server";
import { appRouter } from "@/server/routers";
import { createContext } from "@/server/trpc";
import * as Sentry from "@sentry/nextjs";

const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createContext(req),
    onError: ({ path, error, ctx }) => {
      if (error.code !== "UNAUTHORIZED" && error.code !== "FORBIDDEN") {
        Sentry.withScope((scope) => {
          scope.setTag("club_id", (ctx as { clubSlug?: string })?.clubSlug ?? process.env.NEXT_PUBLIC_CLUB_SLUG ?? "unknown");
          scope.setTag("trpc_path", path ?? "unknown");
          Sentry.captureException(error);
        });
      }
      if (process.env.NODE_ENV === "development") {
        console.error(`tRPC error on ${path}:`, error);
      }
    },
  });

export { handler as GET, handler as POST };
