const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });
client.connect()
  .then(() => client.query('SELECT * FROM "User" LIMIT 1'))
  .then(res => {
    console.log(Object.keys(res.rows[0]));
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
