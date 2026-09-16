const fs = require('fs');
const path = require('path');

const srcBase = 'C:\\Users\\Ricardo Gomes\\Desktop\\SITEBIBIMIX\\SITEBIBIMIX';
const destBase = 'D:\\Users\\Public\\SITE_FACUL\\SITE-FACUL';
const listPath = path.join(destBase, 'lista_arquivos_projeto.txt');

const content = fs.readFileSync(listPath, 'utf16le');
const lines = content.split('\n');

let currentDir = '';

for (let i = 0; i < lines.length; i++) {
  let line = lines[i].trim();
  if (!line) continue;
  
  let dirPart = '';
  let filePart = '';

  if (line.startsWith('Diretório:')) {
    if (line.includes('| Arquivo:')) {
      const parts = line.split('| Arquivo:');
      dirPart = parts[0].replace('Diretório:', '').trim();
      filePart = parts[1].trim();
    } else {
      dirPart = line.replace('Diretório:', '').trim();
      // look ahead for Arquivo:
      if (i + 1 < lines.length && lines[i+1].trim().startsWith('Arquivo:')) {
        filePart = lines[i+1].trim().replace('Arquivo:', '').trim();
        i++;
      }
    }
  }

  if (dirPart && filePart) {
    const srcPath = path.join(dirPart, filePart);
    const relPath = path.relative(srcBase, srcPath);
    const destPath = path.join(destBase, relPath);

    // Skip server/.env to maintain local DB settings if it was in the list
    if (relPath === 'server\\.env' || relPath === 'server/.env') {
      console.log('Skipping .env to preserve connection');
      continue;
    }

    try {
      if (fs.existsSync(srcPath)) {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(srcPath, destPath);
        console.log(`Copied: ${relPath}`);
      } else {
        console.log(`Source not found: ${srcPath}`);
      }
    } catch (err) {
      console.error(`Error copying ${relPath}:`, err.message);
    }
  }
}
