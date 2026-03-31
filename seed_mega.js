const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Starting Mega-Seed...');

    // 1. Get existing or create users
    const admin = await prisma.user.upsert({
      where: { email: 'latesh13@gmail.com' },
      update: { role: 'ADMIN' },
      create: { 
        email: 'latesh13@gmail.com', 
        passwordHash: '$2b$10$7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y3Z7Z/Y', // dummy
        role: 'ADMIN'
      }
    });

    const user1 = await prisma.user.create({ data: { email: 'user1@test.com', passwordHash: '...', role: 'USER' } }).catch(() => prisma.user.findUnique({ where: { email: 'user1@test.com' } }));
    const user2 = await prisma.user.create({ data: { email: 'user2@test.com', passwordHash: '...', role: 'USER' } }).catch(() => prisma.user.findUnique({ where: { email: 'user2@test.com' } }));

    // 2. Create Profiles
    for (const u of [admin, user1, user2]) {
        await prisma.profile.upsert({
            where: { userId: u.id },
            update: {},
            create: {
                userId: u.id,
                name: u.email.split('@')[0],
                handle: u.email.split('@')[0] + '_' + Math.floor(Math.random()*100)
            }
        });
    }

    // 3. Create Posts
    const postCount = await prisma.post.count();
    if (postCount < 10) {
        await prisma.post.createMany({
            data: [
                { userId: user1.id, content: "What a great morning! #Werfie" },
                { userId: user2.id, content: "Looking for recommendations for the best developer tools." },
                { userId: admin.id, content: "Werfie is now live with enhanced moderation!" },
                { userId: user1.id, content: "Anyone else seeing the beautiful sunset?" },
                { userId: user2.id, content: "Just reached 1000 followers! Thanks everyone." }
            ]
        });
    }

    // 4. Create Reports (for Admin)
    const reports = await prisma.report.createMany({
        data: [
            { targetId: 'post-123', targetType: 'post', reporterId: user1.id, reason: 'Spam', status: 'pending' },
            { targetId: 'user-456', targetType: 'user', reporterId: admin.id, reason: 'Harassment', status: 'pending' }
        ]
    }).catch(e => console.log('Reports already exist or failed'));

    // 5. Create Trends
    await prisma.trend.createMany({
        data: [
            { category: 'trending', topic: '#Werfie', posts: 1500 },
            { category: 'news', topic: 'Global Tech Summit 2026', posts: 800 },
            { category: 'entertainment', topic: 'Movie Release Night', posts: 1200 }
        ]
    }).catch(() => {});

    // 6. Create Community
    const community = await prisma.community.create({
        data: {
            name: "Dev Collective",
            description: "A hub for developers and creators.",
            membersCount: "1.2K"
        }
    }).catch(() => prisma.community.findFirst({ where: { name: "Dev Collective" } }));

    if (community) {
        await prisma.communityMember.upsert({
            where: { userId_communityId: { userId: admin.id, communityId: community.id } },
            update: {},
            create: { userId: admin.id, communityId: community.id }
        });
    }

    console.log('Mega-Seed complete.');
  } catch (err) {
    console.error('Mega-Seed Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
