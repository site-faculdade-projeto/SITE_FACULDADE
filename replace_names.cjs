const fs = require('fs');
const path = require('path');

const dirsToScan = ['src', 'server', 'index.html'];
const excludePatterns = ['node_modules', 'public', '.git'];

function walkAndReplace(dir) {
    if (!fs.existsSync(dir)) return;
    const stat = fs.statSync(dir);
    if (stat.isFile()) {
        processFile(dir);
        return;
    }
    
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (excludePatterns.some(p => fullPath.includes(p))) continue;
        
        if (fs.statSync(fullPath).isDirectory()) {
            walkAndReplace(fullPath);
        } else {
            processFile(fullPath);
        }
    }
}

function processFile(filePath) {
    // Only process text files (skip images, etc.)
    if (!filePath.match(/\.(js|jsx|ts|tsx|html|css|json|md|txt)$/)) return;
    
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    
    // Replace names
    content = content.replace(/Bela Amori/gi, 'Artesão Conectado');
    content = content.replace(/belamori\.com\.br/gi, 'artesaoconectado.online');
    content = content.replace(/belamori/gi, 'artesaoconectado');
    content = content.replace(/BelaAmori/gi, 'ArtesaoConectado');
    
    if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Updated:', filePath);
    }
}

dirsToScan.forEach(walkAndReplace);
console.log('Done replacing names.');