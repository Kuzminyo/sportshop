import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? "",
});
const prisma = new PrismaClient({ adapter });

const BRANDS = [
  "Nike",
  "Adidas",
  "Puma",
  "New Balance",
  "Reebok",
  "Under Armour",
  "Asics",
  "Jordan",
  "Converse",
  "Vans",
];

const COLORS: { name: string; hex: string }[] = [
  { name: "Чорний", hex: "#111111" },
  { name: "Білий", hex: "#f5f5f5" },
  { name: "Червоний", hex: "#e11d48" },
  { name: "Синій", hex: "#2563eb" },
  { name: "Зелений", hex: "#16a34a" },
  { name: "Сірий", hex: "#6b7280" },
  { name: "Вольт", hex: "#d7fc03" },
  { name: "Помаранчевий", hex: "#f97316" },
];

type Gender = "MEN" | "WOMEN" | "UNISEX" | "KIDS";

type CatConfig = {
  slug: string;
  name: string;
  count: number;
  models: string[];
  sizes: string[];
  price: [number, number];
};

const CATEGORIES: CatConfig[] = [
  {
    slug: "sneakers",
    name: "Кросівки",
    count: 600,
    models: [
      "Air Zoom",
      "Pegasus",
      "Ultraboost",
      "RS-X",
      "574 Core",
      "Gel-Kayano",
      "Classic Leather",
      "HOVR",
      "Air Max",
      "Forum Low",
      "Cloudfoam",
      "Metcon",
    ],
    sizes: ["39", "40", "41", "42", "43", "44", "45"],
    price: [2499, 8999],
  },
  {
    slug: "clothing",
    name: "Одяг",
    count: 350,
    models: [
      "Футболка Dri-FIT",
      "Худі Essential",
      "Шорти Training",
      "Легінси Pro",
      "Куртка Windrunner",
      "Світшот Tech",
      "Майка Performance",
      "Спортивний костюм",
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    price: [799, 4999],
  },
  {
    slug: "accessories",
    name: "Аксесуари",
    count: 130,
    models: [
      "Кепка",
      "Шкарпетки (3 пари)",
      "Рюкзак",
      "Спортивна сумка",
      "Пляшка для води",
      "Напульсник",
      "Шапка",
    ],
    sizes: ["One Size"],
    price: [299, 2499],
  },
  {
    slug: "balls",
    name: "М'ячі",
    count: 60,
    models: [
      "М'яч футбольний",
      "М'яч баскетбольний",
      "М'яч волейбольний",
      "М'яч для регбі",
    ],
    sizes: ["5", "7"],
    price: [599, 2999],
  },
  {
    slug: "gear",
    name: "Екіпірування",
    count: 60,
    models: [
      "Боксерські рукавички",
      "Скакалка",
      "Килимок для йоги",
      "Гантелі (пара)",
      "Еспандер",
      "Фітнес-резинки",
    ],
    sizes: ["One Size"],
    price: [399, 5999],
  },
];

const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[rand(0, arr.length - 1)];
const uid = () =>
  "c" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function slugify(s: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
    р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch",
    ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return s
    .toLowerCase()
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function img(text: string, bg: string): string {
  return `https://placehold.co/800x800/${bg}/d7fc03/png?text=${encodeURIComponent(
    text
  )}`;
}

async function chunkedCreateMany<T>(
  model: { createMany: (args: { data: T[] }) => Promise<unknown> },
  data: T[],
  size = 500
) {
  for (let i = 0; i < data.length; i += size) {
    await model.createMany({ data: data.slice(i, i + size) });
  }
}

async function clearData() {
  await prisma.orderItem.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
}

async function seedBrands(): Promise<Map<string, string>> {
  const brandIds = new Map<string, string>();
  for (const name of BRANDS) {
    const b = await prisma.brand.create({
      data: { name, slug: slugify(name), logo: img(name.toUpperCase(), "121212") },
    });
    brandIds.set(name, b.id);
  }
  return brandIds;
}

async function seedCategories(): Promise<Map<string, string>> {
  const categoryIds = new Map<string, string>();
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    const cat = await prisma.category.create({
      data: { name: c.name, slug: c.slug, sortOrder: i, image: img(c.name, "121212") },
    });
    categoryIds.set(c.slug, cat.id);
  }
  return categoryIds;
}

async function seedProducts(
  brandIds: Map<string, string>,
  categoryIds: Map<string, string>,
) {
  const genders: Gender[] = ["MEN", "WOMEN", "UNISEX", "KIDS"];
  const products: Record<string, unknown>[] = [];
  const images: Record<string, unknown>[] = [];
  const variants: Record<string, unknown>[] = [];
  let globalIdx = 0;
  const bgs = ["0a0a0a", "141414", "1a1a1a"];

  for (const cat of CATEGORIES) {
    const categoryId = categoryIds.get(cat.slug)!;
    for (let i = 0; i < cat.count; i++) {
      globalIdx++;
      const brand = pick(BRANDS);
      const brandId = brandIds.get(brand)!;
      const name = `${brand} ${pick(cat.models)}`;
      const basePrice = rand(cat.price[0], cat.price[1]);
      const onSale = Math.random() < 0.28;
      const productId = uid();
      const reviewCount = rand(0, 800);

      products.push({
        id: productId,
        name,
        slug: `${slugify(name)}-${globalIdx}`,
        description: `${name} — екіпірування преміумкласу від ${brand}. Продумана конструкція, дихаючі матеріали та фірмова амортизація для максимального комфорту на тренуваннях і в місті.`,
        gender: pick(genders),
        basePrice,
        oldPrice: onSale ? Math.round(basePrice * rand(115, 140) / 100) : null,
        onSale,
        isActive: true,
        isFeatured: Math.random() < 0.06,
        rating: reviewCount > 0 ? Number((rand(38, 50) / 10).toFixed(1)) : 0,
        reviewCount,
        brandId,
        categoryId,
      });

      for (let im = 0; im < 2; im++) {
        images.push({ id: uid(), productId, url: img(name, bgs[im % bgs.length]), alt: name, sortOrder: im });
      }

      const colorCount = cat.sizes.length > 1 ? 2 : 3;
      const chosenColors = [...COLORS].sort(() => Math.random() - 0.5).slice(0, colorCount);
      let vIdx = 0;
      for (const size of cat.sizes) {
        for (const color of chosenColors) {
          vIdx++;
          variants.push({
            id: uid(),
            productId,
            sku: `${slugify(brand)}-${globalIdx}-${vIdx}`,
            size,
            color: color.name,
            colorHex: color.hex,
            stock: Math.random() < 0.12 ? 0 : rand(1, 45),
          });
        }
      }
    }
  }

  await chunkedCreateMany(prisma.product, products);
  await chunkedCreateMany(prisma.productImage, images);
  await chunkedCreateMany(prisma.productVariant, variants);
}

async function seedAdmin() {
  await prisma.user.upsert({
    where: { email: "admin@sportshop.local" },
    update: { role: "ADMIN" },
    create: { email: "admin@sportshop.local", name: "Admin", role: "ADMIN" },
  });
}

async function main() {
  await clearData();
  const brandIds = await seedBrands();
  const categoryIds = await seedCategories();
  await seedProducts(brandIds, categoryIds);
  await seedAdmin();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
