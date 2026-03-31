const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkData() {
  const posts = await prisma.post.findMany({
    take: 5,
    include: { user: { include: { profile: true } } }
  });
  console.log('Posts found:', posts.length);
  posts.forEach(p => {
    console.log(`- [${p.id}] ${p.user?.profile?.name || 'Unknown'}: ${p.content.substring(0, 30)}...`);
  });
  
  const audioSpaces = await prisma.audioSpace.findMany({ take: 5 });
  console.log('AudioSpaces found:', audioSpaces.length);
  
  if (posts.length === 0) {
    console.log('Creating sample posts...');
    const users = await prisma.user.findMany({ take: 2 });
    for (const user of users) {
       await prisma.post.create({
         data: {
           userId: user.id,
           content: `This is a sample post from ${user.email}! Welcome to Werfie.`
         }
       });
    }
    console.log('Sample posts created.');
  }
}

checkData().finally(() => prisma.$disconnect());
