const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial admin user...');
  
  // upsert user
  const user = await prisma.user.upsert({
    where: { email: 'latesh13@gmail.com' },
    update: { role: 'ADMIN' },
    create: {
      email: 'latesh13@gmail.com',
      passwordHash: 'dev-password-hash', // This should be hashed in real apps
      role: 'ADMIN'
    },
  });

  console.log(`User ${user.email} created/updated with ID: ${user.id}`);
  
  // Seed profile
  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      name: 'Latesh',
      handle: 'latesh13'
    }
  });

  console.log('Initial user and profile seeded.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
