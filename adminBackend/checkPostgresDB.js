const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  datasources: { db: { url: 'postgresql://postgres:aspire@localhost:5432/postgres' } }
});

async function run() {
  try {
    const res = await prisma.$queryRawUnsafe('SELECT count(*) FROM "User";');
    console.log('Postgres DB User Count:', res);
  } catch(e) {
    console.error('Error in postgres DB:', e.message);
  } finally {
    await prisma.$disconnect();
  }
}
run();
