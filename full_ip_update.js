const fs = require('fs');
const path = require('path');

function walk(dir, callback) {
  fs.readdirSync(dir).forEach( f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
        if (f !== 'node_modules' && f !== '.git' && f !== '.next') {
            walk(dirPath, callback);
        }
    } else {
        callback(path.join(dir, f));
    }
  });
}

const targetIP = '192.168.1.103';
const ipPattern = /192\.168\.1\.\d+/g;

walk('.', (filePath) => {
    const ext = path.extname(filePath);
    if (['.js', '.ts', '.jsx', '.tsx', '.env', '.json', '.yml', '.yaml', '.md'].includes(ext)) {
        let content = fs.readFileSync(filePath, 'utf8');
        if (ipPattern.test(content)) {
            const newContent = content.replace(ipPattern, targetIP);
            if (newContent !== content) {
                fs.writeFileSync(filePath, newContent);
                console.log(`Updated IP in: ${filePath}`);
            }
        }
    }
});
