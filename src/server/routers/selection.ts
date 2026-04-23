import { z } from "zod";
import { router, publicProcedure, adminProcedure, protectedProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";

export const selectionRouter = router({
  listEvents: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.clubId) return [];
    return ctx.prisma.selectionEvent.findMany({
      where: { clubId: ctx.clubId, status: { not: "DRAFT" } },
      orderBy: { eventStartDate: "desc" },
      include: { _count: { select: { submissions: true } } },
    });
  }),

  getEvent: publicProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const event = await ctx.prisma.selectionEvent.findUnique({
        where: { id: input.eventId },
        include: {
          formSchema: true,
          selectedAthletes: { include: { user: true } },
          _count: { select: { submissions: true } },
        },
      });
      if (!event || event.clubId !== ctx.clubId) throw new TRPCError({ code: "NOT_FOUND" });
      return event;
    }),

  createEvent: adminProcedure
    .input(
      z.object({
        title: z.string().min(3),
        eventType: z.enum(["SELECTION_TRIAL", "COMPETITION", "TRAINING_CAMP", "OTHER"]),
        description: z.string().min(10),
        selectionCriteria: z.string().optional(),
        trialDate: z.string().optional(),
        trialVenue: z.string().optional(),
        trialVenueAddress: z.string().optional(),
        eventStartDate: z.string(),
        eventEndDate: z.string(),
        deadline: z.string().optional(),
        coverImageUrl: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.prisma.selectionEvent.create({
        data: {
          clubId: ctx.clubId,
          title: input.title,
          eventType: input.eventType,
          description: input.description,
          selectionCriteria: input.selectionCriteria,
          trialDate: input.trialDate ? new Date(input.trialDate) : undefined,
          trialVenue: input.trialVenue,
          trialVenueAddress: input.trialVenueAddress,
          eventStartDate: new Date(input.eventStartDate),
          eventEndDate: new Date(input.eventEndDate),
          deadline: input.deadline ? new Date(input.deadline) : undefined,
          coverImageUrl: input.coverImageUrl,
          status: "DRAFT",
        },
      });

      await ctx.prisma.changeLog.create({
        data: {
          clubId: ctx.clubId,
          entityType: "SelectionEvent",
          entityId: event.id,
          action: "CREATE",
          diff: { created: input },
          performedById: ctx.adminUser.id,
        },
      });

      return event;
    }),

  updateEvent: adminProcedure
    .input(z.object({ eventId: z.string(), status: z.enum(["DRAFT", "OPEN", "CLOSED", "COMPLETED"]).optional(), formSchemaId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.selectionEvent.update({
        where: { id: input.eventId, clubId: ctx.clubId },
        data: {
          status: input.status,
          formSchemaId: input.formSchemaId,
        },
      });
    }),

  getSubmissions: adminProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const submissions = await ctx.prisma.formSubmission.findMany({
        where: { eventId: input.eventId, clubId: ctx.clubId },
        include: { user: true, formSchema: true },
        orderBy: { submittedAt: "desc" },
      });

      const stats = {
        total: submissions.length,
        pending: submissions.filter((s) => s.status === "PENDING").length,
        approved: submissions.filter((s) => s.status === "APPROVED").length,
        rejected: submissions.filter((s) => s.status === "REJECTED").length,
        waitlisted: submissions.filter((s) => s.status === "WAITLISTED").length,
      };

      return { submissions, stats };
    }),

  reviewSubmission: adminProcedure
    .input(
      z.object({
        submissionId: z.string(),
        status: z.enum(["APPROVED", "REJECTED", "WAITLISTED", "PENDING"]),
        reviewNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.prisma.formSubmission.update({
        where: { id: input.submissionId, clubId: ctx.clubId },
        data: {
          status: input.status,
          reviewNotes: input.reviewNotes,
          reviewedById: ctx.adminUser.id,
          reviewedAt: new Date(),
        },
        include: { user: true },
      });

      // If approved, upgrade membership to SELECTED_PLAYER
      if (input.status === "APPROVED") {
        await ctx.prisma.clubMembership.upsert({
          where: { clubId_userId: { clubId: ctx.clubId, userId: submission.userId } },
          create: {
            clubId: ctx.clubId,
            userId: submission.userId,
            role: "SELECTED_PLAYER",
            selectionEventId: submission.eventId,
            grantedById: ctx.adminUser.id,
          },
          update: { role: "SELECTED_PLAYER", selectionEventId: submission.eventId },
        });
      }

      return submission;
    }),

  addSelectedAthlete: adminProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
        role: z.enum(["ATHLETE", "SUPPORT_STAFF", "OFFICIAL"]),
        idCardNumber: z.string().optional(),
        idCardValidity: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.selectedAthlete.upsert({
        where: { eventId_userId: { eventId: input.eventId, userId: input.userId } },
        create: {
          clubId: ctx.clubId,
          eventId: input.eventId,
          userId: input.userId,
          role: input.role,
          idCardNumber: input.idCardNumber,
          idCardValidity: input.idCardValidity ? new Date(input.idCardValidity) : undefined,
        },
        update: {
          role: input.role,
          idCardNumber: input.idCardNumber,
          idCardValidity: input.idCardValidity ? new Date(input.idCardValidity) : undefined,
        },
      });
    }),
});
