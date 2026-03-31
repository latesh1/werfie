const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSchemas() {
  try {
    const schemas = await prisma.$queryRaw`SELECT schema_name FROM information_schema.schemata`;
    console.log('Schemas:', schemas.map(s => s.schema_name));
    
    // Check if legacy schema has users table
    try {
      const tables = await prisma.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema = 'legacy'`;
      console.log('Legacy Tables:', tables.map(t => t.table_name));
    } catch(e) {
      console.log('No legacy schema or error checking tables');
    }
    
    // Count modern users
    const userCount = await prisma.user.count();
    console.log('Modern User Count:', userCount);
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

checkSchemas();
