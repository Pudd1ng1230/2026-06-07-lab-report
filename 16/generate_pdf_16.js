/**
 * generate_pdf_16_v2.js — 实验16 PDF 生成（v2：双线外推图 + 完整批注）
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const puppeteer = require('puppeteer-core');

const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp16_data.json'), 'utf-8'));

// ============================================================
// 图表：η_sp/c' 和 ln(η_r)/c' 两条线 vs c'
// ============================================================
function drawChart(d) {
  const W = 680, H = 460;
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

  const mx = 85, my = 45, pw = 530, ph = 360;

  const cVals = d.points.map(p => p.c_prime);
  const y1 = d.points.map(p => p.eta_sp_c);    // η_sp/c'
  const y2 = d.points.map(p => p.ln_eta_r_c);  // ln(η_r)/c'

  const allY = [...y1, ...y2, d.fit_sp.intercept, d.fit_ln.intercept];
  let yMin = Math.min(...allY) - 0.02, yMax = Math.max(...allY) + 0.02;
  yMin = Math.floor(yMin / 0.02) * 0.02;
  yMax = Math.ceil(yMax / 0.02) * 0.02;
  const xMax = 1.05;

  function toX(x) { return mx + (x / xMax) * pw; }
  function toY(y) { return my + ph - ((y - yMin) / (yMax - yMin)) * ph; }

  // 网格
  ctx.strokeStyle = '#f0f0f0'; ctx.lineWidth = 0.5;
  for (let x = 0; x <= xMax; x += 0.2) {
    ctx.beginPath(); ctx.moveTo(toX(x), my); ctx.lineTo(toX(x), my+ph); ctx.stroke();
  }
  for (let y = yMin; y <= yMax; y += 0.02) {
    ctx.beginPath(); ctx.moveTo(mx, toY(y)); ctx.lineTo(mx+pw, toY(y)); ctx.stroke();
  }

  // 坐标轴
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my+ph); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx, toY(yMin)); ctx.lineTo(toX(xMax), toY(yMin)); ctx.stroke();
  // Y=0 强调线
  if (yMin < 0 && yMax > 0) {
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(mx, toY(0)); ctx.lineTo(toX(xMax), toY(0)); ctx.stroke();
  }

  // 刻度
  ctx.fillStyle = '#333'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
  for (let x = 0; x <= xMax; x += 0.2) ctx.fillText(x.toFixed(1), toX(x), my+ph+15);
  ctx.textAlign = 'right';
  for (let y = yMin; y <= yMax; y += 0.02) ctx.fillText(y.toFixed(3), mx-6, toY(y)+4);

  // 轴标签
  ctx.textAlign = 'center'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText("c'", mx+pw/2, my+ph+32);
  ctx.save(); ctx.translate(mx-58, my+ph/2); ctx.rotate(-Math.PI/2);
  ctx.fillText("η_sp/c'  或  ln(η_r)/c'", 0, 0); ctx.restore();

  // === 线1: η_sp/c' (Huggins) ===
  const color1 = '#2d9ba8';
  // 数据点
  cVals.forEach((x, i) => {
    ctx.fillStyle = color1;
    ctx.beginPath(); ctx.arc(toX(x), toY(y1[i]), 5, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(toX(x), toY(y1[i]), 5, 0, Math.PI*2); ctx.stroke();
  });
  // 回归线（实线）
  ctx.strokeStyle = color1; ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(d.fit_sp.intercept));
  ctx.lineTo(toX(xMax), toY(d.fit_sp.intercept + d.fit_sp.slope * xMax));
  ctx.stroke();
  // 截距点
  ctx.fillStyle = color1;
  ctx.beginPath(); ctx.arc(toX(0), toY(d.fit_sp.intercept), 5.5, 0, Math.PI*2); ctx.fill();

  // === 线2: ln(η_r)/c' (Kraemer) ===
  const color2 = '#e87850';
  // 数据点（空心）
  cVals.forEach((x, i) => {
    ctx.strokeStyle = color2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(toX(x), toY(y2[i]), 5, 0, Math.PI*2); ctx.stroke();
  });
  // 回归线（虚线）
  ctx.strokeStyle = color2; ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(d.fit_ln.intercept));
  ctx.lineTo(toX(xMax), toY(d.fit_ln.intercept + d.fit_ln.slope * xMax));
  ctx.stroke();
  ctx.setLineDash([]);
  // 截距点
  ctx.fillStyle = color2;
  ctx.beginPath(); ctx.arc(toX(0), toY(d.fit_ln.intercept), 5.5, 0, Math.PI*2); ctx.fill();

  // 图例
  const lx = mx + pw - 200, ly = my + 8;
  ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
  // Huggins
  ctx.fillStyle = color1;
  ctx.beginPath(); ctx.arc(lx+6, ly+6, 5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#333';
  ctx.fillText("η_sp/c' (Huggins)", lx+16, ly+10);
  ctx.fillText(`R²=${d.fit_sp.r2.toFixed(4)}`, lx+16, ly+25);
  // Kraemer
  ctx.strokeStyle = color2; ctx.lineWidth = 2; ctx.setLineDash([6,4]);
  ctx.beginPath(); ctx.arc(lx+6, ly+42, 5, 0, Math.PI*2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#333';
  ctx.fillText("ln(η_r)/c' (Kraemer)", lx+16, ly+46);
  ctx.fillText(`R²=${d.fit_ln.r2.toFixed(4)}`, lx+16, ly+61);

  // 截距标注
  ctx.fillStyle = '#333'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`D≈${d.fit_sp.intercept.toFixed(4)}`, toX(0)+10, toY(d.fit_sp.intercept)-8);

  // 标题
  ctx.fillStyle = '#000'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText("η_sp/c' — c' 和 ln(η_r)/c' — c' 外推求 [η]", mx+pw/2, my-20);
  ctx.fillText(`T=30°C  c₀=${d.c0} g/L  t₀=${d.t0}s`, mx+pw/2, my-4);

  return cv.toBuffer('image/png');
}

const imgChart = drawChart(d).toString('base64');
console.log('双线外推图已生成');

// ============================================================
// 构建 HTML
// ============================================================
const rows = d.points.map(p => `
<tr>
  <td>${p.idx}</td><td>${p.c_prime.toFixed(4)}</td>
  <td>${p.t1}</td><td>${p.t2}</td><td>${p.t3}</td><td>${p.t_bar}</td>
  <td>${p.eta_r}</td><td>${p.eta_sp}</td>
  <td>${p.eta_sp_c.toFixed(4)}</td><td>${p.ln_eta_r_c.toFixed(4)}</td>
</tr>`).join('\n');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8">
<style>
  @page { size: A4; margin: 14mm 16mm 14mm 16mm; }
  body { font-family: "SimSun","宋体",serif; font-size: 11pt; line-height: 1.9; color: #111; }
  h1 { font-family: "SimHei","黑体",sans-serif; font-size: 17pt; text-align: center; margin: 0 0 6pt 0; }
  h2 { font-family: "SimHei","黑体",sans-serif; font-size: 13pt; margin: 14pt 0 6pt 0; border-bottom: 1.5px solid #333; padding-bottom: 3pt; }
  h3 { font-family: "SimHei","黑体",sans-serif; font-size: 11pt; margin: 10pt 0 4pt 0; }
  p { margin: 4pt 0; text-indent: 2em; text-align: justify; }
  p.ni { text-indent: 0; }
  .center { text-align: center; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 9pt; page-break-inside: avoid; }
  th, td { border: 1px solid #555; padding: 3pt 5pt; text-align: center; }
  th { background: #e8e8e8; font-family: "SimHei","黑体",sans-serif; font-weight: bold; }
  td.left { text-align: left; }
  .img-wrap { text-align: center; margin: 10pt 0; page-break-inside: avoid; }
  .img-wrap img { max-width: 100%; height: auto; }
  .img-caption { font-size: 9pt; color: #555; margin-top: 3pt; }
  .page-break { page-break-before: always; }
  .cover { text-align: center; padding-top: 100pt; }
  .cover h1 { font-size: 21pt; margin-bottom: 24pt; }
  .cover .info { font-size: 12pt; line-height: 2.5; margin-top: 36pt; }
  .formula { font-family: "Times New Roman",serif; font-style: italic; background: #f8f8f8; padding: 2pt 5pt; }
  .annotation { background: #fff8e1; border-left: 3px solid #ff9800; padding: 5pt 8pt; margin: 6pt 0; font-size: 9pt; }
  .annotation .title { font-weight: bold; color: #e65100; }
  ol, ul { margin: 3pt 0; padding-left: 2em; }
  li { margin: 2pt 0; }
</style></head>
<body>

<div class="cover">
  <h1>物理化学实验报告</h1>
  <p class="ni" style="font-size:15pt;"><b>实验16</b>　黏度的测定及其应用</p>
  <p class="ni" style="font-size:13pt;">——黏度法测定聚乙烯醇的摩尔质量（第二次）</p>
  <div class="info">
    <p class="ni">组　　别：<u>A4-5</u></p>
    <p class="ni">实验温度：<u>30°C</u></p>
    <p class="ni">溶　　剂：<u>正庚醇/水 (0.7 mL/L)</u></p>
    <p class="ni">c₀：<u>${d.c0} g·L⁻¹</u>　　溶剂 t₀：<u>${d.t0} s</u></p>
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
<p>高聚物稀溶液的黏度 η 大于纯溶剂黏度 η₀。对稀溶液，密度近似等于溶剂，故相对黏度 η_r = η/η₀ ≈ t/t₀。增比黏度 η_sp = η_r − 1。</p>
<p>根据 Huggins 和 Kraemer 经验方程：</p>
<p class="ni"><span class="formula">η_sp/c' = [η]·c₀ + K'[η]²c₀²·c'</span></p>
<p class="ni"><span class="formula">ln(η_r)/c' = [η]·c₀ − β[η]²c₀²·c'</span></p>
<p>以 η_sp/c' 和 ln(η_r)/c' 分别对相对浓度 c' 作图，得两条直线，外推至 c'→0 时交纵轴于同一点 D，则 [η] = D / c₀。</p>
<p>根据 Mark-Houwink 方程 [η] = K·Mη<sup>α</sup>，计算黏均摩尔质量。30°C 下聚乙烯醇水溶液：α = ${d.alpha}，K = ${d.K} mL·g⁻¹。</p>

<h2>三. 仪器与试剂</h2>
<p><b>仪器</b>：恒温水浴 (30.00±0.05°C)、稀释型乌氏黏度计、洗耳球、10 mL 移液管、SW6011 秒表。</p>
<p><b>试剂</b>：聚乙烯醇水溶液 (${d.c0} g·L⁻¹，含少量正庚醇消泡剂)；溶剂：正庚醇/水 (0.7 mL·L⁻¹)。</p>

<h2>四. 实验步骤</h2>
<p>将乌氏黏度计垂直置于恒温槽中。取 ${d.V0} mL 聚乙烯醇溶液 (c₀=${d.c0} g/L) 注入黏度计，恒温 10 min 后测定流出时间 t₁（重复 3 次取平均）。依次加入溶剂稀释，每次混匀后测定流出时间。最后清洗黏度计，测定纯溶剂流出时间 t₀。标准稀释方案为依次加入 7.5、7.5、15、15 mL 溶剂，对应 c' = 1, 2/3, 1/2, 1/3, 1/4。</p>

<div class="annotation">
  <span class="title">⚠ 数据说明①</span>：Excel 中 V溶剂/mL 行记录为 [0, 5, 5, 10, 10]，与 c' 行 [1, 2/3, 1/2, 1/3, 1/4] 不一致。c' = [1, 2/3, 1/2, 1/3, 1/4] 对应的标准稀释方案为 [0, 7.5, 7.5, 15, 15] mL（累积 [0, 7.5, 15, 30, 45] mL）。本报告以 c' 值为准进行计算。
</div>

<div class="page-break"></div>
<h2>五. 实验数据记录及处理</h2>

<h3>表1. 流出时间原始数据及黏度计算</h3>
<table>
<tr><th>#</th><th>c'</th><th>t₁/s</th><th>t₂/s</th><th>t₃/s</th><th>t̄/s</th><th>η_r</th><th>η_sp</th><th>η_sp/c'</th><th>ln(η_r)/c'</th></tr>
${rows}
</table>

<p><b>计算示例</b>（c'=1）：</p>
<p class="ni">t̄ = (${d.points[0].t1} + ${d.points[0].t2} + ${d.points[0].t3}) / 3 = ${d.points[0].t_bar} s</p>
<p class="ni">η_r = t̄ / t₀ = ${d.points[0].t_bar} / ${d.t0} = ${d.points[0].eta_r}</p>
<p class="ni">η_sp = η_r − 1 = ${d.points[0].eta_sp}</p>
<p class="ni">η_sp / c' = ${d.points[0].eta_sp} / 1 = ${d.points[0].eta_sp_c.toFixed(4)}</p>
<p class="ni">ln(η_r) / c' = ln(${d.points[0].eta_r}) / 1 = ${d.points[0].ln_eta_r_c.toFixed(4)}</p>

<h2>六. 外推求 [η]</h2>

<div class="img-wrap">
  <img src="data:image/png;base64,${imgChart}" alt="外推图">
  <div class="img-caption">图1. η_sp/c' — c' 和 ln(η_r)/c' — c' 外推求 [η]（T=30°C, c₀=${d.c0} g/L）</div>
</div>

<h3>线性回归结果</h3>
<table>
<tr><th>回归线</th><th>方程</th><th>R²</th><th>截距 D</th></tr>
<tr>
  <td>η_sp/c' — c' (Huggins)</td>
  <td>y = ${d.fit_sp.intercept.toFixed(4)} + ${d.fit_sp.slope.toFixed(4)}·c'</td>
  <td>${d.fit_sp.r2.toFixed(4)}</td>
  <td>${d.fit_sp.intercept.toFixed(4)}</td>
</tr>
<tr>
  <td>ln(η_r)/c' — c' (Kraemer)</td>
  <td>y = ${d.fit_ln.intercept.toFixed(4)} + ${d.fit_ln.slope.toFixed(4)}·c'</td>
  <td>${d.fit_ln.r2.toFixed(4)}</td>
  <td>${d.fit_ln.intercept.toFixed(4)}</td>
</tr>
</table>

<p>两线截距接近（${d.fit_sp.intercept.toFixed(4)} vs ${d.fit_ln.intercept.toFixed(4)}），说明数据自洽性良好。根据注意事项(6)，以 η_sp/c' 拟合截距为准。</p>
<p><b>D = ${d.fit_sp.intercept.toFixed(4)}</b></p>
<p><b>[η] = D / c₀ = ${d.fit_sp.intercept.toFixed(4)} / ${d.c0} = ${d.eta_intrinsic.toFixed(5)} L·g⁻¹ = ${(d.eta_intrinsic*1000).toFixed(1)} mL·g⁻¹</b></p>

<div class="annotation">
  <span class="title">⚠ 数据说明②</span>：ln(η_r)/c' — c' 线性回归 R² = ${d.fit_ln.r2.toFixed(4)}，低于 η_sp/c' 的 R² = ${d.fit_sp.r2.toFixed(4)}。Kraemer 线斜率较小（${d.fit_ln.slope.toFixed(4)}），数据点波动对回归影响更大，属正常现象。按模板注意事项(6)，以 η_sp/c' — c' 为准。
</div>

<h2>七. 黏均摩尔质量计算</h2>
<p>Mark-Houwink 方程：[η] = K·Mη<sup>α</sup></p>
<p class="ni">Mη = ([η] / K)<sup>1/α</sup> = (${(d.eta_intrinsic*1000).toFixed(1)} / ${d.K})<sup>1/${d.alpha}</sup></p>
<p class="ni">Mη = (${((d.eta_intrinsic*1000)/d.K).toFixed(1)})<sup>${(1/d.alpha).toFixed(4)}</sup></p>
<p><b>Mη = ${d.M_eta_sci} g·mol⁻¹ ≈ ${(d.M_eta/10000).toFixed(2)}×10⁴ g·mol⁻¹</b></p>

<h2>八. 分析讨论</h2>
<p>各组 η_r 在 ${d.points[4].eta_r}~${d.points[0].eta_r} 之间，满足推荐范围 1.2~2.0（最稀点 η_r=${d.points[4].eta_r} 略低于 1.2）。η_sp/c' — c' 图线性关系良好（R²=${d.fit_sp.r2.toFixed(4)}），Huggins 方程适用于本实验体系。</p>
<p>Huggins 线斜率为正（${d.fit_sp.slope.toFixed(4)}），Kraemer 线斜率为负（${d.fit_ln.slope.toFixed(4)}），符合理论预期。两线截距接近（偏差 ${Math.abs(d.fit_sp.intercept-d.fit_ln.intercept).toFixed(4)}），表明实验数据可靠。</p>
<p>计算得 Mη ≈ ${(d.M_eta/10000).toFixed(1)}×10⁴ g/mol，属于中等分子量聚乙烯醇的合理范围。可能的误差来源：① 温度控制精度 (±0.05°C)；② 秒表计时人为误差；③ 溶液稀释混合均匀程度。</p>

<h2>九. 思考题</h2>
<ol>
<li><b>影响毛细管法测定液体黏度的因素？</b>温度波动（黏度对温度敏感~2%/°C）、黏度计垂直度、毛细管洁净度、液体中气泡、计时精度。</li>
<li><b>为什么黏度计必须垂直置于恒温槽？</b>不垂直会改变液柱高度，影响重力驱动压力差。恒温是因为黏度的温度系数大。</li>
<li><b>乌氏黏度计支管 C 的作用？</b>C 管通大气使毛细管下端悬空，每次测量初始液位一致，流出体积与管内溶液总量无关，实现管内稀释法。</li>
<li><b>测定顺序为什么从浓到稀？</b>先浓后稀可避免残留稀溶液稀释后续浓溶液，操作简便。</li>
<li><b>K 和 α 在什么条件下为常数？</b>给定高聚物-溶剂体系、恒定温度下为常数。温度变化显著影响 K，溶剂改变影响 α。</li>
<li><b>外推两线张角与什么有关？</b>与 Huggins 常数 K' 和 Kraemer 常数 β 有关。K'+β 理论值 ≈ 0.5。</li>
</ol>

<h2>十. 参考文献</h2>
<p class="ni">[1] 物理化学实验讲义，实验16 黏度的测定及其应用</p>
<p class="ni">[2] 聚乙烯醇/水体系 Mark-Houwink 常数：30°C, α=${d.alpha}, K=${d.K} mL·g⁻¹</p>

</body></html>`;

console.log(`HTML: ${html.length} chars`);
fs.writeFileSync(path.join(__dirname, 'temp.html'), html, 'utf-8');

(async () => {
  console.log('启动 Chrome 渲染 PDF...');
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });

  const pdfPath = path.join(__dirname, '实验16_黏度法测定聚乙烯醇摩尔质量_第二次.pdf');
  await page.pdf({
    path: pdfPath, format: 'A4',
    margin: { top: '12mm', bottom: '12mm', left: '14mm', right: '14mm' },
    printBackground: true,
  });
  await browser.close();

  fs.unlinkSync(path.join(__dirname, 'temp.html'));
  const stat = fs.statSync(pdfPath);
  console.log(`PDF: ${pdfPath}`);
  console.log(`大小: ${(stat.size/1024).toFixed(1)} KB`);
})();
