const { Client } = require('pg');

async function testConnection(user, password, database) {
    const client = new Client({
        host: 'localhost',
        port: 5432,
        user: user,
        password: password,
        database: database,
    });
    try {
        await client.connect();
        console.log(`SUCCESS: user=${user}, password=${password}, database=${database}`);
        await client.end();
        return true;
    } catch (err) {
        console.log(`FAILED: user=${user}, password=${password}, database=${database} - ${err.message}`);
        return false;
    }
}

async function run() {
    const users = ['xclone', 'postgres'];
    const passwords = ['aspire', 'xclone_dev_password', 'password'];
    const dbs = ['xclone_db', 'xclone', 'postgres'];

    for (const u of users) {
        for (const p of passwords) {
            for (const d of dbs) {
                if (await testConnection(u, p, d)) {
                    console.log('\nFOUND WORKING CREDENTIALS!');
                    process.exit(0);
                }
            }
        }
    }
}

run();
