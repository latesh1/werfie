const { Client } = require('pg');

async function finalDiagnose() {
    // Note: ecosystem.config.js uses port 5432 and database 'xclone'
    const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
    
    try {
        await client.connect();
        console.log('Connected to Host Postgres (5432/xclone)');
        
        // Check for common table names in public vs legacy
        const queries = [
            { label: 'Public - User', sql: 'SELECT COUNT(*) FROM public."User"' },
            { label: 'Public - Post', sql: 'SELECT COUNT(*) FROM public."Post"' },
            { label: 'Legacy - users', sql: 'SELECT COUNT(*) FROM legacy.users' },
            { label: 'Legacy - posts', sql: 'SELECT COUNT(*) FROM legacy.posts' },
            { label: 'Legacy - profiles', sql: 'SELECT COUNT(*) FROM legacy.profiles' }
        ];
        
        for (const q of queries) {
            try {
                const res = await client.query(q.sql);
                console.log(`${q.label}: ${res.rows[0].count}`);
            } catch (e) {
                console.log(`${q.label}: Table not found`);
            }
        }
        
    } catch (err) {
        console.error('Diagnosis Connection Failed:', err.message);
    } finally {
        await client.end();
    }
}

finalDiagnose();
