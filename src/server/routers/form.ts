import { z } from "zod";
import { router, publicProcedure, adminProcedure, protectedProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";

const fieldSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "textarea", "number", "date", "select", "multi_select", "file", "checkbox", "phone", "email"]),
  label: z.string(),
  placeholder: z.string().optional(),
  required: z.boolean(),
  order: z.number(),
  options: z.array(z.string()).optional(),
  validation: z.record(z.string(), z.unknown()).optional(),
  helpText: z.string().optional(),
  section: z.string().optional(),
});

export const formRouter = router({
  createSchema: adminProcedure
    .input(z.object({ name: z.string(), fields: z.array(fieldSchema) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.formSchema.create({
        data: {
          clubId: ctx.clubId,
          name: input.name,
          fields: input.fields as unknown as import("@/generated/prisma/internal/prismaNamespace").InputJsonValue,
          createdById: ctx.adminUser.id,
        },
      });
    }),

  getSchema: publicProcedure
    .input(z.object({ schemaId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.formSchema.findUnique({ where: { id: input.schemaId } });
    }),

  submit: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        formSchemaId: z.string(),
        data: z.record(z.string(), z.unknown()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.session.user?.email) throw new TRPCError({ code: "UNAUTHORIZED" });

      const dbUser = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
      if (!dbUser) throw new TRPCError({ code: "NOT_FOUND" });

      const event = await ctx.prisma.selectionEvent.findUnique({
        where: { id: input.eventId },
      });
      if (!event || event.status !== "OPEN") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Registration is not open" });
      }

      // Idempotent — return existing if already submitted
      const existing = await ctx.prisma.formSubmission.findUnique({
        where: { eventId_userId: { eventId: input.eventId, userId: dbUser.id } },
      });
      if (existing) return existing;

      return ctx.prisma.formSubmission.create({
        data: {
          clubId: event.clubId,
          eventId: input.eventId,
          userId: dbUser.id,
          formSchemaId: input.formSchemaId,
          data: input.data as import("@/generated/prisma/internal/prismaNamespace").InputJsonValue,
        },
      });
    }),

  getMySubmission: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.session.user?.email) return null;
      const dbUser = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
      if (!dbUser) return null;
      return ctx.prisma.formSubmission.findUnique({
        where: { eventId_userId: { eventId: input.eventId, userId: dbUser.id } },
        include: { event: true },
      });
    }),

  listMySubmissions: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user?.email) return [];
    const dbUser = await ctx.prisma.user.findUnique({ where: { email: ctx.session.user.email } });
    if (!dbUser || !ctx.clubId) return [];
    return ctx.prisma.formSubmission.findMany({
      where: { userId: dbUser.id, clubId: ctx.clubId },
      include: { event: true },
      orderBy: { submittedAt: "desc" },
    });
  }),
});
