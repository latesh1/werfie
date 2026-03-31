const { Client } = require('pg');

async function checkRealData() {
    const connections = [
        { name: 'Host 5432 (xclone)', url: 'postgresql://postgres:aspire@localhost:5432/xclone' },
        { name: 'Host 5432 (postgres)', url: 'postgresql://postgres:aspire@localhost:5432/postgres' },
        { name: 'Docker 5433 (xclone_db)', url: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' }
    ];
    
    for (const conn of connections) {
        console.log(`\n--- Checking Connection: ${conn.name} ---`);
        const client = new Client({ connectionString: conn.url });
        
        try {
            await client.connect();
            console.log(`SUCCESS: Connected to ${conn.name}`);
            
            // List schemas
            const schemasRes = await client.query('SELECT schema_name FROM information_schema.schemata');
            const schemas = schemasRes.rows.map(r => r.schema_name).filter(s => !s.startsWith('pg_') && s !== 'information_schema');
            console.log('Schemas found:', schemas.join(', '));
            
            for (const schema of schemas) {
                try {
                    // Try to find large tables in this schema
                    const counts = await client.query(`
                        SELECT table_name, (xpath('/row/cnt/text()', xml_count))[1]::text::int as count
                        FROM (
                            SELECT table_name, query_to_xml(format('SELECT count(*) as cnt FROM %I.%I', table_schema, table_name), false, true, '') as xml_count
                            FROM information_schema.tables
                            WHERE table_schema = $1 AND table_type = 'BASE TABLE'
                        ) AS t
                        ORDER BY count DESC
                    `, [schema]);
                    
                    if (counts.rows.length > 0) {
                        console.log(`Counts for schema "${schema}":`);
                        const top = counts.rows.slice(0, 5);
                        top.forEach(r => console.log(`  - ${r.table_name}: ${r.count}`));
                    }
                } catch (e) {
                    // console.error(`Error counting schema ${schema}:`, e.message);
                }
            }
            
            await client.end();
        } catch (err) {
            console.error(`FAILED: ${conn.name} - ${err.message}`);
        }
    }
}

checkRealData();
