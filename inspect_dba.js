import XLSX from 'xlsx';

const workbook = XLSX.readFile('TARIFAS DBA AMAZON.xlsx');
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];

// Convert to JSON to see raw data
const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log("Sheet Name:", sheetName);
console.log("Data Preview:");
data.forEach((row, index) => {
    // Only print first 50 rows to avoid clutter, or filter for keywords
    if (index < 60) {
        console.log(`Row ${index}:`, JSON.stringify(row));
    }
});
