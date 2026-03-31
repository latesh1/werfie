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

const pattern1 = /search_path=legacy,public/g;
const replacement1 = 'search_path=legacy,public';

const pattern2 = /search_path=legacy,public/g;
const replacement2 = 'search_path=legacy,public';

// Also ensure we use port 5432 and database xclone where xclone_db or 5433 is used
const pattern3 = /localhost:5433\/xclone_db/g;
const replacement3 = 'localhost:5432/xclone';

walk('.', (filePath) => {
    const ext = path.extname(filePath);
    const fileName = path.basename(filePath);
    if (ext === '.js' || ext === '.env' || fileName.startsWith('.env') || ext === '.json') {
        try {
            let content = fs.readFileSync(filePath, 'utf8');
            let newContent = content.replace(pattern1, replacement1);
            newContent = newContent.replace(pattern2, replacement2);
            newContent = newContent.replace(pattern3, replacement3);
            
            if (newContent !== content) {
                fs.writeFileSync(filePath, newContent);
                console.log(`Updated Search Path/DB in: ${filePath}`);
            }
        } catch (e) {}
    }
});
