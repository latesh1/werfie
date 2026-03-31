const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const result = await prisma.$queryRaw`SELECT 1`;
    console.log('SUCCESS: Connection worked!', result);
  } catch (err) {
    console.error('FAILED: Connection failed!', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
