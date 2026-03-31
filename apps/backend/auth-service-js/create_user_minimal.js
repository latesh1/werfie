const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  const email = 'latesh13@gmail.com';
  const password = 'latesh987';
  const passwordHash = await bcrypt.hash(password, 10);
  
  try {
    const user = await prisma.user.upsert({
      where: { email },
      update: { passwordHash, role: 'ADMIN' },
      create: {
        email,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE'
      }
    });
    console.log('User upserted successfully:', user.id);
  } catch (err) {
    console.error('Failed to create user:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
