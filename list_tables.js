const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname != \'pg_catalog\' AND schemaname != \'information_schema\''))
  .then(res => {
    console.log('Tables in xclone:', res.rows.map(r => r.tablename));
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
