const fs = require('fs');
const files = [
  'apps/admin/vite.config.js',
  'apps/client/vite.config.js',
  '.env'
];
files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    // Replace all common variants of the old IP with the new one
    content = content.replace(/192\.168\.1\.8/g, '192.168.1.103');
    content = content.replace(/192\.168\.1\.37/g, '192.168.1.103');
    content = content.replace(/192\.168\.1\.108/g, '192.168.1.103');
    content = content.replace(/192\.168\.1\.107/g, '192.168.1.103');
    content = content.replace(/192\.168\.1\.4/g, '192.168.1.103');
    fs.writeFileSync(file, content);
    console.log(`Updated ${file}`);
  }
});
