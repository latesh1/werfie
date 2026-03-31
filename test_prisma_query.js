const { PrismaClient } = require('@prisma/client');

// Use the same DATABASE_URL as in ecosystem.config.js
process.env.DATABASE_URL = "postgresql://postgres:aspire@localhost:5432/xclone?options=-c%20search_path=legacy,public";

const prisma = new PrismaClient();

async function test() {
    try {
        console.log('Testing prisma.post.findMany() on public.Post view...');
        const posts = await prisma.post.findMany({
            take: 5,
            select: {
                id: true,
                content: true,
                createdAt: true,
                userId: true
            }
        });
        console.log('Success! Found posts:', posts.length);
        if (posts.length > 0) {
            console.log('First post:', JSON.stringify(posts[0], null, 2));
        }
    } catch (err) {
        console.error('Prisma Error:', err.message);
        if (err.stack) console.error(err.stack);
    } finally {
        await prisma.$disconnect();
    }
}

test();
