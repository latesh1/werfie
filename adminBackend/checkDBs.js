const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  datasources: { db: { url: 'postgresql://postgres:aspire@localhost:5432/postgres' } }
});

async function run() {
  try {
    const res = await prisma.$queryRawUnsafe('SELECT datname FROM pg_database WHERE datistemplate = false;');
    console.log(res);
  } catch(e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}
run();
