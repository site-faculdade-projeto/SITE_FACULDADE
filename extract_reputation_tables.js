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

files.forEach(file => {
  const filePath = path.resolve(__dirname, file.path);
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    results[file.name] = data;
  } catch (e) {
    console.error(`Error reading ${file.name}:`, e.message);
  }
});

console.log(JSON.stringify(results, null, 2));
