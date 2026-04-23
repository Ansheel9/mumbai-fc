import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { generateCardNumber } from "@/lib/utils";

export const playerRouter = router({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(8),
        displayName: z.string().min(2),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.clubId) throw new TRPCError({ code: "NOT_FOUND", message: "Club not found" });

      const existing = await ctx.prisma.user.findUnique({ where: { email: input.email } });
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "Email already registered" });

      const passwordHash = await bcrypt.hash(input.password, 12);

      const user = await ctx.prisma.user.create({
        data: {
          email: input.email,
          displayName: input.displayName,
          passwordHash,
          authProvider: "EMAIL",
          isVerified: true, // Phase 0: auto-verify; Phase 1+ adds email verification
        },
      });

      await ctx.prisma.clubMembership.create({
        data: { clubId: ctx.clubId, userId: user.id, role: "PLAYER" },
      });

      return { success: true, userId: user.id };
    }),

  getMyProfile: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email) throw new TRPCError({ code: "UNAUTHORIZED" });
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email },
      include: {
        memberships: {
          where: { clubId: ctx.clubId ?? undefined },
          include: { selectionEvent: true },
        },
        membershipCards: { where: { clubId: ctx.clubId ?? undefined } },
      },
    });
    if (!user) throw new TRPCError({ code: "NOT_FOUND" });
    return user;
  }),

  getMembershipCard: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email || !ctx.clubId) return null;
    const user = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
    if (!user) return null;
    return ctx.prisma.membershipCard.findUnique({
      where: { clubId_userId: { clubId: ctx.clubId, userId: user.id } },
    });
  }),

  getNotifications: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email || !ctx.clubId) return [];
    const user = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
    if (!user) return [];

    const membership = await ctx.prisma.clubMembership.findUnique({
      where: { clubId_userId: { clubId: ctx.clubId, userId: user.id } },
    });

    return ctx.prisma.notification.findMany({
      where: {
        clubId: ctx.clubId,
        OR: [
          { target: "ALL_PLAYERS" },
          { target: "SELECTED_PLAYERS", club: { memberships: { some: { userId: user.id, role: "SELECTED_PLAYER" } } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }),

  getMySelectionStatus: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email || !ctx.clubId) return [];
    const user = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
    if (!user) return [];
    return ctx.prisma.formSubmission.findMany({
      where: { userId: user.id, clubId: ctx.clubId },
      include: { event: true },
      orderBy: { submittedAt: "desc" },
    });
  }),

  upgradeToSelected: adminProcedure
    .input(z.object({ userId: z.string(), eventId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.clubMembership.upsert({
        where: { clubId_userId: { clubId: ctx.clubId, userId: input.userId } },
        create: {
          clubId: ctx.clubId,
          userId: input.userId,
          role: "SELECTED_PLAYER",
          grantedById: ctx.adminUser.id,
          selectionEventId: input.eventId,
        },
        update: { role: "SELECTED_PLAYER", selectionEventId: input.eventId },
      });

      // Issue membership card if not already exists
      const club = await ctx.prisma.club.findUnique({ where: { id: ctx.clubId } });
      const existing = await ctx.prisma.membershipCard.findUnique({
        where: { clubId_userId: { clubId: ctx.clubId, userId: input.userId } },
      });
      if (!existing && club) {
        const user = await ctx.prisma.user.findUnique({ where: { id: input.userId } });
        await ctx.prisma.membershipCard.create({
          data: {
            clubId: ctx.clubId,
            userId: input.userId,
            cardNumber: generateCardNumber(),
            validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            cardData: {
              playerName: user?.displayName ?? "",
              clubName: club.name,
              clubFullName: club.fullName,
            },
          },
        });
      }

      return { success: true };
    }),

  getMySchedule: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email || !ctx.clubId) return [];
    const user = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
    if (!user) return [];
    return ctx.prisma.selectedAthlete.findMany({
      where: { userId: user.id },
      include: { event: true },
      orderBy: { event: { eventStartDate: "asc" } },
    });
  }),

  listMembers: adminProcedure.query(async ({ ctx }) => {
    return ctx.prisma.clubMembership.findMany({
      where: { clubId: ctx.clubId, isActive: true },
      include: { user: true },
      orderBy: { grantedAt: "desc" },
    });
  }),
});
