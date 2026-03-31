const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://postgres:aspire@localhost:5432/xclone' });
async function run() {
  await client.connect();
  const res = await client.query('SELECT table_name FROM information_schema.tables WHERE table_schema = \'legacy\' AND table_type = \'BASE TABLE\'');
  console.log(res.rows.map(r => r.table_name).join(', '));
  await client.end();
}
run();
