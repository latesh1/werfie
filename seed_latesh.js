const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

async function seedUser() {
  const email = 'latesh13@gmail.com';
  const password = 'latesh987';
  
  console.log(`Checking for user: ${email}...`);
  
  try {
    let user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      console.log('User not found. Creating...');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          institutionType: 'government',
          profile: {
            create: {
              name: 'Latesh Gupta',
              handle: 'latesh13',
              bio: 'System Administrator',
              isVerified: true
            }
          },
          institutionalProfile: {
            create: {
              institutionName: 'Werfie Admin Authority',
              institutionType: 'government',
              status: 'approved',
              isVerified: true
            }
          }
        }
      });
      console.log('User created successfully:', user.id);
    } else {
      console.log('User already exists. Updating password hash to ensure match...');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash }
      });
      console.log('User updated successfully.');
    }
    
  } catch (err) {
    console.error('Error seeding user:', err);
  } finally {
    await prisma.$disconnect();
  }
}

seedUser();
