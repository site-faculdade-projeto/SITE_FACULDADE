const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      if (!file.includes('node_modules')) {
        results = results.concat(walk(file));
      }
    } else { 
      if (file.endsWith('.js')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk('./server');
let totalReplaced = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace $1, $2, etc with ?
  // Only if they are standalone (e.g. $1, $10) and not part of a larger word
  const regex = /\$([0-9]+)/g;
  
  // Let's check if the file has any matches
  if (regex.test(content)) {
    // Reset lastIndex because we used test
    regex.lastIndex = 0;
    content = content.replace(regex, '?');
    fs.writeFileSync(file, content, 'utf8');
    console.log('Fixed:', file);
    totalReplaced++;
  }
});
console.log('Total files fixed:', totalReplaced);