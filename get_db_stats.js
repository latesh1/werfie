const { Client } = require('pg');

async function getStats() {
    const client = new Client({ 
        connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' 
    });
    
    try {
        await client.connect();
        console.log('Connected to xclone_db on port 5433');
        
        // Find all interactive tables in the public and legacy schemas
        const tablesQuery = `
            SELECT table_name, table_schema 
            FROM information_schema.tables 
            WHERE table_schema IN ('public', 'legacy') AND table_type = 'BASE TABLE'
        `;
        
        const tablesResult = await client.query(tablesQuery);
        console.log(`Found ${tablesResult.rows.length} tables. Calculating row counts...`);
        
        const stats = [];
        for (const row of tablesResult.rows) {
            const tableName = row.table_name;
            const schemaName = row.table_schema;
            
            try {
                // Use quotes for table names in case they are mixed case or reserved words
                const countRes = await client.query(`SELECT COUNT(*) FROM "${schemaName}"."${tableName}"`);
                stats.push({
                    table: tableName,
                    schema: schemaName,
                    count: parseInt(countRes.rows[0].count)
                });
            } catch (err) {
                console.error(`Failed to count table ${schemaName}.${tableName}:`, err.message);
            }
        }
        
        // Sort by count descending
        stats.sort((a, b) => b.count - a.count);
        
        console.log('\n--- Database Row Counts ---');
        console.table(stats);
        
        const total = stats.reduce((sum, s) => sum + s.count, 0);
        console.log(`\nTotal records across all tables: ${total}`);
        
    } catch (err) {
        console.error('Database Connection Error:', err.message);
    } finally {
        await client.end();
    }
}

getStats();
