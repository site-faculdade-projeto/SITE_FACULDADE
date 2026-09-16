const fs = require('fs');
const path = require('path');

const publicHtmlDir = path.join(__dirname, 'public_html');
const serverDir = path.join(__dirname, 'server');
const distDir = path.join(__dirname, 'dist');

// Função para remover diretórios recursivamente
function deleteFolderRecursive(directoryPath) {
  if (fs.existsSync(directoryPath)) {
    fs.readdirSync(directoryPath).forEach((file, index) => {
      const curPath = path.join(directoryPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        deleteFolderRecursive(curPath);
      } else {
        // não deletar o .htaccess original por enquanto, vamos apenas sobrescrever depois
        if (file !== '.htaccess') {
          fs.unlinkSync(curPath);
        }
      }
    });
    // Não deleta o próprio public_html
    if (directoryPath !== publicHtmlDir) {
      fs.rmdirSync(directoryPath);
    }
  }
}

// Função para copiar diretórios recursivamente
function copyFolderSync(from, to) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }
  fs.readdirSync(from).forEach(element => {
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    if (fs.lstatSync(fromPath).isFile()) {
      fs.copyFileSync(fromPath, toPath);
    } else {
      copyFolderSync(fromPath, toPath);
    }
  });
}

console.log('Limpando public_html (mantendo .htaccess)...');
deleteFolderRecursive(publicHtmlDir);

console.log('Copiando backend (server/) para public_html...');
copyFolderSync(serverDir, publicHtmlDir);

console.log('Copiando frontend (dist/) para public_html/public...');
copyFolderSync(distDir, path.join(publicHtmlDir, 'public'));

console.log('Preparação concluída.');
