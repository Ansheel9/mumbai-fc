import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding Mumbai FC...");

  // ── Club ──────────────────────────────────────────────────────────────────
  const club = await prisma.club.upsert({
    where: { slug: "mumbai-fc" },
    update: {},
    create: {
      slug: "mumbai-fc",
      name: "Mumbai FC",
      fullName: "Mumbai Football Club District Association",
      tagline: "Unity in Diversity, Excellence on the Field",
      heroImageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1920&q=80",
      foundedYear: 1987,
      address: "Football House, Andheri Sports Complex, Mumbai 400058",
      email: "info@mumbaifc.in",
      phone: "+91 22 2673 4500",
      websiteColor: "#003087",
      affiliatedUnit: "All India Football Federation (AIFF)",
      registrationNumber: "AIFF/DIST/MH/001/1987",
      nationalBody: "All India Football Federation",
      wadaComplianceText:
        "Mumbai FC is fully compliant with the World Anti-Doping Agency (WADA) and National Anti-Doping Agency (NADA) codes. All registered athletes undergo mandatory anti-doping education. Random testing is conducted as per NADA guidelines. Any violation is treated with zero tolerance.",
      ageFraudMeasuresText:
        "Mumbai FC employs rigorous age verification protocols including Aadhaar-based identity verification, radiological age assessment for under-age categories, and cross-referencing with school/birth certificates. All documents are verified by authorised officials before selection.",
      lastContentUpdatedAt: new Date(),
    },
  });
  console.log("✓ Club created:", club.name);

  // ── Admin User ────────────────────────────────────────────────────────────
  const adminEmail = "admin@mumbaifc.in";
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      displayName: "Rahul Sharma",
      authProvider: "EMAIL",
      passwordHash: await bcrypt.hash("Admin@123", 12),
      isVerified: true,
    },
  });
  await prisma.adminPermission.upsert({
    where: { clubId_email: { clubId: club.id, email: adminEmail } },
    update: {},
    create: { clubId: club.id, email: adminEmail, grantedById: adminUser.id },
  });
  await prisma.clubMembership.upsert({
    where: { clubId_userId: { clubId: club.id, userId: adminUser.id } },
    update: {},
    create: { clubId: club.id, userId: adminUser.id, role: "ADMIN" },
  });
  // Also grant admin permission to the developer's Google account
  await prisma.adminPermission.upsert({
    where: { clubId_email: { clubId: club.id, email: "ansheelb@gmail.com" } },
    update: {},
    create: { clubId: club.id, email: "ansheelb@gmail.com", grantedById: adminUser.id },
  });
  console.log("✓ Admin user:", adminEmail, "(password: Admin@123)");
  console.log("✓ Google admin: ansheelb@gmail.com");

  // ── Office Bearers ────────────────────────────────────────────────────────
  const bearers = [
    { name: "Prashant Mehta", role: "President", email: "president@mumbaifc.in" },
    { name: "Sunita Patil", role: "Secretary General", email: "secretary@mumbaifc.in" },
    { name: "Rajesh Kadam", role: "Treasurer", email: "treasurer@mumbaifc.in" },
    { name: "Ananya Desai", role: "Technical Director", email: "technical@mumbaifc.in" },
    { name: "Vikram Nair", role: "Youth Development Head", email: "youth@mumbaifc.in" },
    { name: "Deepa Kulkarni", role: "Women's Football Coordinator", email: "womens@mumbaifc.in" },
  ];
  for (const b of bearers) {
    await prisma.officialBearer.upsert({
      where: { id: `bearer-${b.role.replace(/\s/g, "-").toLowerCase()}` },
      update: {},
      create: {
        id: `bearer-${b.role.replace(/\s/g, "-").toLowerCase()}`,
        clubId: club.id,
        name: b.name,
        role: b.role,
        email: b.email,
        termStart: new Date("2023-04-01"),
        termEnd: new Date("2027-03-31"),
        isCurrent: true,
      },
    });
  }
  console.log("✓ Office bearers seeded");

  // ── National Athletes ─────────────────────────────────────────────────────
  const athletes = [
    { name: "Arjun Thakur", card: "AIFF-ATH-2024-001", sport: "Football (Striker)", validity: "2027-12-31" },
    { name: "Priya Wagh", card: "AIFF-ATH-2024-002", sport: "Football (Goalkeeper)", validity: "2027-12-31" },
    { name: "Suresh Bankar", card: "AIFF-ATH-2024-003", sport: "Football (Defender)", validity: "2027-06-30" },
    { name: "Meera Joshi", card: "AIFF-ATH-2023-004", sport: "Football (Midfielder)", validity: "2027-06-30" },
  ];
  for (const a of athletes) {
    await prisma.nationalAthlete.upsert({
      where: { id: `athlete-${a.card}` },
      update: { idCardValidity: new Date(a.validity), isActive: new Date(a.validity) > new Date() },
      create: {
        id: `athlete-${a.card}`,
        clubId: club.id,
        name: a.name,
        idCardNumber: a.card,
        idCardValidity: new Date(a.validity),
        sport: a.sport,
        isActive: new Date(a.validity) > new Date(),
      },
    });
  }
  console.log("✓ National athletes seeded");

  // ── Financial Records ─────────────────────────────────────────────────────
  await prisma.financialRecord.upsert({
    where: { id: "fin-bs-2024" },
    update: {},
    create: {
      id: "fin-bs-2024",
      clubId: club.id,
      fiscalYear: "2023-24",
      recordType: "BALANCE_SHEET",
      isPublished: true,
      publishedAt: new Date("2024-09-30"),
      data: {
        assets: [
          { label: "Cash and Bank Balances", amount: 1245000 },
          { label: "Fixed Deposits", amount: 3500000 },
          { label: "Sports Equipment", amount: 875000 },
          { label: "Furniture & Fixtures", amount: 245000 },
          { label: "Receivables", amount: 120000 },
        ],
        liabilities: [
          { label: "Payables to Vendors", amount: 245000 },
          { label: "Salary Payable", amount: 180000 },
          { label: "TDS Payable", amount: 35000 },
          { label: "Reserve Fund", amount: 5525000 },
        ],
        totalAssets: 5985000,
        totalLiabilities: 5985000,
      },
      updatedById: adminUser.id,
    },
  });

  await prisma.financialRecord.upsert({
    where: { id: "fin-ie-2024" },
    update: {},
    create: {
      id: "fin-ie-2024",
      clubId: club.id,
      fiscalYear: "2023-24",
      recordType: "INCOME_EXPENDITURE",
      isPublished: true,
      publishedAt: new Date("2024-09-30"),
      data: {
        income: [
          { label: "Government Grant (SAI)", amount: 2500000 },
          { label: "AIFF Development Fund", amount: 800000 },
          { label: "Registration Fees", amount: 125000 },
          { label: "Sponsorships", amount: 450000 },
          { label: "Interest Income", amount: 175000 },
        ],
        expenditure: [
          { label: "Player Salaries & Allowances", amount: 1850000 },
          { label: "Tournament & Competition Expenses", amount: 680000 },
          { label: "Training Equipment", amount: 245000 },
          { label: "Infrastructure Maintenance", amount: 320000 },
          { label: "Administrative Expenses", amount: 285000 },
          { label: "Medical & Insurance", amount: 195000 },
          { label: "Youth Development Programs", amount: 475000 },
        ],
        totalIncome: 4050000,
        totalExpenditure: 4050000,
        surplus: 0,
      },
      updatedById: adminUser.id,
    },
  });

  await prisma.fundsReceived.createMany({
    skipDuplicates: true,
    data: [
      { id: "funds-1", clubId: club.id, fiscalYear: "2023-24", amount: 2500000, source: "Sports Authority of India (SAI)", dateReceived: new Date("2023-06-15"), notes: "Annual development grant" },
      { id: "funds-2", clubId: club.id, fiscalYear: "2023-24", amount: 800000, source: "All India Football Federation (AIFF)", dateReceived: new Date("2023-08-01"), notes: "Grassroots development fund" },
      { id: "funds-3", clubId: club.id, fiscalYear: "2023-24", amount: 450000, source: "Tata Motors Corporate CSR", dateReceived: new Date("2023-10-20"), notes: "Youth programme sponsorship" },
    ],
  });
  console.log("✓ Financial records seeded");

  // ── Selection Event ───────────────────────────────────────────────────────
  const formSchema = await prisma.formSchema.upsert({
    where: { id: "schema-u19-2025" },
    update: {},
    create: {
      id: "schema-u19-2025",
      clubId: club.id,
      name: "U-19 State Championship Registration",
      createdById: adminUser.id,
      fields: [
        { id: "f1", type: "text", label: "Full Name", placeholder: "As per Aadhaar card", required: true, order: 1, section: "Personal Details" },
        { id: "f2", type: "date", label: "Date of Birth", required: true, order: 2, section: "Personal Details" },
        { id: "f3", type: "text", label: "Aadhaar Number", placeholder: "12-digit Aadhaar number", required: true, order: 3, section: "Personal Details" },
        { id: "f4", type: "select", label: "Playing Position", required: true, order: 4, options: ["Goalkeeper", "Defender", "Midfielder", "Striker"], section: "Football Details" },
        { id: "f5", type: "number", label: "Years of Playing Experience", required: true, order: 5, section: "Football Details" },
        { id: "f6", type: "text", label: "Previous Club/School", placeholder: "Name of previous club or school team", required: false, order: 6, section: "Football Details" },
        { id: "f7", type: "phone", label: "Mobile Number", required: true, order: 7, section: "Contact Details" },
        { id: "f8", type: "text", label: "Emergency Contact Name", required: true, order: 8, section: "Contact Details" },
        { id: "f9", type: "phone", label: "Emergency Contact Number", required: true, order: 9, section: "Contact Details" },
      ],
    },
  });

  const selectionEvent = await prisma.selectionEvent.upsert({
    where: { id: "event-u19-2025" },
    update: {
      selectionCriteria: "1. Age: Born between 1 Jan 2007 and 31 Dec 2010 (as of 1 Jan 2026)\n2. Citizenship: Indian national\n3. Residential: Must have resided in Mumbai district for minimum 2 years\n4. Medical: Must be medically fit, verified by club doctor\n5. Academic: Must produce No-Objection Certificate from school/college\n6. Anti-doping: Must comply with NADA guidelines and complete anti-doping awareness module",
      trialDate: new Date("2026-07-15T08:00:00"),
      eventStartDate: new Date("2026-09-01"),
      eventEndDate: new Date("2026-09-10"),
      announcedAt: new Date("2026-01-10"),
      deadline: new Date("2026-07-01"),
    },
    create: {
      id: "event-u19-2025",
      clubId: club.id,
      title: "Maharashtra U-19 State Championship – Mumbai District Trials",
      eventType: "SELECTION_TRIAL",
      description:
        "Mumbai Football Club District Association invites eligible male players aged 16–19 years to register for the Maharashtra U-19 State Championship selection trials. Selected players will represent Mumbai District at the Maharashtra State Championship to be held in Pune.",
      selectionCriteria:
        "1. Age: Born between 1 Jan 2007 and 31 Dec 2010 (as of 1 Jan 2026)\n2. Citizenship: Indian national\n3. Residential: Must have resided in Mumbai district for minimum 2 years\n4. Medical: Must be medically fit, verified by club doctor\n5. Academic: Must produce No-Objection Certificate from school/college\n6. Anti-doping: Must comply with NADA guidelines and complete anti-doping awareness module",
      trialDate: new Date("2026-07-15T08:00:00"),
      trialVenue: "Cooperage Football Ground",
      trialVenueAddress: "Cooperage Road, Colaba, Mumbai 400001",
      eventStartDate: new Date("2026-09-01"),
      eventEndDate: new Date("2026-09-10"),
      announcedAt: new Date("2026-01-10"),
      deadline: new Date("2026-07-01"),
      status: "OPEN",
      coverImageUrl: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&q=80",
      formSchemaId: formSchema.id,
    },
  });
  console.log("✓ Selection event seeded:", selectionEvent.title);

  // ── Past Event (Completed) ────────────────────────────────────────────────
  const pastEvent = await prisma.selectionEvent.upsert({
    where: { id: "event-u17-2024" },
    update: {},
    create: {
      id: "event-u17-2024",
      clubId: club.id,
      title: "Maharashtra U-17 State Championship – Mumbai District Trials 2024",
      eventType: "SELECTION_TRIAL",
      description: "Selection trials for the Maharashtra U-17 State Championship held in Nagpur.",
      selectionCriteria: "Age 14–16 years, Mumbai District resident, Indian national.",
      trialDate: new Date("2024-06-20"),
      trialVenue: "Cooperage Football Ground",
      trialVenueAddress: "Cooperage Road, Colaba, Mumbai 400001",
      eventStartDate: new Date("2024-08-15"),
      eventEndDate: new Date("2024-08-22"),
      announcedAt: new Date("2023-12-01"),
      status: "COMPLETED",
      isConcluded: true,
      concludedAt: new Date("2024-08-22"),
      expenditurePublishedAt: new Date("2024-09-05"),
    },
  });

  // Selected athletes for past event
  const pastAthletesData = [
    { name: "Rohan Pawar", email: "rohan.pawar@example.com" },
    { name: "Sachin Yadav", email: "sachin.yadav@example.com" },
    { name: "Aakash Tiwari", email: "aakash.tiwari@example.com" },
  ];
  for (let i = 0; i < pastAthletesData.length; i++) {
    const a = pastAthletesData[i];
    const u = await prisma.user.upsert({
      where: { email: a.email },
      update: {},
      create: { email: a.email, displayName: a.name, authProvider: "EMAIL", isVerified: true, passwordHash: await bcrypt.hash("Player@123", 12) },
    });
    await prisma.selectedAthlete.upsert({
      where: { eventId_userId: { eventId: pastEvent.id, userId: u.id } },
      update: {},
      create: {
        clubId: club.id,
        eventId: pastEvent.id,
        userId: u.id,
        role: "ATHLETE",
        idCardNumber: `AIFF-U17-2024-00${i + 1}`,
        idCardValidity: new Date("2026-12-31"),
        airfareInr: 8500,
        boardingInr: 3200,
        lodgingInr: 6400,
        daInr: 4800,
      },
    });
  }
  // Give Rohan Pawar SELECTED_PLAYER membership + card
  const rohanUser = await prisma.user.findUnique({ where: { email: "rohan.pawar@example.com" } });
  if (rohanUser) {
    await prisma.clubMembership.upsert({
      where: { clubId_userId: { clubId: club.id, userId: rohanUser.id } },
      update: { role: "SELECTED_PLAYER", selectionEventId: pastEvent.id },
      create: {
        clubId: club.id,
        userId: rohanUser.id,
        role: "SELECTED_PLAYER",
        grantedById: adminUser.id,
        selectionEventId: pastEvent.id,
      },
    });
    await prisma.membershipCard.upsert({
      where: { clubId_userId: { clubId: club.id, userId: rohanUser.id } },
      update: {},
      create: {
        clubId: club.id,
        userId: rohanUser.id,
        cardNumber: "MFC-SP-2024-001",
        issuedAt: new Date("2024-08-25"),
        validUntil: new Date("2026-12-31"),
        cardData: {
          playerName: "Rohan Pawar",
          event: "Maharashtra U-17 State Championship 2024",
          position: "ATHLETE",
          idCardNumber: "AIFF-U17-2024-001",
        },
      },
    });
    console.log("✓ Rohan Pawar: SELECTED_PLAYER membership + card");
  }

  console.log("✓ Past event with selected athletes seeded");

  // ── Content Blocks (Homepage) ─────────────────────────────────────────────
  const contentBlocks = [
    { page: "HOME" as const, sectionKey: "hero_headline", contentType: "TEXT" as const, value: "Mumbai Football Club" },
    { page: "HOME" as const, sectionKey: "hero_subheadline", contentType: "TEXT" as const, value: "Developing champions for Maharashtra since 1987" },
    { page: "HOME" as const, sectionKey: "about_title", contentType: "TEXT" as const, value: "About Mumbai FC" },
    { page: "HOME" as const, sectionKey: "about_text", contentType: "RICHTEXT" as const, value: JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Mumbai Football Club District Association is the premier football governing body for Mumbai District, affiliated with the All India Football Federation (AIFF). Founded in 1987, we have been nurturing football talent across Mumbai for over three decades, producing players who have represented Maharashtra at national competitions." }] }] }) },
    { page: "HOME" as const, sectionKey: "sponsors", contentType: "JSON" as const, value: JSON.stringify([{ name: "Tata Motors", logoUrl: "https://via.placeholder.com/120x60" }, { name: "HDFC Bank", logoUrl: "https://via.placeholder.com/120x60" }]) },
    { page: "GOVERNANCE" as const, sectionKey: "selection_committee", contentType: "JSON" as const, value: JSON.stringify([{ name: "Subramaniam Pillai", role: "Chief Selector", qualification: "AFC B Licence Coach" }, { name: "Maria D'Souza", role: "Selector", qualification: "AIFF D Licence Coach" }, { name: "Ramesh Gaikwad", role: "Selector", qualification: "Former State Player" }]) },
  ];
  for (const cb of contentBlocks) {
    await prisma.contentBlock.upsert({
      where: { clubId_page_sectionKey: { clubId: club.id, page: cb.page, sectionKey: cb.sectionKey } },
      update: {},
      create: { clubId: club.id, ...cb, updatedById: adminUser.id },
    });
  }
  console.log("✓ Content blocks seeded");

  console.log("\n✅ Mumbai FC seed complete!");
  console.log("   Club slug: mumbai-fc");
  console.log("   Admin:     admin@mumbaifc.in / Admin@123");
  console.log("   Player:    rohan.pawar@example.com / Player@123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
