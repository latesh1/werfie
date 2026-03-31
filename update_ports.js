const fs = require('fs');
const files = [
  'ecosystem.config.js',
  '.env',
  'apps/backend/auth-service-js/.env',
  'adminBackend/.env',
  'apps/services/user/.env',
  'apps/services/content/.env',
  'apps/services/spaces-service/.env'
];
files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/5432/g, '5433');
    fs.writeFileSync(file, content);
    console.log(`Updated ${file}`);
  }
});
