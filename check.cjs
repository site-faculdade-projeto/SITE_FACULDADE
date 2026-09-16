const fs = require('fs');
const code = fs.readFileSync('d:/Users/Public/SITE_FACUL/SITE-FACUL/server/routes/admin.js', 'utf8');
const lines = code.split('\n');
lines.forEach((line, i) => {
  if (line.includes('"${') || line.match(/"[^"]*\$\{[^}]*\}[^"]*"/)) {
    console.log(`Line ${i + 1}: ${line}`);
  }
});
