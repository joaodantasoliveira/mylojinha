import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  // Categories: one parent, one child
  const roupas = await prisma.category.create({
    data: { name: "Roupas", slug: "roupas", sortOrder: 0 },
  });
  const camisetas = await prisma.category.create({
    data: { name: "Camisetas", slug: "camisetas", parentId: roupas.id, sortOrder: 0 },
  });
  const calcados = await prisma.category.create({
    data: { name: "Calçados", slug: "calcados", sortOrder: 1 },
  });

  // Collection (thematic showcase)
  const ofertas = await prisma.collection.create({
    data: { name: "Ofertas da Semana", slug: "ofertas-da-semana", sortOrder: 0 },
  });

  const productsData = [
    {
      title: "Camiseta Básica Branca",
      slug: "camiseta-basica-branca",
      description: "<p>Camiseta 100% algodão, corte reto.</p>",
      basePriceCents: 4990,
      compareAtPriceCents: 6990,
      sku: "CAM-BAS-001",
      categoryId: camisetas.id,
      inCollection: true,
      variants: [
        { size: "P", color: "Branco", sku: "CAM-BAS-001-P-BR", stock: 12 },
        { size: "M", color: "Branco", sku: "CAM-BAS-001-M-BR", stock: 3 },
        { size: "G", color: "Branco", sku: "CAM-BAS-001-G-BR", stock: 0 },
      ],
    },
    {
      title: "Camiseta Estampada Preta",
      slug: "camiseta-estampada-preta",
      description: "<p>Camiseta com estampa exclusiva.</p>",
      basePriceCents: 5990,
      compareAtPriceCents: null,
      sku: "CAM-EST-002",
      categoryId: camisetas.id,
      inCollection: false,
      variants: [
        { size: "M", color: "Preto", sku: "CAM-EST-002-M-PT", stock: 8 },
        { size: "G", color: "Preto", sku: "CAM-EST-002-G-PT", stock: 5 },
      ],
    },
    {
      title: "Tênis Casual Branco",
      slug: "tenis-casual-branco",
      description: "<p>Tênis leve para o dia a dia.</p>",
      basePriceCents: 15990,
      compareAtPriceCents: 19990,
      sku: "TEN-CAS-003",
      categoryId: calcados.id,
      inCollection: true,
      variants: [
        { size: "38", color: "Branco", sku: "TEN-CAS-003-38-BR", stock: 4 },
        { size: "40", color: "Branco", sku: "TEN-CAS-003-40-BR", stock: 6 },
        { size: "42", color: "Branco", sku: "TEN-CAS-003-42-BR", stock: 2 },
      ],
    },
    {
      title: "Tênis Esportivo Preto",
      slug: "tenis-esportivo-preto",
      description: "<p>Ideal para corrida e academia.</p>",
      basePriceCents: 22990,
      compareAtPriceCents: null,
      sku: "TEN-ESP-004",
      categoryId: calcados.id,
      inCollection: false,
      variants: [
        { size: "39", color: "Preto", sku: "TEN-ESP-004-39-PT", stock: 7 },
        { size: "41", color: "Preto", sku: "TEN-ESP-004-41-PT", stock: 7 },
      ],
    },
    {
      title: "Moletom Cinza",
      slug: "moletom-cinza",
      description: "<p>Moletom flanelado, forro macio.</p>",
      basePriceCents: 12990,
      compareAtPriceCents: 15990,
      sku: "MOL-CIN-005",
      categoryId: roupas.id,
      inCollection: true,
      variants: [
        { size: "M", color: "Cinza", sku: "MOL-CIN-005-M-CZ", stock: 5 },
        { size: "G", color: "Cinza", sku: "MOL-CIN-005-G-CZ", stock: 1 },
      ],
    },
  ];

  for (const p of productsData) {
    const product = await prisma.product.create({
      data: {
        title: p.title,
        slug: p.slug,
        description: p.description,
        basePriceCents: p.basePriceCents,
        compareAtPriceCents: p.compareAtPriceCents ?? undefined,
        sku: p.sku,
        status: "active",
        categories: { create: [{ categoryId: p.categoryId }] },
        collections: p.inCollection ? { create: [{ collectionId: ofertas.id }] } : undefined,
        variants: { create: p.variants },
        images: {
          create: [
            {
              url: `https://placehold.co/800x800?text=${encodeURIComponent(p.title)}`,
              altText: p.title,
              sortOrder: 0,
              isCover: true,
            },
            {
              url: `https://placehold.co/800x800?text=${encodeURIComponent(p.title)}+2`,
              altText: `${p.title} - foto 2`,
              sortOrder: 1,
              isCover: false,
            },
          ],
        },
      },
    });
    console.log(`Seeded product: ${product.title}`);
  }

  await prisma.storeSetting.createMany({
    data: [
      { key: "theme.primaryColor", value: "#111827" },
      { key: "theme.secondaryColor", value: "#6b7280" },
      { key: "theme.ctaColor", value: "#f97316" },
      { key: "theme.fontFamily", value: "Inter" },
      { key: "theme.logoUrl", value: Prisma.JsonNull },
      { key: "theme.faviconUrl", value: Prisma.JsonNull },
    ],
  });

  await prisma.shippingRule.create({
    data: {
      label: "Sudeste",
      cepRangeStart: "01000000",
      cepRangeEnd: "39999999",
      priceCents: 1990,
      estimatedDays: 5,
      freeShippingThresholdCents: 20000,
    },
  });

  await prisma.coupon.create({
    data: {
      code: "BEMVINDO10",
      type: "percent",
      value: 10,
      minOrderCents: 5000,
      isActive: true,
    },
  });

  console.log("Seed complete.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
