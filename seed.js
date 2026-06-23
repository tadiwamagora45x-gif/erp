const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const user = await prisma.erpUser.upsert({
    where: { email: 'admin@mineazy.com' },
    update: {},
    create: {
      email: 'admin@mineazy.com',
      password: hashedPassword,
      name: 'Administrator',
      role: 'admin',
    },
  });

  console.log('Admin user created:', user.email);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
