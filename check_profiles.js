const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });
async function main() {
  await client.connect();
  const res = await client.query('SELECT * FROM "Profile"');
  console.log(JSON.stringify(res.rows));
  await client.end();
}
main(); 
