import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const files = [
  { name: 'yellow', path: 'tabela de frete REPUTACAO AMARELA.xlsx' },
  { name: 'red', path: 'tabela de frete REPUTACAO VERMELHA.xlsx' }
];

const results = {};

function parseWeight(wStr) {
    if (typeof wStr !== 'string') return 150; // Fallback
    if (wStr.includes('Até')) return parseFloat(wStr.replace('Até', '').replace('kg', '').replace(',', '.').trim());
    if (wStr.includes('De')) {
        const parts = wStr.split(' a ');
        if (parts.length > 1) return parseFloat(parts[1].replace('kg', '').replace(',', '.').trim());
    }
    if (wStr.includes('Mais de')) return Infinity;
    return 0;
}

function parseCost(val) {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
        return parseFloat(val.replace('R$', '').replace('.', '').replace(',', '.').trim()) || 0;
    }
    return 0;
}

const formattedTables = {};

files.forEach(file => {
  const filePath = path.resolve(__dirname, file.path);
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  // Skip header
  const rows = data.slice(1);
  formattedTables[file.name] = rows.map(row => {
      const weight = parseWeight(row[0]);
      // Costs are cols 1 to 8 (8 cols)
      const costs = row.slice(1, 9).map(parseCost);
      return { max: weight, costs };
  });
});

console.log(JSON.stringify(formattedTables, null, 2));
