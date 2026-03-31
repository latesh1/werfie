const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function run() {
  const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
  await client.connect();
  
  const resMax = await client.query('SELECT MAX(id) FROM legacy.users');
  const nextId = BigInt(resMax.rows[0].max || 0) + 1n;
  const passHash = await bcrypt.hash('bob@1234', 10);
  
  await client.query(`
    INSERT INTO legacy.users (
        id, username, email, password, created_at, updated_at, 
        firstname, lastname
    ) VALUES ($1, $2, $3, $4, NOW(), NOW(), $5, $6)`, 
    [nextId.toString(), 'bob', 'bob@gmail.com', passHash, 'Bob', 'User']);
  
  console.log('Bob inserted into legacy.users with ID: ' + nextId);
  await client.end();
}
run().catch(console.error);
