const { Client } = require('pg');

async function createViews() {
    const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
    
    try {
        await client.connect();
        
        // 1. Drop existing if any
        const dropQueries = [
            'DROP VIEW IF EXISTS public."User" CASCADE',
            'DROP TABLE IF EXISTS public."User" CASCADE',
            'DROP VIEW IF EXISTS public."Profile" CASCADE',
            'DROP TABLE IF EXISTS public."Profile" CASCADE',
            'DROP VIEW IF EXISTS public."Post" CASCADE',
            'DROP TABLE IF EXISTS public."Post" CASCADE',
            'DROP VIEW IF EXISTS public."Follow" CASCADE',
            'DROP TABLE IF EXISTS public."Follow" CASCADE'
        ];

        for (const q of dropQueries) {
            try { await client.query(q); } catch(e) {}
        }

        // 2. Create User View
        await client.query(`
            CREATE VIEW public."User" AS
            SELECT 
                id::text as id, 
                email, 
                password as "passwordHash", 
                COALESCE(created_at, NOW()) as "createdAt", 
                COALESCE(updated_at, NOW()) as "updatedAt"
            FROM legacy.users;
        `);

        // 3. Create Profile View
        await client.query(`
            CREATE VIEW public."Profile" AS
            SELECT 
                id::text as id, 
                id::text as "userId",
                username as handle,
                CONCAT(firstname, ' ', lastname) as name,
                about_me as bio,
                city as location,
                website,
                profile_image as avatar,
                cover_image as banner,
                COALESCE(created_at, NOW()) as "createdAt",
                COALESCE(updated_at, NOW()) as "updatedAt"
            FROM legacy.users;
        `);

        // 4. Create Post View
        await client.query(`
            CREATE VIEW public."Post" AS
            SELECT 
                id::text as id, 
                user_id::text as "userId", 
                body as content, 
                COALESCE(created_at, NOW()) as "createdAt", 
                COALESCE(updated_at, NOW()) as "updatedAt"
            FROM legacy.posts;
        `);

        // 5. Create Follow View
        await client.query(`
            CREATE VIEW public."Follow" AS
            SELECT 
                id::text as id, 
                user_id::text as "followerId", 
                followed_id::text as "followingId", 
                COALESCE(created_at, NOW()) as "createdAt"
            FROM legacy.followers;
        `);

        console.log('All Views created successfully.');

    } catch (err) {
        console.error('View Creation Failed:', err.message);
    } finally {
        await client.end();
    }
}

createViews();
