const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcrypt');

async function seed() {
    const email = 'latesh13@gmail.com';
    const password = 'latesh987';
    const passwordHash = await bcrypt.hash(password, 10);

    try {
        console.log(`Checking for user: ${email}...`);
        const user = await prisma.user.upsert({
            where: { email },
            update: { 
                passwordHash,
                institutionType: 'government',
                role: 'ADMIN'
            },
            create: {
                email,
                passwordHash,
                role: 'ADMIN',
                institutionType: 'government',
                profile: {
                    create: {
                        name: 'Latesh Gupta',
                        handle: 'latesh13',
                        bio: 'System Admin',
                        verified: true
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
        console.log('✔ User latesh13@gmail.com created/updated:', user.id);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
    } finally {
        await prisma.$disconnect();
    }
}

seed();
