const fs = require('fs');
const path = require('path');

const NEW_DB_URL = 'postgresql://xclone:xclone_dev_password@localhost:5432/xclone_db';
// Keep existing options if present, or add default search path
const FIX_OPTIONS = '?options=-c%20search_path=legacy,public';

function fixEnvFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;
    
    // Replace DATABASE_URL
    content = content.replace(/DATABASE_URL=["']?postgresql:\/\/([^@]+)@([^/]+)\/([^?"' \n]+)([^"' \n]*)["']?/g, (match, creds, host, db, options) => {
        console.log(`Found DATABASE_URL in ${filePath}: ${match}`);
        return `DATABASE_URL="${NEW_DB_URL}${FIX_OPTIONS}"`;
    });
    
    if (content !== original) {
        fs.writeFileSync(filePath, content);
        console.log(`Updated ${filePath}`);
    }
}

// Fix all known .env files
const envFiles = [
    '.env',
    'adminBackend/.env',
    'apps/backend/auth-service-js/.env',
    'apps/services/analytics/.env',
    'apps/services/content/.env',
    'apps/services/messaging/.env',
    'apps/services/moderation/.env',
    'apps/services/monetization/.env',
    'apps/services/notification/.env',
    'apps/services/search/.env',
    'apps/services/settings/.env',
    'apps/services/spaces-service/.env',
    'apps/services/timeline/.env',
    'apps/services/user/.env'
];

envFiles.forEach(f => fixEnvFile(path.join(process.cwd(), f)));

// Fix ecosystem.config.js
const pm2ConfigPath = path.join(process.cwd(), 'ecosystem.config.js');
if (fs.existsSync(pm2ConfigPath)) {
    let content = fs.readFileSync(pm2ConfigPath, 'utf8');
    const original = content;
    
    // Replace DATABASE_URL in env objects
    content = content.replace(/DATABASE_URL: ["']?postgresql:\/\/([^@]+)@([^/]+)\/([^?"' \n]+)([^"' \n]*)["']?/g, (match, creds, host, db, options) => {
        return `DATABASE_URL: "${NEW_DB_URL}${FIX_OPTIONS}"`;
    });
    
    if (content !== original) {
        fs.writeFileSync(pm2ConfigPath, content);
        console.log(`Updated ecosystem.config.js`);
    }
}
