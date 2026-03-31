const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetPassword() {
  const email = 'latesh13@gmail.com';
  const newPassword = 'latesh987';
  
  console.log(`Resetting password for ${email} to ${newPassword}...`);
  
  const passwordHash = await bcrypt.hash(newPassword, 10);
  console.log('New hash generated:', passwordHash);
  
  try {
    const user = await prisma.user.update({
      where: { email },
      data: { passwordHash }
    });
    console.log('Password reset successful for user id:', user.id);
  } catch (error) {
    console.error('Failed to reset password:', error.message);
  }
}

resetPassword().finally(() => prisma.$disconnect());
