const { Client } = require('pg');
const connectionString = "postgresql://xclone:xclone_dev_password@localhost:5432/xclone_db";
const client = new Client({ connectionString });
client.connect()
  .then(() => {
    console.log('Successfully connected to DB');
    return client.query('SELECT current_user, current_database()');
  })
  .then(res => {
    console.log('Result:', res.rows[0]);
    process.exit(0);
  })
  .catch(err => {
    console.error('Connection error:', err.message);
    process.exit(1);
  });
