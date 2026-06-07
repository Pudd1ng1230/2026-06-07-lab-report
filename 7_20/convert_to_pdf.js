/**
 * convert_to_pdf.js — 将 docx 转换为 PDF
 * 使用 mammoth (docx→HTML) + puppeteer-core (HTML→PDF)
 */

const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const puppeteer = require('puppeteer-core');

const docxPath = path.join(__dirname, '实验7和20_实验报告.docx');
const pdfPath = path.join(__dirname, '实验7和20_实验报告.pdf');

(async () => {
  console.log('Step 1: 将 docx 转换为 HTML...');
  
  // 使用 mammoth 转换 docx → HTML
  const result = await mammoth.convertToHtml({ path: docxPath });
  let html = result.value;
  
  if (result.messages.length > 0) {
    console.log('Mammoth warnings:', result.messages.map(m => m.message).join('; '));
  }
  
  // 包装为完整 HTML，添加中文字体支持
  const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  @page {
    size: A4;
    margin: 25mm 20mm 25mm 20mm;
  }
  body {
    font-family: "SimSun", "宋体", serif;
    font-size: 12pt;
    line-height: 1.8;
    color: #000;
    margin: 0;
    padding: 0;
  }
  h1, h2, h3, h4 {
    font-family: "SimHei", "黑体", sans-serif;
  }
  h1 { font-size: 16pt; text-align: center; margin-bottom: 0.5em; }
  h2 { font-size: 14pt; margin-top: 1em; }
  h3 { font-size: 12pt; }
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 8px 0;
    font-size: 9pt;
  }
  table, th, td {
    border: 1px solid #333;
  }
  th {
    background-color: #f0f0f0;
    font-family: "SimHei", "黑体", sans-serif;
    font-weight: bold;
    padding: 4px 6px;
    text-align: center;
  }
  td {
    padding: 3px 6px;
    text-align: center;
  }
  p {
    margin: 4px 0;
    text-indent: 2em;
  }
  p.no-indent {
    text-indent: 0;
  }
  img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 12px auto;
  }
  .page-break {
    page-break-before: always;
  }
</style>
</head>
<body>
${html}
</body>
</html>`;
  
  console.log(`HTML 长度: ${fullHtml.length} 字符`);
  
  console.log('Step 2: 使用 Chrome 渲染为 PDF...');
  
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  
  const page = await browser.newPage();
  await page.setContent(fullHtml, { waitUntil: 'networkidle0', timeout: 30000 });
  
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' },
    printBackground: true,
    displayHeaderFooter: false,
  });
  
  await browser.close();
  
  const stat = fs.statSync(pdfPath);
  console.log(`PDF 已生成: ${pdfPath}`);
  console.log(`大小: ${(stat.size / 1024).toFixed(1)} KB`);
})();
