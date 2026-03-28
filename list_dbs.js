const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/postgres" // Connect to 'postgres' db first
});
client.connect()
  .then(() => client.query('SELECT datname FROM pg_database WHERE datistemplate = false'))
  .then(res => {
    console.log('Databases:', res.rows.map(r => r.datname));
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
