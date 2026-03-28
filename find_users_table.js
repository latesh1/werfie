const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query('SELECT schemaname, tablename FROM pg_catalog.pg_tables WHERE tablename = \'users\''))
  .then(res => {
    console.log('Users table location:', res.rows);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
