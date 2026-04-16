const { PrismaClient } = require("@prisma/client");
const { subMonths, setHours, setMinutes } = require("date-fns");

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: "Housing", color: "#3B82F6", icon: "Home" },
  { name: "Groceries", color: "#22C55E", icon: "ShoppingCart" },
  { name: "Restaurants", color: "#F59E0B", icon: "UtensilsCrossed" },
  { name: "Transportation", color: "#6366F1", icon: "Car" },
  { name: "Entertainment", color: "#EC4899", icon: "Film" },
  { name: "Shopping", color: "#8B5CF6", icon: "ShoppingBag" },
  { name: "Health", color: "#10B981", icon: "Heart" },
  { name: "Subscriptions", color: "#F97316", icon: "CreditCard" },
  { name: "Utilities", color: "#06B6D4", icon: "Zap" },
  { name: "Travel", color: "#14B8A6", icon: "Plane" },
  { name: "Late Night Food", color: "#A855F7", icon: "Moon" },
  { name: "Uncategorized", color: "#6B7280", icon: "HelpCircle" },
];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function normalizeMerchantSimple(merchant) {
  const normalized =
    merchant
      .replace(/#\d+/gi, "")
      .replace(/\s+(AUSTIN|TX|CA|NY|IL|CO|FL|WA|OR|AZ|GA|NC|VA|MA|OH|MI|MN|NJ|PA)\s*$/i, "")
      .replace(/^\s*(SQ \*|TST \*|PP \*)\s*/i, "")
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ") || merchant;
  return normalized;
}

async function main() {
  const categoryIds = {};
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { name: cat.name, userId: null },
    });
    if (existing) {
      categoryIds[cat.name] = existing.id;
    } else {
      const c = await prisma.category.create({
        data: {
          name: cat.name,
          isDefault: true,
          color: cat.color,
          icon: cat.icon,
          userId: null,
        },
      });
      categoryIds[cat.name] = c.id;
    }
  }

  const categories = await prisma.category.findMany({ where: { userId: null } });
  for (const c of categories) categoryIds[c.name] = c.id;

  const uncategorizedId = categoryIds["Uncategorized"];
  if (!uncategorizedId) throw new Error("Missing Uncategorized category");

  console.log(`Seeded ${DEFAULT_CATEGORIES.length} default categories (userId = null).`);
  console.log("Sign up/login first, then POST /api/seed-demo to generate sample transactions for your user.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

