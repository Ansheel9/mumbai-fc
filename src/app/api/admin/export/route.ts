import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ExcelJS from "exceljs";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const eventId = req.nextUrl.searchParams.get("eventId");
  if (!eventId) return NextResponse.json({ error: "Missing eventId" }, { status: 400 });

  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });

  // Verify admin
  const perm = await prisma.adminPermission.findFirst({
    where: { clubId: club.id, email: session.user.email, isActive: true },
  });
  if (!perm) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const event = await prisma.selectionEvent.findUnique({
    where: { id: eventId, clubId: club.id },
  });
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  const submissions = await prisma.formSubmission.findMany({
    where: { eventId },
    include: { user: true, formSchema: true },
    orderBy: { submittedAt: "asc" },
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Submissions");

  // Determine columns from form schema
  const schema = submissions[0]?.formSchema;
  const fields = (schema?.fields as { id: string; label: string }[] | undefined) ?? [];

  const headers = [
    { header: "Submission ID", key: "id", width: 20 },
    { header: "Player Name", key: "name", width: 25 },
    { header: "Email", key: "email", width: 30 },
    { header: "Status", key: "status", width: 12 },
    { header: "Submitted At", key: "submittedAt", width: 20 },
    { header: "Review Notes", key: "reviewNotes", width: 30 },
    ...fields.map((f) => ({ header: f.label, key: `field_${f.id}`, width: 20 })),
  ];

  sheet.columns = headers;

  // Style header row
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF003087" } };

  // Add data rows
  for (const sub of submissions) {
    const data = sub.data as Record<string, unknown>;
    const row: Record<string, unknown> = {
      id: sub.id,
      name: sub.user.displayName,
      email: sub.user.email,
      status: sub.status,
      submittedAt: sub.submittedAt.toISOString().split("T")[0],
      reviewNotes: sub.reviewNotes ?? "",
    };
    for (const f of fields) {
      row[`field_${f.id}`] = String(data[f.id] ?? "");
    }
    sheet.addRow(row);
  }

  // Alternate row colours
  sheet.eachRow((row, rowNum) => {
    if (rowNum > 1 && rowNum % 2 === 0) {
      row.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F4FF" } };
      });
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="submissions-${eventId}.xlsx"`,
    },
  });
}
