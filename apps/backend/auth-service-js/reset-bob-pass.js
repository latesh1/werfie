const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

// Use the database URL from ENV or fallback
const prisma = new PrismaClient();

async function resetBobPassword() {
  const email = 'bob@gmail.com';
  const newPassword = 'bob@1234';
  
  console.log(`Resetting password for ${email} to ${newPassword}...`);
  
  const passwordHash = await bcrypt.hash(newPassword, 10);
  console.log('New hash generated:', passwordHash);
  
  try {
    // Try to update, if not exists, create
    const user = await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: {
        email,
        passwordHash,
        profile: {
          create: {
            handle: 'bob',
            name: 'Bob'
          }
        }
      }
    });
    console.log('User Bob updated/created successfully with id:', user.id);
  } catch (error) {
    console.error('Failed to reset password for Bob:', error.message);
  }
}

resetBobPassword().finally(() => prisma.$disconnect());
