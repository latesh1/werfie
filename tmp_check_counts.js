const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
async function run() {
  await client.connect();
  const res = await client.query("SELECT schemaname, tablename FROM pg_catalog.pg_tables WHERE tablename = 'users' OR tablename = 'User' OR tablename = 'admins'");
  console.log(JSON.stringify(res.rows, null, 2));
  
  for (const row of res.rows) {
      try {
          const countRes = await client.query(`SELECT COUNT(*) FROM "${row.schemaname}"."${row.tablename}"`);
          console.log(`${row.schemaname}.${row.tablename}: ${countRes.rows[0].count}`);
      } catch (e) {
          console.error(`Error counting ${row.schemaname}.${row.tablename}:`, e.message);
      }
  }
  
  await client.end();
}
run();
