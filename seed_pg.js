const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });

async function main() {
  await client.connect();
  try {
    console.log('Seed starting via PG...');
    
    // Profiles
    const users = await client.query('SELECT id, email FROM "User"');
    for (const u of users.rows) {
        const handle = u.email.split('@')[0];
        await client.query('INSERT INTO "Profile" (id, "userId", name, handle, "updatedAt") VALUES (gen_random_uuid(), $1, $2, $3, NOW()) ON CONFLICT ("userId") DO NOTHING', [u.id, handle, handle]);
    }

    // Trends
    await client.query('INSERT INTO "Trend" (id, category, topic, posts, "updatedAt") VALUES (gen_random_uuid(), \'trending\', \'#Werfie\', 1500, NOW()) ON CONFLICT DO NOTHING');
    await client.query('INSERT INTO "Trend" (id, category, topic, posts, "updatedAt") VALUES (gen_random_uuid(), \'news\', \'Global Tech 2026\', 800, NOW()) ON CONFLICT DO NOTHING');

    // Posts
    if (users.rows.length > 0) {
        const adminId = users.rows[0].id;
        await client.query('INSERT INTO "Post" (id, "userId", content, "updatedAt") VALUES (gen_random_uuid(), $1, \'Werfie platform is fully operational! ✨\', NOW())', [adminId]);
        await client.query('INSERT INTO "Post" (id, "userId", content, "updatedAt") VALUES (gen_random_uuid(), $1, \'Don’t forget to check the new Admin Panel updates.\', NOW())', [adminId]);
    }

    console.log('Seed finished via PG.');
  } finally {
    await client.end();
  }
}
main();
