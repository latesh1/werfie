const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
async function run() {
  await client.connect();
  const res = await client.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'legacy' AND table_name = 'users'");
  console.log(JSON.stringify(res.rows, null, 2));
  
  const firstUser = await client.query("SELECT * FROM legacy.users LIMIT 1");
  console.log(JSON.stringify(firstUser.rows, null, 2));
  
  await client.end();
}
run();
