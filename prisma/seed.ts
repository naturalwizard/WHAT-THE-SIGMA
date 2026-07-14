/**
 * Seed data for MainStreet Handoff.
 * Idempotent (upserts keyed on emails/slugs) - safe to run repeatedly.
 *
 * Demo accounts (password for all: demo1234):
 *   admin@mainstreet.test   - admin
 *   seller@mainstreet.test  - seller with several listings incl. an unfinished draft
 *   buyer@mainstreet.test   - buyer with signed NDAs, an open offer, and a live deal
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildDefaultTasks } from "../lib/deal-tasks";
import { generateNdaPdf } from "../lib/pdf/nda";
import { generateLoiPdf } from "../lib/pdf/loi";
import { PdfBuilder } from "../lib/pdf/builder";
import { buildStorageKey, putFile } from "../lib/storage";

const prisma = new PrismaClient();

const PASSWORD_HASH = bcrypt.hashSync("demo1234", 10);

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

interface SeedUser {
  email: string;
  name: string;
  role: "ADMIN" | "SELLER" | "BUYER";
  phone?: string;
}

const USERS: SeedUser[] = [
  { email: "admin@mainstreet.test", name: "Ana Alvarez", role: "ADMIN" },
  { email: "seller@mainstreet.test", name: "Margaret Chen", role: "SELLER", phone: "555-201-8890" },
  { email: "walt@mainstreet.test", name: "Walter Briggs", role: "SELLER" },
  { email: "rosa@mainstreet.test", name: "Rosa Delgado", role: "SELLER" },
  { email: "earl@mainstreet.test", name: "Earl Thompson", role: "SELLER" },
  { email: "june@mainstreet.test", name: "June Kowalski", role: "SELLER" },
  { email: "sam@mainstreet.test", name: "Sam Whitfield", role: "SELLER" },
  { email: "buyer@mainstreet.test", name: "David Okafor", role: "BUYER", phone: "555-733-1212" },
  { email: "priya@mainstreet.test", name: "Priya Raman", role: "BUYER" },
  { email: "tom@mainstreet.test", name: "Tom Gallagher", role: "BUYER" },
];

interface SeedListing {
  slug: string;
  sellerEmail: string;
  title: string;
  category: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  address: string;
  yearFounded: number;
  employees: number;
  hours: string;
  revenueLTM: number;
  cashFlowLTM: number;
  askingPrice: number;
  downPaymentDesired: number;
  sellerFinancing: boolean;
  financingTermMonths?: number;
  financingRate?: number;
  growthTrend: string;
  seasonality?: string;
  description: string;
  reasonForSelling: string;
  status: "DRAFT" | "PENDING" | "ACTIVE" | "UNDER_CONTRACT" | "SOLD";
  publishedDaysAgo?: number;
  verified?: boolean;
  tier?: "FREE" | "VERIFIED";
  draftStep?: number;
  withDocs?: boolean;
}

const LISTINGS: SeedListing[] = [
  {
    slug: "established-hvac-company-dayton",
    sellerEmail: "seller@mainstreet.test",
    title: "Established HVAC company - 24 years, loyal service contracts",
    category: "HVAC & Heating",
    city: "Dayton", state: "OH", zip: "45402", lat: 39.7589, lng: -84.1916,
    address: "1180 Wayne Ave",
    yearFounded: 2001, employees: 7, hours: "Mon-Fri 7:30am-5pm",
    revenueLTM: 1_240_000, cashFlowLTM: 248_000,
    askingPrice: 675_000, downPaymentDesired: 150_000,
    sellerFinancing: true, financingTermMonths: 84, financingRate: 7,
    growthTrend: "Growing", seasonality: "Peaks June-August and December-February",
    description:
      "Residential and light-commercial heating and cooling company serving the Dayton metro for over two decades. About 420 maintenance agreements produce steady repeat revenue, and two senior techs have been here 10+ years. The owner handles estimates and scheduling; the crews run the jobs. Fully equipped fleet of 5 vans included.",
    reasonForSelling: "I'm 66 and promised my wife we'd spend winters somewhere warm. I want the team taken care of.",
    status: "ACTIVE", publishedDaysAgo: 12, verified: true, tier: "VERIFIED", withDocs: true,
  },
  {
    slug: "corner-laundromat-columbus",
    sellerEmail: "walt@mainstreet.test",
    title: "Busy corner laundromat - attendant-run, card-operated machines",
    category: "Laundromat",
    city: "Columbus", state: "OH", zip: "43204", lat: 39.9612, lng: -82.9988,
    address: "2247 W Broad St",
    yearFounded: 2008, employees: 3, hours: "Daily 6am-10pm",
    revenueLTM: 386_000, cashFlowLTM: 132_000,
    askingPrice: 349_000, downPaymentDesired: 90_000,
    sellerFinancing: true, financingTermMonths: 72, financingRate: 8,
    growthTrend: "Steady",
    description:
      "High-visibility corner location with parking, updated card-payment washers (average age 6 years), and a wash-dry-fold service that grew 18% last year. Attendants cover all open hours - the owner works about 10 hours a week on banking and maintenance. Long lease with favorable terms through 2031.",
    reasonForSelling: "Retiring after 17 years. My knees have folded their last fitted sheet.",
    status: "ACTIVE", publishedDaysAgo: 30, verified: true, withDocs: true,
  },
  {
    slug: "family-restaurant-cincinnati",
    sellerEmail: "rosa@mainstreet.test",
    title: "Beloved family restaurant - 40 seats, 32 years in the neighborhood",
    category: "Restaurant",
    city: "Cincinnati", state: "OH", zip: "45211", lat: 39.1031, lng: -84.512,
    address: "5901 Glenway Ave",
    yearFounded: 1993, employees: 11, hours: "Tue-Sun 11am-9pm",
    revenueLTM: 710_000, cashFlowLTM: 128_000,
    askingPrice: 295_000, downPaymentDesired: 75_000,
    sellerFinancing: true, financingTermMonths: 60, financingRate: 7.5,
    growthTrend: "Steady", seasonality: "Slower in January-February",
    description:
      "A west-side institution known for scratch cooking and regulars who come three times a week. Kitchen remodeled in 2021. The recipes, the name, and a trained kitchen crew all convey. Owner works the front of house; a strong manager could replace her role.",
    reasonForSelling: "My husband and I are retiring together. We want it to stay the neighborhood's kitchen.",
    status: "ACTIVE", publishedDaysAgo: 45, withDocs: true,
  },
  {
    slug: "auto-repair-shop-pittsburgh",
    sellerEmail: "earl@mainstreet.test",
    title: "Full-service auto repair - 6 bays, ASE-certified team",
    category: "Auto Repair",
    city: "Pittsburgh", state: "PA", zip: "15216", lat: 40.4406, lng: -79.9959,
    address: "3122 Saw Mill Run Blvd",
    yearFounded: 1997, employees: 6, hours: "Mon-Fri 8am-6pm, Sat 8am-1pm",
    revenueLTM: 980_000, cashFlowLTM: 195_000,
    askingPrice: 520_000, downPaymentDesired: 130_000,
    sellerFinancing: true, financingTermMonths: 72, financingRate: 7,
    growthTrend: "Growing",
    description:
      "Six-bay shop with modern diagnostic equipment, 4.8-star average across 600+ reviews, and a fleet-maintenance contract with two local delivery companies. Real estate available separately or via long-term lease. Service manager can run day-to-day operations.",
    reasonForSelling: "Turning 70 this year. Time to hand over the keys - literally.",
    status: "ACTIVE", publishedDaysAgo: 8, verified: true, tier: "VERIFIED", withDocs: true,
  },
  {
    slug: "hair-salon-louisville",
    sellerEmail: "june@mainstreet.test",
    title: "Modern hair salon - 8 chairs, booth-rental income",
    category: "Hair Salon & Barber",
    city: "Louisville", state: "KY", zip: "40204", lat: 38.2527, lng: -85.7585,
    address: "1314 Bardstown Rd",
    yearFounded: 2012, employees: 2, hours: "Tue-Sat 9am-7pm",
    revenueLTM: 310_000, cashFlowLTM: 96_000,
    askingPrice: 189_000, downPaymentDesired: 50_000,
    sellerFinancing: true, financingTermMonths: 48, financingRate: 8,
    growthTrend: "Steady",
    description:
      "Stylish, fully built-out salon on a busy retail strip. Six of eight chairs are rented to independent stylists on 12-month agreements, producing reliable monthly income before a single client walks in. Retail product sales add roughly $2,800/month.",
    reasonForSelling: "Moving out of state to be near my grandchildren.",
    status: "ACTIVE", publishedDaysAgo: 21, withDocs: true,
  },
  {
    slug: "landscaping-company-indianapolis",
    sellerEmail: "sam@mainstreet.test",
    title: "Commercial landscaping & snow removal - recurring contracts",
    category: "Landscaping & Lawn Care",
    city: "Indianapolis", state: "IN", zip: "46227", lat: 39.7684, lng: -86.1581,
    address: "5640 Massachusetts Ave",
    yearFounded: 2005, employees: 14, hours: "Mon-Sat 7am-4pm (seasonal)",
    revenueLTM: 1_380_000, cashFlowLTM: 265_000,
    askingPrice: 795_000, downPaymentDesired: 200_000,
    sellerFinancing: true, financingTermMonths: 84, financingRate: 6.5,
    growthTrend: "Growing", seasonality: "Mowing Apr-Nov, snow Dec-Mar - revenue year-round",
    description:
      "Sixty-two commercial maintenance contracts (HOAs, office parks, retail) with automatic annual renewal, plus winter snow contracts that keep crews and cash flow going year-round. Well-maintained equipment fleet with GPS tracking. Two working foremen run the crews.",
    reasonForSelling: "After 20 seasons I'm ready to slow down. I'll stay through a full season handover.",
    status: "ACTIVE", publishedDaysAgo: 5, verified: true, withDocs: true,
  },
  {
    slug: "coffee-shop-nashville",
    sellerEmail: "walt@mainstreet.test",
    title: "Neighborhood coffee shop - drive-through window, loyal following",
    category: "Coffee Shop",
    city: "Nashville", state: "TN", zip: "37211", lat: 36.1627, lng: -86.7816,
    address: "4907 Nolensville Pike",
    yearFounded: 2016, employees: 8, hours: "Daily 6am-3pm",
    revenueLTM: 520_000, cashFlowLTM: 105_000,
    askingPrice: 240_000, downPaymentDesired: 60_000,
    sellerFinancing: true, financingTermMonths: 60, financingRate: 8,
    growthTrend: "Growing",
    description:
      "Bright, well-reviewed shop with a rare drive-through window that does 45% of sales. Strong morning regulars, wholesale pastry partnership, and a manager who has run daily operations for two years. All recipes and supplier relationships included.",
    reasonForSelling: "This was my second act after teaching; now my third act is calling (a sailboat).",
    status: "ACTIVE", publishedDaysAgo: 18, withDocs: true,
  },
  {
    slug: "plumbing-services-charlotte",
    sellerEmail: "earl@mainstreet.test",
    title: "Residential plumbing company - 3 trucks, dispatcher in place",
    category: "Plumbing",
    city: "Charlotte", state: "NC", zip: "28205", lat: 35.2271, lng: -80.8431,
    address: "3418 Central Ave",
    yearFounded: 2009, employees: 5, hours: "Mon-Fri 7am-5pm, on-call weekends",
    revenueLTM: 870_000, cashFlowLTM: 176_000,
    askingPrice: 445_000, downPaymentDesired: 110_000,
    sellerFinancing: true, financingTermMonths: 72, financingRate: 7,
    growthTrend: "Growing",
    description:
      "Service-and-repair plumbing business with three wrapped trucks, a full-time dispatcher, and a 4.9-star reputation. About 55% of jobs come from repeat customers and referrals. Owner is a licensed master plumber willing to stay on part-time while the buyer obtains licensing.",
    reasonForSelling: "Retiring; my son chose a different career and I respect that.",
    status: "ACTIVE", publishedDaysAgo: 26, withDocs: true,
  },
  {
    slug: "pet-grooming-tampa",
    sellerEmail: "june@mainstreet.test",
    title: "Pet grooming & boarding - booked 3 weeks out",
    category: "Pet Grooming & Boarding",
    city: "Tampa", state: "FL", zip: "33604", lat: 27.9506, lng: -82.4572,
    address: "6720 N Florida Ave",
    yearFounded: 2014, employees: 6, hours: "Mon-Sat 8am-6pm",
    revenueLTM: 460_000, cashFlowLTM: 118_000,
    askingPrice: 285_000, downPaymentDesired: 70_000,
    sellerFinancing: false,
    growthTrend: "Growing",
    description:
      "Grooming salon with 14 boarding suites, consistently booked weeks ahead. Software-managed scheduling, 2,100 active client records, and three groomers on commission. Buildout includes hydraulic tables and a self-wash station that draws walk-ins.",
    reasonForSelling: "Relocating for my spouse's job. Hardest goodbye will be the dogs.",
    status: "ACTIVE", publishedDaysAgo: 60, withDocs: true,
  },
  {
    slug: "hardware-store-boise",
    sellerEmail: "sam@mainstreet.test",
    title: "Independent hardware store - 3rd generation, main street location",
    category: "Hardware Store",
    city: "Boise", state: "ID", zip: "83702", lat: 43.615, lng: -116.2023,
    address: "1509 N 13th St",
    yearFounded: 1961, employees: 9, hours: "Mon-Sat 8am-6pm, Sun 9am-4pm",
    revenueLTM: 1_150_000, cashFlowLTM: 158_000,
    askingPrice: 425_000, downPaymentDesired: 100_000,
    sellerFinancing: true, financingTermMonths: 96, financingRate: 6,
    growthTrend: "Steady",
    description:
      "The neighborhood's hardware store since 1961, part of a national co-op buying group. Knowledgeable staff (average tenure 8 years), strong contractor accounts, and a rental department with healthy margins. Inventory of roughly $210,000 included in the price.",
    reasonForSelling: "I'm the third generation and the last - my kids have their own paths. 64 years deserves a proper handoff.",
    status: "ACTIVE", publishedDaysAgo: 40, verified: true, withDocs: true,
  },
  {
    slug: "cleaning-service-grand-rapids",
    sellerEmail: "rosa@mainstreet.test",
    title: "Commercial cleaning service - nights, 28 recurring accounts",
    category: "Cleaning Services",
    city: "Grand Rapids", state: "MI", zip: "49503", lat: 42.9634, lng: -85.6681,
    address: "1120 Leonard St NE",
    yearFounded: 2011, employees: 16, hours: "Crews work Mon-Fri 6pm-2am",
    revenueLTM: 640_000, cashFlowLTM: 142_000,
    askingPrice: 330_000, downPaymentDesired: 85_000,
    sellerFinancing: true, financingTermMonths: 60, financingRate: 7.5,
    growthTrend: "Steady",
    description:
      "Office and medical-facility cleaning with 28 contracts on 12-month auto-renewing terms. Supervisors handle nightly quality checks; the owner works daytime hours on quoting and payroll only. Very low customer concentration - largest account is 9% of revenue.",
    reasonForSelling: "Retiring. This business paid for two kids' college - it works.",
    status: "ACTIVE", publishedDaysAgo: 15, withDocs: true,
  },
  {
    slug: "bakery-phoenix",
    sellerEmail: "june@mainstreet.test",
    title: "Wholesale & retail bakery - supplies 30 restaurants",
    category: "Bakery",
    city: "Phoenix", state: "AZ", zip: "85014", lat: 33.4484, lng: -112.074,
    address: "4700 N 7th Ave",
    yearFounded: 2007, employees: 10, hours: "Bakers 3am-11am, retail 7am-2pm",
    revenueLTM: 830_000, cashFlowLTM: 171_000,
    askingPrice: 465_000, downPaymentDesired: 120_000,
    sellerFinancing: true, financingTermMonths: 72, financingRate: 7,
    growthTrend: "Growing", seasonality: "Holiday season is 20% of annual sales",
    description:
      "Half wholesale (bread and pastry standing orders to 30 restaurants and cafés) and half retail storefront. Head baker of 11 years stays on. Recently added a second oven line, so capacity exists to grow wholesale without new equipment.",
    reasonForSelling: "My hands have made enough croissants for one lifetime - retiring at 68.",
    status: "UNDER_CONTRACT", publishedDaysAgo: 75, verified: true, withDocs: true,
  },
  {
    slug: "dry-cleaner-tucson",
    sellerEmail: "walt@mainstreet.test",
    title: "Dry cleaner with 2 drop stores - modern eco equipment",
    category: "Dry Cleaner",
    city: "Tucson", state: "AZ", zip: "85716", lat: 32.2226, lng: -110.9747,
    address: "2810 E Speedway Blvd",
    yearFounded: 1999, employees: 7, hours: "Mon-Fri 7am-6pm, Sat 9am-3pm",
    revenueLTM: 540_000, cashFlowLTM: 124_000,
    askingPrice: 310_000, downPaymentDesired: 80_000,
    sellerFinancing: true, financingTermMonths: 60, financingRate: 8,
    growthTrend: "Declining",
    description:
      "Central plant plus two drop stores, converted to eco-friendly wet cleaning in 2019. Volume dipped with remote work but wash-dry-fold and alterations now offset it. Priced realistically for the trend; a marketing push to hotels and restaurants is an obvious opportunity.",
    reasonForSelling: "Time to retire. Honest numbers, honest price.",
    status: "SOLD", publishedDaysAgo: 150, withDocs: true,
  },
  {
    slug: "fitness-studio-cleveland",
    sellerEmail: "rosa@mainstreet.test",
    title: "Boutique fitness studio - 210 members on auto-pay",
    category: "Fitness Studio",
    city: "Cleveland", state: "OH", zip: "44113", lat: 41.4993, lng: -81.6944,
    address: "2207 W 25th St",
    yearFounded: 2018, employees: 5, hours: "Classes 5:30am-8pm",
    revenueLTM: 340_000, cashFlowLTM: 88_000,
    askingPrice: 165_000, downPaymentDesired: 45_000,
    sellerFinancing: true, financingTermMonths: 48, financingRate: 8.5,
    growthTrend: "Steady",
    description:
      "Group-class studio with 210 members on monthly auto-pay and a waitlist for 6am classes. Instructors are contractors; a head coach manages scheduling. Turnkey with equipment, brand, app, and social accounts (12k followers) included.",
    reasonForSelling: "Started this at 55 to prove I could. Proved it. Retiring for real this time.",
    status: "PENDING", withDocs: true,
  },
  {
    slug: "my-business-draft-margaret",
    sellerEmail: "seller@mainstreet.test",
    title: "Convenience store with lottery & deli counter",
    category: "Convenience Store",
    city: "Dayton", state: "OH", zip: "45420", lat: 39.7192, lng: -84.1477,
    address: "2601 Wilmington Pike",
    yearFounded: 1995, employees: 4, hours: "Daily 6am-11pm",
    revenueLTM: 890_000, cashFlowLTM: 115_000,
    askingPrice: 0, downPaymentDesired: 0,
    sellerFinancing: false,
    growthTrend: "Steady",
    description:
      "Corner store my family has run since 1995. Lottery commissions and the deli counter are the profit centers.",
    reasonForSelling: "Exploring my options for retirement.",
    status: "DRAFT", draftStep: 4, withDocs: false,
  },
];

async function seedSamplePdf(listingId: string, title: string, kind: string) {
  const b = await PdfBuilder.create(`${kind} - ${title}`);
  b.title(`${kind} (sample)`);
  b.paragraph(`Business: ${title}`);
  b.paragraph(
    "This is seeded demo data generated by prisma/seed.ts so the data room flow can be tested end to end. In production this would be the seller's real uploaded document.",
  );
  const bytes = await b.toBytes();
  const key = buildStorageKey(`listings/${listingId}`, `${kind.toLowerCase().replace(/[^a-z]+/g, "-")}.pdf`);
  await putFile(key, bytes, "application/pdf");
  return key;
}

async function main() {
  console.log("Seeding users…");
  const usersByEmail = new Map<string, { id: string; name: string | null; email: string }>();
  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, phone: u.phone },
      create: {
        email: u.email,
        name: u.name,
        role: u.role,
        phone: u.phone,
        passwordHash: PASSWORD_HASH,
        emailVerified: new Date(),
      },
    });
    usersByEmail.set(u.email, user);

    if (u.role === "SELLER") {
      await prisma.sellerProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: {
          userId: user.id,
          yearsInBusiness: 20,
          verified: ["seller@mainstreet.test", "earl@mainstreet.test", "sam@mainstreet.test"].includes(u.email),
          location: "United States",
        },
      });
    }
    if (u.role === "BUYER") {
      await prisma.buyerProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: {
          userId: user.id,
          bio:
            u.email === "buyer@mainstreet.test"
              ? "Former operations manager looking to buy and run a service business in Ohio. Pre-qualified with a local lender."
              : null,
          locations: ["OH", "KY", "IN"],
          interests: ["HVAC & Heating", "Laundromat", "Plumbing"],
          prequalified: u.email === "buyer@mainstreet.test",
        },
      });
    }
  }

  console.log("Seeding listings…");
  const listingsBySlug = new Map<string, { id: string; title: string; sellerId: string }>();
  for (const l of LISTINGS) {
    const seller = usersByEmail.get(l.sellerEmail)!;
    const isDraft = l.status === "DRAFT";
    const data = {
      sellerId: seller.id,
      title: l.title,
      category: l.category,
      city: l.city,
      state: l.state,
      zip: l.zip.replace(/[^0-9-]/g, "").slice(0, 5),
      lat: l.lat,
      lng: l.lng,
      address: l.address,
      yearFounded: l.yearFounded,
      employees: l.employees,
      hours: l.hours,
      revenueLTM: l.revenueLTM,
      cashFlowLTM: l.cashFlowLTM,
      askingPrice: l.askingPrice || null,
      downPaymentDesired: l.downPaymentDesired || null,
      sellerFinancing: l.sellerFinancing,
      financingTermMonths: l.financingTermMonths ?? null,
      financingRate: l.financingRate ?? null,
      growthTrend: l.growthTrend,
      seasonality: l.seasonality ?? null,
      description: l.description,
      reasonForSelling: l.reasonForSelling,
      status: l.status,
      tier: l.tier ?? "FREE",
      verified: l.verified ?? false,
      draftStep: l.draftStep ?? 6,
      publishedAt: l.publishedDaysAgo != null ? daysAgo(l.publishedDaysAgo) : null,
      verificationChecklist: (isDraft
        ? { identity: false, ownership: false, compliance: false }
        : { identity: true, ownership: true, compliance: true }) as Prisma.InputJsonValue,
      viewsCount: l.publishedDaysAgo != null ? 40 + l.publishedDaysAgo * 6 : 0,
    };
    const listing = await prisma.listing.upsert({
      where: { slug: l.slug },
      update: data,
      create: { slug: l.slug, ...data },
    });
    listingsBySlug.set(l.slug, listing);

    if (l.withDocs) {
      await prisma.listingDocument.deleteMany({ where: { listingId: listing.id } });
      const pnlKey = await seedSamplePdf(listing.id, l.title, "Profit and Loss Statement");
      const taxKey = await seedSamplePdf(listing.id, l.title, "Tax Summary");
      await prisma.listingDocument.createMany({
        data: [
          {
            listingId: listing.id,
            type: "PANDL",
            url: pnlKey,
            name: "P&L - last 12 months.pdf",
            sizeBytes: 24_000,
            verified: l.verified ?? false,
          },
          {
            listingId: listing.id,
            type: "TAX_SUMMARY",
            url: taxKey,
            name: "Tax summary.pdf",
            sizeBytes: 21_000,
            verified: false,
          },
        ],
      });
    }
  }

  console.log("Seeding NDAs…");
  const buyer = usersByEmail.get("buyer@mainstreet.test")!;
  const priya = usersByEmail.get("priya@mainstreet.test")!;
  const tom = usersByEmail.get("tom@mainstreet.test")!;

  async function seedSignedNda(slug: string, buyerUser: { id: string; name: string | null; email: string }, signedDaysAgo: number) {
    const listing = listingsBySlug.get(slug)!;
    const full = await prisma.listing.findUniqueOrThrow({
      where: { id: listing.id },
      include: { seller: true },
    });
    const buyerName = buyerUser.name ?? "Demo Buyer";
    const pdfBytes = await generateNdaPdf({
      listingTitle: full.title,
      businessLocation: [full.city, full.state].filter(Boolean).join(", "),
      sellerName: full.seller.name ?? "The Seller",
      buyerName,
      buyerEmail: buyerUser.email,
      signedAt: daysAgo(signedDaysAgo),
    });
    const key = buildStorageKey(`ndas/${listing.id}`, `nda-seed.pdf`);
    await putFile(key, pdfBytes, "application/pdf");
    return prisma.nDA.upsert({
      where: { listingId_buyerId: { listingId: listing.id, buyerId: buyerUser.id } },
      update: { status: "SIGNED", signerName: buyerName, signedAt: daysAgo(signedDaysAgo), signedPdfUrl: key },
      create: {
        listingId: listing.id,
        buyerId: buyerUser.id,
        status: "SIGNED",
        signerName: buyerName,
        signedAt: daysAgo(signedDaysAgo),
        signedPdfUrl: key,
        createdAt: daysAgo(signedDaysAgo + 1),
      },
    });
  }

  await seedSignedNda("established-hvac-company-dayton", buyer, 6);
  await seedSignedNda("corner-laundromat-columbus", buyer, 14);
  await seedSignedNda("bakery-phoenix", priya, 40);
  await seedSignedNda("plumbing-services-charlotte", priya, 9);

  // A requested-but-unsigned NDA
  const autoShop = listingsBySlug.get("auto-repair-shop-pittsburgh")!;
  await prisma.nDA.upsert({
    where: { listingId_buyerId: { listingId: autoShop.id, buyerId: tom.id } },
    update: { status: "REQUESTED" },
    create: { listingId: autoShop.id, buyerId: tom.id, status: "REQUESTED", createdAt: daysAgo(2) },
  });

  // Keep ndaCount roughly honest
  for (const slug of [
    "established-hvac-company-dayton",
    "corner-laundromat-columbus",
    "bakery-phoenix",
    "plumbing-services-charlotte",
    "auto-repair-shop-pittsburgh",
  ]) {
    const listing = listingsBySlug.get(slug)!;
    const count = await prisma.nDA.count({ where: { listingId: listing.id } });
    await prisma.listing.update({ where: { id: listing.id }, data: { ndaCount: count } });
  }

  console.log("Seeding LOIs…");
  // Buyer David has a SENT offer on the HVAC company
  const hvac = listingsBySlug.get("established-hvac-company-dayton")!;
  await prisma.lOI.upsert({
    where: { listingId_buyerId: { listingId: hvac.id, buyerId: buyer.id } },
    update: { status: "SENT" },
    create: {
      listingId: hvac.id,
      buyerId: buyer.id,
      sellerId: hvac.sellerId,
      price: 640_000,
      structure: "ASSET",
      downPayment: 160_000,
      financingTermMonths: 84,
      financingRate: 7,
      contingencies: [
        "Buyer reviews the full books and records (due diligence)",
        "Buyer secures financing or proof of funds",
        "Seller provides a transition/training period",
      ],
      timelineNotes:
        "I'd like to complete due diligence within 45 days and close within 90. Asking Margaret to stay on 3 days a week for the first two months.",
      status: "SENT",
      lastActionBy: buyer.id,
      createdAt: daysAgo(3),
    },
  });

  // Priya's LOI on the bakery is fully signed, with a deal room in due diligence
  const bakery = listingsBySlug.get("bakery-phoenix")!;
  const bakeryFull = await prisma.listing.findUniqueOrThrow({
    where: { id: bakery.id },
    include: { seller: true },
  });
  const loiPdf = await generateLoiPdf({
    listingTitle: bakeryFull.title,
    businessLocation: [bakeryFull.city, bakeryFull.state].filter(Boolean).join(", "),
    sellerName: bakeryFull.seller.name ?? "The Seller",
    buyerName: priya.name ?? "Priya Raman",
    price: 450_000,
    structure: "ASSET",
    downPayment: 120_000,
    financingTermMonths: 72,
    financingRate: 7,
    contingencies: [
      "Buyer reviews the full books and records (due diligence)",
      "Lease is transferred or renewed on acceptable terms",
      "Attorney review of final purchase agreement",
    ],
    timelineNotes: "Target closing within 75 days.",
    buyerSignName: priya.name,
    buyerSignedAt: daysAgo(20),
    sellerSignName: bakeryFull.seller.name,
    sellerSignedAt: daysAgo(19),
  });
  const loiKey = buildStorageKey(`lois/${bakery.id}`, "loi-seed.pdf");
  await putFile(loiKey, loiPdf, "application/pdf");

  const bakeryLoi = await prisma.lOI.upsert({
    where: { listingId_buyerId: { listingId: bakery.id, buyerId: priya.id } },
    update: { status: "SIGNED", signedPdfUrl: loiKey },
    create: {
      listingId: bakery.id,
      buyerId: priya.id,
      sellerId: bakery.sellerId,
      price: 450_000,
      structure: "ASSET",
      downPayment: 120_000,
      financingTermMonths: 72,
      financingRate: 7,
      contingencies: [
        "Buyer reviews the full books and records (due diligence)",
        "Lease is transferred or renewed on acceptable terms",
        "Attorney review of final purchase agreement",
      ],
      timelineNotes: "Target closing within 75 days.",
      status: "SIGNED",
      buyerSignName: priya.name,
      buyerSignedAt: daysAgo(20),
      sellerSignName: bakeryFull.seller.name,
      sellerSignedAt: daysAgo(19),
      signedPdfUrl: loiKey,
      lastActionBy: bakery.sellerId,
      createdAt: daysAgo(24),
    },
  });

  console.log("Seeding deal room…");
  const tasks = buildDefaultTasks().map((t, i) =>
    t.phase === "DUE_DILIGENCE" && i < 5
      ? { ...t, done: true, doneAt: daysAgo(10).toISOString() }
      : t,
  );
  await prisma.dealRoom.upsert({
    where: { loiId: bakeryLoi.id },
    update: { status: "DUE_DILIGENCE" },
    create: {
      listingId: bakery.id,
      loiId: bakeryLoi.id,
      buyerId: priya.id,
      sellerId: bakery.sellerId,
      status: "DUE_DILIGENCE",
      tasks: tasks as unknown as Prisma.InputJsonValue,
      notes:
        "Kickoff call done. June is introducing Priya to the head baker next Tuesday. Lease transfer request sent to the landlord.",
      createdAt: daysAgo(19),
    },
  });

  console.log("Seeding payments, notes, saved searches…");
  const existingPayment = await prisma.payment.findFirst({
    where: { listingId: hvac.id, type: "LISTING_UPGRADE" },
  });
  if (!existingPayment) {
    await prisma.payment.create({
      data: {
        userId: hvac.sellerId,
        listingId: hvac.id,
        type: "LISTING_UPGRADE",
        amountCents: 14_900,
        status: "SUCCEEDED",
        createdAt: daysAgo(12),
      },
    });
  }

  const admin = usersByEmail.get("admin@mainstreet.test")!;
  const fitness = listingsBySlug.get("fitness-studio-cleveland")!;
  const existingNote = await prisma.adminNote.findFirst({
    where: { listingId: fitness.id },
  });
  if (!existingNote) {
    await prisma.adminNote.create({
      data: {
        listingId: fitness.id,
        authorId: admin.id,
        severity: "INFO",
        content:
          "Pending review: documents look consistent; waiting on the seller to confirm member count before approving.",
      },
    });
  }

  const existingSearch = await prisma.savedSearch.findFirst({
    where: { userId: buyer.id },
  });
  if (!existingSearch) {
    await prisma.savedSearch.create({
      data: {
        userId: buyer.id,
        name: "Service businesses in Ohio under $700k",
        params: { state: "OH", maxPrice: "700000", financing: "1" },
        lastAlertAt: daysAgo(1),
      },
    });
  }

  console.log("\nSeed complete. Demo accounts (password: demo1234):");
  console.log("  admin@mainstreet.test   (admin)");
  console.log("  seller@mainstreet.test  (seller - Margaret Chen)");
  console.log("  buyer@mainstreet.test   (buyer - David Okafor)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
