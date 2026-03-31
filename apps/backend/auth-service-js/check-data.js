const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCounts() {
  const users = await prisma.user.count();
  const posts = await prisma.post.count();
  const spaces = await prisma.audioSpace.count();
  const profiles = await prisma.profile.count();
  
  console.log('--- Database Counts ---');
  console.log('Users:', users);
  console.log('Profiles:', profiles);
  console.log('Posts:', posts);
  console.log('AudioSpaces:', spaces);
  console.log('-----------------------');
  
  if (posts === 0) {
    console.log('Wait, 0 posts? Creating a sample post for latesh13@gmail.com...');
    const user = await prisma.user.findUnique({ where: { email: 'latesh13@gmail.com' } });
    if (user) {
      await prisma.post.create({
        data: {
          userId: user.id,
          content: 'Hello Werfie! This is the first post from the newly integrated system. 🚀'
        }
      });
      console.log('Sample post created successfully.');
    }
  }
}

checkCounts().finally(() => prisma.$disconnect());
