import { router } from "@/server/trpc";
import { clubRouter } from "./club";
import { selectionRouter } from "./selection";
import { formRouter } from "./form";
import { playerRouter } from "./player";

export const appRouter = router({
  club: clubRouter,
  selection: selectionRouter,
  form: formRouter,
  player: playerRouter,
});

export type AppRouter = typeof appRouter;
