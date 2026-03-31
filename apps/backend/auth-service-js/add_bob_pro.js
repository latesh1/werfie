const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function run() {
  const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
  await client.connect();
  
  const sample = await client.query('SELECT * FROM legacy.users LIMIT 1');
  if (sample.rows.length === 0) {
      console.log('No users found in legacy to copy from');
      return;
  }
  
  const user = sample.rows[0];
  const resMax = await client.query('SELECT MAX(id) FROM legacy.users');
  user.id = (BigInt(resMax.rows[0].max || 0) + 1n).toString();
  user.email = 'bob@gmail.com';
  user.username = 'bob';
  user.password = await bcrypt.hash('bob@1234', 10);
  
  const columns = Object.keys(user);
  const values = Object.values(user);
  const placeholders = values.map((_, i) => '$' + (i + 1)).join(', ');
  
  await client.query('INSERT INTO legacy.users (' + columns.map(c => '"' + c + '"').join(', ') + ') VALUES (' + placeholders + ')', values);
  console.log('Bob inserted into legacy.users successfully with ID: ' + user.id);
  await client.end();
}
run().catch(console.error);
