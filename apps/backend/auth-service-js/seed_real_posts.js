const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany({ take: 2 });
    if (users.length === 0) {
        console.log('No users found. Please seed users first.');
        return;
    }
    
    const admin = users.find(u => u.email === 'latesh13@gmail.com') || users[0];
    const user2 = users[1] || users[0];

    const postCount = await prisma.post.count();
    if (postCount === 0) {
        await prisma.post.createMany({
            data: [
                {
                    userId: admin.id,
                    content: "This is my first post on Werfie! 🚀",
                    createdAt: new Date()
                },
                {
                    userId: user2.id,
                    content: "Hello everyone, what's happening today?",
                    createdAt: new Date()
                },
                {
                    userId: admin.id,
                    content: "Excited to share the new updates to the admin panel! #Werfie #Update",
                    createdAt: new Date()
                }
            ]
        });
        console.log('Seeded 3 real posts.');
    } else {
        console.log(`Post table already has ${postCount} posts.`);
    }
  } catch (err) {
    console.error('Seeding posts failed:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
