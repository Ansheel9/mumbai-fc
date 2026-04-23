import { router, publicProcedure, adminProcedure } from "@/server/trpc";
import { z } from "zod";

export const clubRouter = router({
  getPublicInfo: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.clubId) return null;
    return ctx.prisma.club.findUnique({ where: { id: ctx.clubId } });
  }),

  getOfficialBearers: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.clubId) return [];
    return ctx.prisma.officialBearer.findMany({
      where: { clubId: ctx.clubId, isCurrent: true },
    });
  }),

  getNationalAthletes: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.clubId) return [];
    return ctx.prisma.nationalAthlete.findMany({
      where: { clubId: ctx.clubId, isActive: true },
    });
  }),

  getFinancialRecords: publicProcedure
    .input(z.object({ fiscalYear: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.clubId) return [];
      return ctx.prisma.financialRecord.findMany({
        where: {
          clubId: ctx.clubId,
          isPublished: true,
          ...(input.fiscalYear ? { fiscalYear: input.fiscalYear } : {}),
        },
        orderBy: { fiscalYear: "desc" },
      });
    }),

  getFundsReceived: publicProcedure
    .input(z.object({ fiscalYear: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.clubId) return [];
      return ctx.prisma.fundsReceived.findMany({
        where: {
          clubId: ctx.clubId,
          ...(input.fiscalYear ? { fiscalYear: input.fiscalYear } : {}),
        },
        orderBy: { dateReceived: "desc" },
      });
    }),

  getAdminPermissions: adminProcedure.query(async ({ ctx }) => {
    return ctx.prisma.adminPermission.findMany({
      where: { clubId: ctx.clubId, isActive: true },
    });
  }),

  addAdminPermission: adminProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.adminPermission.upsert({
        where: { clubId_email: { clubId: ctx.clubId, email: input.email } },
        create: { clubId: ctx.clubId, email: input.email, grantedById: ctx.adminUser.id },
        update: { isActive: true },
      });
    }),

  removeAdminPermission: adminProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.adminPermission.update({
        where: { clubId_email: { clubId: ctx.clubId, email: input.email } },
        data: { isActive: false },
      });
    }),

  // ── Financial Admin ────────────────────────────────────────────────────────

  getAllFinancialRecords: adminProcedure
    .input(z.object({ fiscalYear: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.financialRecord.findMany({
        where: {
          clubId: ctx.clubId,
          ...(input.fiscalYear ? { fiscalYear: input.fiscalYear } : {}),
        },
        orderBy: [{ fiscalYear: "desc" }, { recordType: "asc" }],
      });
    }),

  getAllFundsReceived: adminProcedure
    .input(z.object({ fiscalYear: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.fundsReceived.findMany({
        where: {
          clubId: ctx.clubId,
          ...(input.fiscalYear ? { fiscalYear: input.fiscalYear } : {}),
        },
        orderBy: { dateReceived: "desc" },
      });
    }),

  upsertFinancialRecord: adminProcedure
    .input(
      z.object({
        id: z.string().optional(),
        fiscalYear: z.string(),
        recordType: z.enum(["BALANCE_SHEET", "INCOME_EXPENDITURE"]),
        data: z.any(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, fiscalYear, recordType, data } = input;
      if (id) {
        return ctx.prisma.financialRecord.update({
          where: { id },
          data: { data, updatedById: ctx.adminUser.id },
        });
      }
      return ctx.prisma.financialRecord.create({
        data: {
          clubId: ctx.clubId,
          fiscalYear,
          recordType,
          data,
          updatedById: ctx.adminUser.id,
        },
      });
    }),

  toggleFinancialPublish: adminProcedure
    .input(z.object({ id: z.string(), publish: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.financialRecord.update({
        where: { id: input.id },
        data: {
          isPublished: input.publish,
          publishedAt: input.publish ? new Date() : null,
          updatedById: ctx.adminUser.id,
        },
      });
    }),

  addFundReceived: adminProcedure
    .input(
      z.object({
        fiscalYear: z.string(),
        amount: z.number().positive(),
        currency: z.string().default("INR"),
        source: z.string().min(1),
        dateReceived: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.fundsReceived.create({
        data: {
          clubId: ctx.clubId,
          fiscalYear: input.fiscalYear,
          amount: input.amount,
          currency: input.currency,
          source: input.source,
          dateReceived: new Date(input.dateReceived),
          notes: input.notes,
        },
      });
    }),

  deleteFundReceived: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.fundsReceived.delete({ where: { id: input.id } });
    }),

  // ── Governance Admin ───────────────────────────────────────────────────────

  getGovernanceAdminData: adminProcedure.query(async ({ ctx }) => {
    const [club, bearers] = await Promise.all([
      ctx.prisma.club.findUnique({ where: { id: ctx.clubId } }),
      ctx.prisma.officialBearer.findMany({
        where: { clubId: ctx.clubId },
        orderBy: [{ isCurrent: "desc" }, { termStart: "desc" }],
      }),
    ]);
    return { club, bearers };
  }),

  updateClubCompliance: adminProcedure
    .input(
      z.object({
        wadaComplianceText: z.string().optional(),
        ageFraudMeasuresText: z.string().optional(),
        constitutionUrl: z.string().url().optional().or(z.literal("")),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.club.update({
        where: { id: ctx.clubId },
        data: {
          ...(input.wadaComplianceText !== undefined ? { wadaComplianceText: input.wadaComplianceText } : {}),
          ...(input.ageFraudMeasuresText !== undefined ? { ageFraudMeasuresText: input.ageFraudMeasuresText } : {}),
          ...(input.constitutionUrl !== undefined ? { constitutionUrl: input.constitutionUrl || null } : {}),
        },
      });
    }),

  upsertOfficialBearer: adminProcedure
    .input(
      z.object({
        id: z.string().optional(),
        name: z.string().min(1),
        role: z.string().min(1),
        email: z.string().email().optional().or(z.literal("")),
        termStart: z.string(),
        termEnd: z.string().optional().or(z.literal("")),
        isCurrent: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, termStart, termEnd, email, ...rest } = input;
      const data = {
        ...rest,
        email: email || null,
        termStart: new Date(termStart),
        termEnd: termEnd ? new Date(termEnd) : null,
      };
      if (id) {
        return ctx.prisma.officialBearer.update({ where: { id }, data });
      }
      return ctx.prisma.officialBearer.create({
        data: { ...data, clubId: ctx.clubId },
      });
    }),

  deleteOfficialBearer: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.officialBearer.delete({ where: { id: input.id } });
    }),
});
