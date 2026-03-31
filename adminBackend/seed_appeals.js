const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding mock appeals inside Report entity...');
  
  // Find a user to link to
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No users found in database, cannot seed appeals.');
    return;
  }

  // Clear existing mockup appeals to prevent duplicates
  await prisma.report.deleteMany({
    where: { type: 'appeal' }
  });

  // Create mock appeals
  await prisma.report.createMany({
    data: [
      {
        type: 'appeal',
        reporterId: user.id,
        targetType: 'Account Suspension',
        targetId: user.id,
        reason: 'I believe my account was hacked and used to spread spam. Please review.',
        status: 'pending'
      },
      {
        type: 'appeal',
        reporterId: user.id,
        targetType: 'Post Removal',
        targetId: 'post_123',
        reason: 'The post was falsely flagged as copyright infringement by an automated system.',
        status: 'pending'
      },
      {
        type: 'appeal',
        reporterId: user.id,
        targetType: 'Shadowban',
        targetId: user.id,
        reason: 'My engagements have dropped to zero after discussing controversial topics safely.',
        status: 'pending'
      }
    ]
  });

  console.log('Successfully seeded 3 mock appeals.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
