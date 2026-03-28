const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://postgres:aspire@localhost:5432/xclone"
});
client.connect()
  .then(() => client.query(`
    select schemaname, relname, n_live_tup 
    from pg_stat_user_tables 
    where relname = 'User'
  `))
  .then(res => {
    console.log('Schemas and user counts:', res.rows);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
