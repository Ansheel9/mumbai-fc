import { initTRPC, TRPCError } from "@trpc/server";
import { type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import superjson from "superjson";

export async function createContext(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const clubSlug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug: clubSlug } });

  return {
    session,
    clubId: club?.id ?? null,
    clubSlug,
    prisma,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({ transformer: superjson });

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, session: ctx.session as NonNullable<typeof ctx.session>, user: ctx.session.user } });
});

export const adminProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.email) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  if (!ctx.clubId) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Club not found" });
  }
  const perm = await prisma.adminPermission.findFirst({
    where: { clubId: ctx.clubId, email: ctx.session.user.email, isActive: true },
  });
  if (!perm) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin of this club" });
  }
  const user = await prisma.user.findUnique({ where: { email: ctx.session.user.email } });
  if (!user) throw new TRPCError({ code: "NOT_FOUND" });

  return next({ ctx: { ...ctx, adminUser: user, clubId: ctx.clubId } });
});
