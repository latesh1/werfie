const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone' });
client.connect()
  .then(() => client.query('SELECT COUNT(*) FROM "Post"'))
  .then(res => {
    console.log(JSON.stringify(res.rows));
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
