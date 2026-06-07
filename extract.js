const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');
const XLSX = require('xlsx');

const pdfPath = path.join(__dirname, '7_20', '实验7和20 三组分相图 电动势测定.pdf');
const xlsxPath = path.join(__dirname, '7_20', '7 20.xlsx');

(async () => {
  // Read PDF
  const pdfBuffer = fs.readFileSync(pdfPath);
  const pdfData = await pdf(pdfBuffer);
  console.log('=== PDF TEXT ===');
  console.log(pdfData.text);
  console.log('=== END PDF ===\n');

  // Read XLSX
  const wb = XLSX.readFile(xlsxPath);
  console.log('=== XLSX SHEETS ===');
  console.log(wb.SheetNames);
  wb.SheetNames.forEach(name => {
    console.log(`\n--- Sheet: ${name} ---`);
    const ws = wb.Sheets[name];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    data.forEach((row, i) => console.log(`[${i}]`, JSON.stringify(row)));
  });
})();
