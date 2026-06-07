const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');
const XLSX = require('xlsx');

const pdfPath = path.join(__dirname, '16', '实验16黏度的测定及其应用.pdf');
const xlsxPath = path.join(__dirname, '16', 'A4组-实验16-预习报告待处理数据.xlsx');

(async () => {
  // Read PDF
  const pdfBuffer = fs.readFileSync(pdfPath);
  const pdfData = await pdf(pdfBuffer);
  fs.writeFileSync(path.join(__dirname, '16', 'pdf_text.txt'), pdfData.text, 'utf-8');
  console.log('PDF text saved, length:', pdfData.text.length);
  console.log('Pages:', pdfData.numpages);

  // Read XLSX
  const wb = XLSX.readFile(xlsxPath);
  console.log('Sheets:', wb.SheetNames);
  
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const outPath = path.join(__dirname, '16', `xlsx_${name}.json`);
    fs.writeFileSync(outPath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`Sheet "${name}" saved, rows: ${data.length}`);
  });
  
  // Print XLSX content
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    console.log(`\n=== ${name} ===`);
    data.forEach((row, i) => console.log(`[${i}]`, JSON.stringify(row)));
  });
  
  console.log('Done');
})();
