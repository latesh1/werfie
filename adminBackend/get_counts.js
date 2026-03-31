const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const userCount = await prisma.user.count();
    const postCount = await prisma.post.count();
    const spaceCount = await prisma.audioSpace.count();
    const reportCount = await prisma.report.count();
    const communityCount = await prisma.community.count();
    const adAccountCount = await prisma.adAccount.count();
    
    console.log(JSON.stringify({
      users: userCount,
      posts: postCount,
      spaces: spaceCount,
      reports: reportCount,
      communities: communityCount,
      adAccounts: adAccountCount
    }, null, 2));
    
  } catch (err) {
    console.error('ERROR:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
