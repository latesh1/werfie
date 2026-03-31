const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
async function run() {
  await client.connect();
  const res = await client.query('SELECT column_name FROM information_schema.columns WHERE table_schema = \'legacy\' AND table_name = \'users\'');
  console.log(res.rows.map(r => r.column_name).join(', '));
  await client.end();
}
run();
