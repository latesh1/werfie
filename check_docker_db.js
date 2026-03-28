const { Client } = require('pg');
const client = new Client({
  connectionString: "postgresql://xclone:xclone_dev_password@localhost:5432/xclone_db"
});
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "User"'))
  .then(res => {
    console.log('User count in Docker (xclone_db):', res.rows[0].count);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error connecting to Docker Postgres:', err.message);
    process.exit(1);
  });
