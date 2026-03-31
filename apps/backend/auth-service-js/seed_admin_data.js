const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  const email = 'latesh13@gmail.com';
  const password = 'latesh987';
  const passwordHash = await bcrypt.hash(password, 10);
  
  try {
    // 1. Create/Update Admin User
    const admin = await prisma.user.upsert({
      where: { email },
      update: { passwordHash, role: 'ADMIN' },
      create: {
        email,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE'
      }
    });
    console.log('Admin user upserted:', admin.id);

    // 2. Create another user to report
    const victim = await prisma.user.upsert({
        where: { email: 'victim@example.com' },
        update: {},
        create: {
            email: 'victim@example.com',
            passwordHash: await bcrypt.hash('password123', 10),
            role: 'USER',
            profile: {
                create: {
                    name: 'Victim User',
                    handle: 'victim_user'
                }
            }
        }
    });
    console.log('Victim user upserted:', victim.id);

    // 3. Create some reports/appeals if table is empty
    const reportCount = await prisma.report.count();
    if (reportCount === 0) {
        await prisma.report.createMany({
            data: [
                {
                    targetId: 'post-1',
                    targetType: 'post',
                    reporterId: admin.id,
                    reason: 'Spam content',
                    status: 'pending',
                    type: 'report'
                },
                {
                    targetId: 'post-2',
                    targetType: 'post',
                    reporterId: victim.id,
                    reason: 'Harassment',
                    status: 'resolved',
                    type: 'report'
                },
                {
                    targetId: 'post-3',
                    targetType: 'post',
                    reporterId: admin.id,
                    reason: 'Please restore my post, it was not violating policies',
                    status: 'pending',
                    type: 'appeal'
                }
            ]
        });
        console.log('Seeded 3 reports/appeals.');
    } else {
        console.log('Report table already has data.');
    }
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
