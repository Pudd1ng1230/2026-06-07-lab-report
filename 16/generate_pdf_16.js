/**
 * generate_pdf_16.js — 实验16 黏度法测定聚乙烯醇摩尔质量 PDF 生成
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const puppeteer = require('puppeteer-core');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp16_data.json'), 'utf-8'));

// ============================================================
// 图表：所有组的 η_sp/c vs c 外推图
// ============================================================
function drawExtrapolationChart(data) {
  const W = 700, H = 480;
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

  const mx = 80, my = 40, pw = 560, ph = 380;
  
  // 找范围
  let xMax = 0, yMax = 0, yMin = 1;
  data.forEach(d => d.points.forEach(p => {
    if (p.c > xMax) xMax = p.c;
    if (p.eta_sp_c > yMax) yMax = p.eta_sp_c;
    if (p.eta_sp_c < yMin) yMin = p.eta_sp_c;
  }));
  xMax = Math.ceil(xMax / 0.5) * 0.5 + 0.5;
  yMax = Math.ceil(yMax / 0.01) * 0.01 + 0.01;
  yMin = Math.floor(yMin / 0.01) * 0.01 - 0.01;
  
  function toX(x) { return mx + (x / xMax) * pw; }
  function toY(y) { return my + ph - ((y - yMin) / (yMax - yMin)) * ph; }
  
  // 网格
  ctx.strokeStyle = '#f0f0f0'; ctx.lineWidth = 0.5;
  for (let x = 0; x <= xMax; x += 1) {
    ctx.beginPath(); ctx.moveTo(toX(x), my); ctx.lineTo(toX(x), my+ph); ctx.stroke();
  }
  for (let y = yMin; y <= yMax; y += 0.01) {
    ctx.beginPath(); ctx.moveTo(mx, toY(y)); ctx.lineTo(mx+pw, toY(y)); ctx.stroke();
  }
  
  // 轴
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(mx, toY(yMin)); ctx.lineTo(mx, toY(yMax)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toX(0), toY(0)); ctx.lineTo(toX(xMax), toY(0)); ctx.stroke();
  
  // 刻度
  ctx.fillStyle = '#333'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
  for (let x = 0; x <= xMax; x += 1) ctx.fillText(x.toFixed(1), toX(x), my+ph+14);
  ctx.textAlign = 'right';
  for (let y = yMin; y <= yMax; y += 0.01) ctx.fillText(y.toFixed(2), mx-5, toY(y)+4);
  
  // 轴标签
  ctx.textAlign = 'center'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('c / g·L⁻¹', mx+pw/2, my+ph+32);
  ctx.save(); ctx.translate(mx-50, my+ph/2); ctx.rotate(-Math.PI/2);
  ctx.fillText('η_sp/c 或 ln(η_r)/c / L·g⁻¹', 0, 0); ctx.restore();
  
  // 颜色
  const colors = ['#2d9ba8','#e87850','#5a8f3c','#8e44ad','#2980b9','#c0392b','#d35400'];
  
  // 每组画点+线
  data.forEach((d, gi) => {
    const c = colors[gi % colors.length];
    const xs = d.points.map(p => p.c);
    const ys = d.points.map(p => p.eta_sp_c);
    
    // 数据点
    ctx.fillStyle = c;
    xs.forEach((x, i) => {
      ctx.beginPath(); ctx.arc(toX(x), toY(ys[i]), 4, 0, Math.PI*2); ctx.fill();
    });
    
    // 回归线
    ctx.strokeStyle = c; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(d.fit_sp.intercept));
    ctx.lineTo(toX(xMax), toY(d.fit_sp.intercept + d.fit_sp.slope * xMax));
    ctx.stroke();
    
    // 截距标记
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(toX(0), toY(d.fit_sp.intercept), 4.5, 0, Math.PI*2); ctx.fill();
    
    // 标签
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'left';
    const lx = toX(xs[xs.length-1]) + 5;
    ctx.fillText(d.id, lx, toY(ys[ys.length-1])+3);
  });
  
  // 标题
  ctx.fillStyle = '#000'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('η_sp/c — c 外推求 [η]（全部 A4 组）', mx+pw/2, my-18);
  ctx.fillText('T = 30°C    c₀ = 5 g/L', mx+pw/2, my-3);
  
  return cv.toBuffer('image/png');
}

const imgChart = drawExtrapolationChart(data).toString('base64');
console.log('图表已生成');

// ============================================================
// 构建 HTML
// ============================================================
function buildDataTable(d) {
  return d.points.map(p => `
    <tr>
      <td>${p.idx}</td><td>${p.V_add}</td><td>${p.V_total}</td>
      <td>${p.c_prime}</td><td>${p.c}</td>
      <td>${p.t_bar}</td><td>${p.eta_r}</td><td>${p.eta_sp}</td>
      <td>${p.eta_sp_c}</td><td>${p.ln_eta_r_c}</td>
    </tr>`).join('\n');
}

function buildSummary() {
  return data.map(d => {
    const notes = [];
    if (d.id === 'A4-5') notes.push('⚠ t₀偏低');
    if (d.fit_sp.r2 < 0.95) notes.push('⚠ R²=' + d.fit_sp.r2.toFixed(3));
    return `<tr>
      <td>${d.id}</td><td>${d.t0}</td>
      <td>${d.eta_intrinsic}</td><td>${(d.eta_intrinsic*1000).toFixed(1)}</td>
      <td>${d.M_eta_sci}</td>
      <td>${d.fit_sp.r2}</td><td>${d.fit_ln.r2}</td>
      <td>${notes.join('<br>')||'✓'}</td>
    </tr>`;
  }).join('\n');
}

let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8">
<style>
  @page { size: A4; margin: 12mm 15mm 12mm 15mm; }
  body { font-family: "SimSun","宋体",serif; font-size: 10.5pt; line-height: 1.8; color: #111; }
  h1 { font-family: "SimHei","黑体",sans-serif; font-size: 16pt; text-align: center; margin: 0 0 4pt 0; }
  h2 { font-family: "SimHei","黑体",sans-serif; font-size: 13pt; margin: 12pt 0 6pt 0; border-bottom: 1.5px solid #333; padding-bottom: 2pt; }
  h3 { font-family: "SimHei","黑体",sans-serif; font-size: 11pt; margin: 8pt 0 4pt 0; }
  p { margin: 3pt 0; text-indent: 2em; text-align: justify; }
  p.ni { text-indent: 0; }
  .center { text-align: center; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 8.5pt; page-break-inside: avoid; }
  th, td { border: 1px solid #555; padding: 2pt 4pt; text-align: center; }
  th { background: #e8e8e8; font-family: "SimHei","黑体",sans-serif; font-weight: bold; }
  td.left { text-align: left; }
  .img-wrap { text-align: center; margin: 8pt 0; page-break-inside: avoid; }
  .img-wrap img { max-width: 100%; height: auto; }
  .img-caption { font-size: 8.5pt; color: #555; margin-top: 2pt; }
  .page-break { page-break-before: always; }
  .cover { text-align: center; padding-top: 100pt; }
  .cover h1 { font-size: 20pt; margin-bottom: 24pt; }
  .cover .info { font-size: 12pt; line-height: 2.5; margin-top: 36pt; }
  .formula { font-family: "Times New Roman",serif; font-style: italic; background: #f8f8f8; padding: 2pt 5pt; }
  .warn { color: #c0392b; font-weight: bold; }
  .note { font-size: 8pt; color: #777; margin: 2pt 0; }
  .annotation { background: #fff3cd; border-left: 3px solid #ffc107; padding: 4pt 8pt; margin: 6pt 0; font-size: 9pt; }
  ol, ul { margin: 3pt 0; padding-left: 2em; }
  li { margin: 2pt 0; }
</style></head>
<body>

<div class="cover">
  <h1>物理化学实验报告</h1>
  <p class="ni" style="font-size:14pt;"><b>实验16</b>　黏度的测定及其应用</p>
  <p class="ni" style="font-size:13pt;">——黏度法测定聚乙烯醇的摩尔质量</p>
  <div class="info">
    <p class="ni">组　　别：<u>A4 组</u></p>
    <p class="ni">实验温度：<u>30°C</u></p>
    <p class="ni">溶　　剂：<u>正庚醇/水 (0.7 mL/L)</u></p>
    <p class="ni">聚乙烯醇起始浓度 c₀：<u>5 g·L⁻¹</u></p>
  </div>
</div>

<div class="page-break"></div>
<h2>一. 实验目的</h2>
<ol>
  <li>明确黏度的物理本质，了解其定义、量纲及换算。</li>
  <li>掌握乌氏黏度计的使用方法及黏度法测定高聚物摩尔质量的原理。</li>
  <li>测定聚乙烯醇的特性黏度 [η]，计算其黏均摩尔质量 Mη。</li>
</ol>

<h2>二. 实验原理</h2>
<p>高聚物稀溶液的黏度 η 大于纯溶剂的黏度 η₀。定义相对黏度 η_r = η/η₀ ≈ t/t₀（稀溶液密度近似于溶剂），增比黏度 η_sp = η_r − 1。</p>
<p>Huggins 方程和 Kraemer 方程：</p>
<p class="ni">η_sp/c = [η] + K'[η]²c　　　　ln(η_r)/c = [η] − β[η]²c</p>
<p>以 η_sp/c 和 ln(η_r)/c 对 c 作图，外推至 c→0，截距即为特性黏度 [η]。</p>
<p>根据 Mark-Houwink 方程 [η] = K·Mη^α，计算黏均摩尔质量。30°C 下聚乙烯醇水溶液：α = 0.64，K = 6.66×10⁻² mL·g⁻¹。</p>

<h2>三. 仪器与试剂</h2>
<p><b>仪器</b>：恒温水浴、稀释型乌氏黏度计、洗耳球、10 mL 移液管、SW6011 秒表。</p>
<p><b>试剂</b>：聚乙烯醇水溶液 (5 g·L⁻¹，含少量正庚醇消泡剂)；溶剂：正庚醇/水 (0.7 mL·L⁻¹)。</p>

<h2>四. 实验步骤</h2>
<p>将乌氏黏度计垂直置于 30.00±0.05°C 恒温槽中。取 15 mL 聚乙烯醇溶液注入黏度计，恒温 10 min 后测定流出时间。依次加入 5、5、10、10 mL 溶剂稀释，每次混匀后测定流出时间。最后清洗黏度计，测定纯溶剂流出时间 t₀。每个浓度重复测量 3 次取平均。</p>

<div class="page-break"></div>
<h2>五. 实验数据记录及处理</h2>
<p><b>起始浓度 c₀</b> = 5 g·L⁻¹，<b>起始体积 V₀</b> = 15 mL。稀释后浓度 c = c₀ × V₀/(V₀+ΣV)。</p>
<p class="note">注：Excel 原始文件中 c' 列为损坏的日期序列号，已根据稀释体积重新计算。</p>
`;

// 每组数据详情
data.forEach((d, i) => {
  html += `
<h3>A4 组 — 子组 ${d.id}</h3>
<p><b>溶剂流出时间 t₀</b> = ${d.t0} s</p>
`;

  // 标注
  if (d.id === 'A4-3') {
    html += `<div class="annotation"><b>⚠ 数据说明</b>：A4-3 Excel 中 V溶剂/mL 列记录的是累积体积 [0,5,10,20,30] 而非单次加入量，已按标准稀释方案 [0,5,5,10,10] 修正。此外，A4-3 无原始三次测量 t₁/t₂/t₃ 数据，仅存平均值 t̄，无法计算标准偏差。</div>\n`;
  }
  if (d.id === 'A4-5') {
    html += `<div class="annotation"><b>⚠ 数据说明</b>：A4-5 溶剂流出时间 t₀ = ${d.t0} s，明显低于其他组平均值 (~101 s)。可能原因为温度偏高或溶剂量取错误。但因 η_r = t/t₀，若所有时间同比缩放，[η] 计算结果仍有效。该组 Mη 与其他组一致，结果可参考使用。</div>\n`;
  }
  if (d.id === 'A4-7') {
    html += `<div class="annotation"><b>⚠ 数据说明</b>：A4-7 η_sp/c − c 线性回归 R² = ${d.fit_sp.r2.toFixed(3)}，低于 0.95。第三点 (c=3 g/L) 的 η_sp/c 偏离回归线较多，可能是该次稀释混合不充分所致。外推结果误差可能偏大，建议谨慎使用。</div>\n`;
  }

  html += `
<table>
<tr><th>#</th><th>V加入/mL</th><th>V总/mL</th><th>c'</th><th>c/g·L⁻¹</th><th>t̄/s</th><th>η_r</th><th>η_sp</th><th>η_sp/c</th><th>ln(η_r)/c</th></tr>
${buildDataTable(d)}
</table>

<p><b>线性回归：</b></p>
<p class="ni">η_sp/c − c：y = ${d.fit_sp.intercept} + ${d.fit_sp.slope}·c，R² = ${d.fit_sp.r2}</p>
<p class="ni">ln(η_r)/c − c：y = ${d.fit_ln.intercept} + ${d.fit_ln.slope}·c，R² = ${d.fit_ln.r2}</p>
<p><b>特性黏度 [η]</b> = ${d.eta_intrinsic} L·g⁻¹ = ${(d.eta_intrinsic*1000).toFixed(1)} mL·g⁻¹（以 η_sp/c 外推截距为准）</p>
<p><b>黏均摩尔质量 Mη</b> = (${(d.eta_intrinsic*1000).toFixed(1)} / 0.0666)<sup>1/0.64</sup> = <b>${d.M_eta_sci} g·mol⁻¹</b></p>
`;
});

// 外推汇总图 + 汇总表
html += `
<div class="page-break"></div>
<h2>六. η_sp/c − c 外推汇总图</h2>
<div class="img-wrap">
  <img src="data:image/png;base64,${imgChart}" alt="外推图">
  <div class="img-caption">图1. A4 各组 η_sp/c − c 外推求 [η]（T=30°C, c₀=5 g/L）</div>
</div>

<h2>七. 结果汇总</h2>
<table>
<tr><th>编号</th><th>t₀/s</th><th>[η]/L·g⁻¹</th><th>[η]/mL·g⁻¹</th><th>Mη/g·mol⁻¹</th><th>R²(sp)</th><th>R²(ln)</th><th>备注</th></tr>
${buildSummary()}
</table>

<p><b>有效数据统计</b>（全部 7 组）：</p>
<p class="ni">[η] 范围：0.0342 ~ 0.0465 L·g⁻¹，均值 0.0411 L·g⁻¹</p>
<p class="ni">Mη 范围：1.7×10⁴ ~ 2.8×10⁴ g·mol⁻¹，均值 2.4×10⁴ g·mol⁻¹</p>

<h2>八. 分析讨论</h2>
<p>各组 η_r 范围在 1.09~1.47 之间，满足推荐范围 1.2~2.0（除最稀点略低）。η_sp/c − c 图线性关系总体良好（多数 R² > 0.95），说明 Huggins 方程适用于本实验体系。</p>
<p>A4-5 的 t₀ 明显偏低（90.86 s vs 平均值 101 s），但其 [η] 和 Mη 与其他组一致，说明 t₀ 的系统误差在比值 η_r = t/t₀ 计算中被抵消。A4-7 线性稍差（R²=0.907），第三数据点偏离可能由稀释混合不充分引起。</p>
<p>各组 Mη 集中在 1.7×10⁴~2.8×10⁴ g/mol，属于中等分子量聚乙烯醇的合理范围。不同组间差异可能来源于：① 温度控制精度 (±0.05°C)；② 秒表计时的人为误差 (±0.2s)；③ 稀释混合均匀程度的差异。</p>

<h2>九. 思考题</h2>
<ol>
<li><b>影响毛细管法测定液体黏度的因素？</b>温度波动、黏度计垂直度、毛细管洁净度、液体中的气泡、计时精度、溶液浓度准确性。</li>
<li><b>为什么黏度计必须垂直置于恒温槽？</b>不垂直会改变液柱高度 h，影响重力和压力差，导致流出时间改变。恒温是因为黏度对温度敏感（~2%/°C）。</li>
<li><b>乌氏黏度计支管 C 的作用？</b>C 管通大气使毛细管下端悬空，保证每次测量时液体流动的初始液位一致，使流出体积与黏度计中溶液总量无关，从而实现管内稀释法。</li>
<li><b>测定顺序为什么从浓到稀？</b>先浓后稀可避免残留稀溶液稀释后续浓溶液。且从浓到稀测量后只需加入溶剂即可获得下一个浓度，操作简便。</li>
<li><b>[η] 与 Mη 关系中 K 和 α 在什么条件下为常数？</b>在给定的高聚物-溶剂体系、恒定温度下，K 和 α 为常数。温度变化会显著影响 K 值，溶剂改变会影响 α 值（反映高分子链的舒展程度）。</li>
<li><b>外推求 [η] 时两条直线的张角与什么有关？</b>与 Huggins 常数 K' 和 Kraemer 常数 β 有关。K'+β 理论值为 0.5，张角越大说明与理论偏离越大，可能与高聚物分子量分布、支化度等因素有关。</li>
</ol>

<h2>十. 参考文献</h2>
<p class="ni">[1] 物理化学实验讲义，实验16 黏度的测定及其应用</p>
<p class="ni">[2] Mark-Houwink 常数：聚乙烯醇/水，30°C，α=0.64, K=6.66×10⁻² mL·g⁻¹</p>

</body></html>`;

console.log(`HTML: ${html.length} chars`);
fs.writeFileSync(path.join(__dirname, 'report_16_temp.html'), html, 'utf-8');

// ============================================================
// 渲染 PDF
// ============================================================
(async () => {
  console.log('启动 Chrome...');
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });
  
  const pdfPath = path.join(__dirname, '实验16_黏度法测定聚乙烯醇摩尔质量.pdf');
  await page.pdf({
    path: pdfPath, format: 'A4',
    margin: { top: '12mm', bottom: '12mm', left: '14mm', right: '14mm' },
    printBackground: true,
  });
  await browser.close();
  
  const stat = fs.statSync(pdfPath);
  console.log(`PDF: ${pdfPath}`);
  console.log(`大小: ${(stat.size/1024).toFixed(1)} KB`);
})();
