const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  datasources: { db: { url: 'postgresql://postgres:aspire@localhost:5432/xclone' } }
});

async function run() {
  try {
    const res = await prisma.$queryRawUnsafe('SELECT tablename FROM pg_tables WHERE schemaname = \'public\';');
    console.log(res);
  } catch(e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}
run();
