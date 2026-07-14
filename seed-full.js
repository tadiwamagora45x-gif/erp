const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  // Create default MineAzy company
  let company = await prisma.erpCompany.findFirst();
  if (!company) {
    company = await prisma.erpCompany.create({
      data: {
        code: "MINEAZY",
        name: "MineAzy Mining Solutions",
        email: "info@mineazy.com",
        phone: "+260971234567",
        address: "Lusaka, Zambia",
        country: "Zambia",
        subscriptionPlan: "free",
      },
    });
    console.log("Company created:", company.id, company.name);
  } else {
    console.log("Company exists:", company.id, company.name);
  }

  // Create admin user
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const user = await prisma.erpUser.upsert({
    where: { email: "admin@mineazy.com" },
    update: { companyId: company.id },
    create: {
      email: "admin@mineazy.com",
      password: hashedPassword,
      name: "Administrator",
      role: "admin",
      companyId: company.id,
    },
  });
  console.log("Admin user:", user.email);
}

main().catch(console.error).finally(() => prisma.$disconnect());
