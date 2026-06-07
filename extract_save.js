const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');
const XLSX = require('xlsx');

const pdfPath = path.join(__dirname, '7_20', '实验7和20 三组分相图 电动势测定.pdf');
const xlsxPath = path.join(__dirname, '7_20', '7 20.xlsx');

(async () => {
  // Read PDF - save full text
  const pdfBuffer = fs.readFileSync(pdfPath);
  const pdfData = await pdf(pdfBuffer);
  fs.writeFileSync(path.join(__dirname, 'pdf_text.txt'), pdfData.text, 'utf-8');
  console.log('PDF text saved to pdf_text.txt, length:', pdfData.text.length);

  // Read XLSX - save each sheet as JSON
  const wb = XLSX.readFile(xlsxPath);
  console.log('Sheets:', wb.SheetNames);
  
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const outPath = path.join(__dirname, `xlsx_${name}.json`);
    fs.writeFileSync(outPath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`Sheet "${name}" saved, rows: ${data.length}`);
  });
  
  console.log('Done');
})();
