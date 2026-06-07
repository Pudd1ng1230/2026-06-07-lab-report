/**
 * generate_pdf_html.js — 用数据直接构建 HTML + Chrome 渲染 PDF
 * 优势：中文原生渲染、表格精确、图片清晰
 */

const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { drawTernaryDiagram, drawNernstPlot, drawDensityPlot } = require('./chart_images');

const exp7 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp7_data.json'), 'utf-8'));
const exp20 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp20_data.json'), 'utf-8'));

// 生成图表 PNG → base64
const imgTernary = drawTernaryDiagram(exp7).toString('base64');
const imgNernst = drawNernstPlot(exp20).toString('base64');
const imgDensity = drawDensityPlot(exp7).toString('base64');

console.log('图表已渲染为 PNG');

// 构建数据表行
function buildExp7Table() {
  const all = [...exp7.rightBranch, ...exp7.leftBranch];
  return all.map((p, i) => `
    <tr>
      <td>${p.seq}</td>
      <td>${p.v_cb.toFixed(2)}</td><td>${p.v_et.toFixed(2)}</td><td>${p.v_wa.toFixed(2)}</td>
      <td>${p.m_cb.toFixed(4)}</td><td>${p.m_et.toFixed(4)}</td><td>${p.m_wa.toFixed(4)}</td>
      <td>${p.m_total.toFixed(4)}</td>
      <td>${p.w_cb.toFixed(2)}</td><td>${p.w_et.toFixed(2)}</td><td>${p.w_wa.toFixed(2)}</td>
    </tr>`).join('\n');
}

function buildExp20Table() {
  return exp20.data.map(d => {
    const E_vals = d.E_values.map(v => v.toFixed(5)).join(', ');
    return `
    <tr>
      <td>${d.m.toFixed(3)}</td>
      <td>${E_vals}</td>
      <td>${d.E_avg.toFixed(5)}</td>
      <td>${d.d_pct.toFixed(2)}</td>
      <td>${d.phi_Cu_exp.toFixed(5)}</td>
    </tr>`;
  }).join('\n');
}

function buildGammaTable() {
  return exp20.data.map(d => `
    <tr>
      <td>${d.m.toFixed(3)}</td>
      <td>${d.gamma_exp1}</td><td>${d.gamma_exp2}</td>
      <td>${d.gamma_calc_limiting}</td><td>${d.gamma_calc_extended}</td>
      <td>${d.gamma_ref_25 || '-'}</td>
    </tr>`).join('\n');
}

function buildCompareTable() {
  return exp20.data.map(d => `
    <tr>
      <td>${d.m.toFixed(3)}</td>
      <td>${d.phi_Cu_exp.toFixed(5)}</td>
      <td>${d.phi_calc_dh ? d.phi_calc_dh.toFixed(5) : '-'}</td>
      <td>${d.phi_calc_ref ? d.phi_calc_ref.toFixed(5) : '-'}</td>
      <td>${d.E_avg.toFixed(5)}</td>
      <td>${d.E_calc_dh || '-'}</td>
      <td>${d.E_calc_ref || '-'}</td>
    </tr>`).join('\n');
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  @page { size: A4; margin: 15mm 18mm 15mm 18mm; }
  body {
    font-family: "SimSun", "宋体", "Microsoft YaHei", serif;
    font-size: 11pt; line-height: 1.9; color: #111; margin: 0;
  }
  h1 { font-family: "SimHei","黑体",sans-serif; font-size: 18pt; text-align: center; margin: 0 0 8pt 0; }
  h2 { font-family: "SimHei","黑体",sans-serif; font-size: 14pt; margin: 14pt 0 8pt 0; border-bottom: 1.5px solid #333; padding-bottom: 3pt; }
  h3 { font-family: "SimHei","黑体",sans-serif; font-size: 12pt; margin: 10pt 0 6pt 0; }
  h4 { font-family: "SimHei","黑体",sans-serif; font-size: 11pt; margin: 8pt 0 4pt 0; }
  p { margin: 4pt 0; text-indent: 2em; text-align: justify; }
  p.ni { text-indent: 0; }
  .center { text-align: center; }
  
  table {
    border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9pt;
    page-break-inside: avoid;
  }
  table.wide { font-size: 8pt; }
  th, td { border: 1px solid #555; padding: 3pt 5pt; text-align: center; vertical-align: middle; }
  th { background: #e8e8e8; font-family: "SimHei","黑体",sans-serif; font-weight: bold; }
  td.left { text-align: left; }
  
  .img-wrap { text-align: center; margin: 10pt 0; page-break-inside: avoid; }
  .img-wrap img { max-width: 95%; height: auto; }
  .img-caption { font-size: 9pt; color: #555; margin-top: 3pt; }
  
  .page-break { page-break-before: always; }
  
  .cover { text-align: center; padding-top: 120pt; }
  .cover h1 { font-size: 22pt; margin-bottom: 30pt; }
  .cover .info { font-size: 13pt; line-height: 2.5; margin-top: 40pt; }
  
  .formula { font-family: "Times New Roman",serif; font-style: italic; padding: 2pt 6pt; background: #f8f8f8; display: inline-block; margin: 2pt 0; }
  .highlight { color: #c0392b; font-weight: bold; }
  .note { font-size: 9pt; color: #777; margin: 2pt 0; }
  
  ol, ul { margin: 4pt 0; padding-left: 2.5em; }
  li { margin: 2pt 0; }
</style>
</head>
<body>

<!-- ========== 封面 ========== -->
<div class="cover">
  <h1>物理化学实验报告</h1>
  <p class="ni" style="font-size:15pt; margin-top:20pt;"><b>实验7</b>　部分互溶三组分液-液相图的测绘</p>
  <p class="ni" style="font-size:15pt;"><b>实验20</b>　电化学——电动势的测定</p>
  <div class="info">
    <p class="ni">姓　　名：<u>庄芷祺</u></p>
    <p class="ni">实验温度：实验7 — ${exp7.temperature}°C　　实验20 — ${exp20.temperature}°C</p>
    <p class="ni" style="margin-top:20pt; color:#888;">（本报告根据实验数据自动生成）</p>
  </div>
</div>

<!-- ========== 实验7 预习报告 ========== -->
<div class="page-break"></div>
<h2>实验7：部分互溶三组分液-液相图的测绘 —— 预习报告</h2>

<h3>一. ${exp7.temperature}°C 各组分密度</h3>
<p>根据表7-1数据，对各组分密度-温度进行多项式拟合：</p>
<p class="ni">氯苯：<span class="formula">ρ(T) = ${exp7.density.chlorobenzene.formula}</span>，R² = ${exp7.density.chlorobenzene.r2}</p>
<p class="ni">乙醇：<span class="formula">ρ(T) = ${exp7.density.ethanol.formula}</span>，R² = ${exp7.density.ethanol.r2}</p>
<p class="ni">水：<span class="formula">ρ(T) = ${exp7.density.water.formula}</span>，R² = ${exp7.density.water.r2}</p>

<p><b>23°C验证</b>（参考值来自讲义）：</p>
<table>
<tr><th>组分</th><th>计算值 g/mL</th><th>参考值 g/mL</th><th>偏差</th></tr>
<tr><td>氯苯</td><td>${exp7.density_verify_23C.chlorobenzene.calc}</td><td>${exp7.density_verify_23C.chlorobenzene.ref}</td><td>${Math.abs(exp7.density_verify_23C.chlorobenzene.calc - exp7.density_verify_23C.chlorobenzene.ref).toFixed(4)}</td></tr>
<tr><td>乙醇</td><td>${exp7.density_verify_23C.ethanol.calc}</td><td>${exp7.density_verify_23C.ethanol.ref}</td><td>${Math.abs(exp7.density_verify_23C.ethanol.calc - exp7.density_verify_23C.ethanol.ref).toFixed(4)}</td></tr>
<tr><td>水</td><td>${exp7.density_verify_23C.water.calc}</td><td>${exp7.density_verify_23C.water.ref}</td><td>${Math.abs(exp7.density_verify_23C.water.calc - exp7.density_verify_23C.water.ref).toFixed(6)}</td></tr>
</table>

<p>${exp7.temperature}°C 各组分密度：</p>
<p class="ni"><b>ρ(氯苯, ${exp7.temperature}°C) = ${exp7.density.chlorobenzene.value} g·mL⁻¹</b></p>
<p class="ni"><b>ρ(乙醇, ${exp7.temperature}°C) = ${exp7.density.ethanol.value} g·mL⁻¹</b></p>
<p class="ni"><b>ρ(水, ${exp7.temperature}°C) = ${exp7.density.water.value} g·mL⁻¹</b></p>

<div class="img-wrap">
  <img src="data:image/png;base64,${imgDensity}" alt="密度-温度图">
  <div class="img-caption">图1. 各组分密度-温度关系图</div>
</div>

<h3>二. ${exp7.temperature}°C 下氯苯在水中的溶解度</h3>
<p>拟合公式：<span class="formula">w(T) = ${exp7.solubility.formula}</span>，R² = ${exp7.solubility.r2}</p>
<p>23°C验证：计算 <b>${exp7.solubility.at_23C.calc}%</b> vs 参考 <b>${exp7.solubility.at_23C.ref}%</b></p>
<p><b>${exp7.temperature}°C 时氯苯-水饱和溶液中氯苯质量百分数为：${exp7.solubility.at_291C}%</b></p>

<h3>三. 三组分液-液相图绘制</h3>
<div class="img-wrap">
  <img src="data:image/png;base64,${imgTernary}" alt="三元相图">
  <div class="img-caption">图2. 氯苯-乙醇-水三组分溶解度曲线及联结线 (T = ${exp7.temperature}°C)</div>
</div>
<p>联结线参数：ef / af = mₐ' / mₑ = <b>${exp7.tieLine.ratio}</b></p>

<h3>四. 试剂安全风险及防护措施</h3>
<table>
<tr><th>序号</th><th>试剂名称</th><th>安全风险及防护措施</th><th>废液处理</th></tr>
<tr>
  <td>1</td><td>氯苯</td>
  <td class="left">易燃液体；吸入有害；造成皮肤刺激；对水生生物有毒。防护：远离热源/明火；穿防护服、戴橡胶耐油手套和化学安全防护眼镜。</td>
  <td>含氯有机废液桶</td>
</tr>
<tr>
  <td>2</td><td>无水乙醇</td>
  <td class="left">高度易燃液体和蒸气；引起眼睛刺激。防护：远离热源/明火；戴防护手套和防护眼镜。</td>
  <td>有机废液桶</td>
</tr>
</table>

<!-- ========== 实验7 实验报告 ========== -->
<div class="page-break"></div>
<h2>实验7：相平衡 —— 部分互溶三液系相图的测绘</h2>
<p class="ni"><b>实验温度：${exp7.temperature}°C</b></p>

<h3>一. 实验目的</h3>
<ol>
  <li>进一步学习三角形坐标表达三组分系统的方法。</li>
  <li>实践用浊点法（观察法）绘制氯苯-乙醇-水三组分体系在室温常压下的溶解度曲线。</li>
  <li>使用杠杆规则完成联结线的测绘，掌握间接法确定相点位置的方法。</li>
</ol>

<h3>二. 实验原理</h3>
<p>本实验中氯苯、乙醇、水构成部分互溶三组分系统。氯苯与水互溶度极低（${exp7.temperature}°C时饱和溶解度为${exp7.solubility.at_291C}%），乙醇与氯苯、乙醇与水均完全互溶。三组分液-液相图的特征是有一个帽形区，帽形区外为单相溶液区（澄清透明），帽形区内为两溶液共存区（分层浑浊）。帽形区的边界线即为溶解度曲线。</p>
<p>本实验采用浊点法测定溶解度曲线：配制澄清的氯苯-乙醇起始溶液，滴加水至刚出现浑浊（终点），获得溶解度曲线上一点；再加入乙醇使体系恢复澄清，继续滴加水至浑浊，获得下一点；重复此操作获得一系列溶解度曲线上的点。联结线采用间接法绘制：取分层体系的水层溶液，用50%氯苯-乙醇溶液滴定至澄清-浑浊-再澄清，利用杠杆规则确定相点位置。</p>

<h3>三. 仪器与试剂</h3>
<p><b>试剂</b>：氯苯（A.R.）、无水乙醇（A.R.）、蒸馏水</p>
<p><b>仪器</b>：分析天平、U型酸式半微量滴定管（5 mL）、酸式滴定管（25 mL）、具塞锥形瓶（25 mL）、吸量管（5 mL）、分液漏斗（25 mL）、胶头滴管、铁架台、滴定管夹。</p>

<h3>四. 实验步骤</h3>
<p><b>1. 溶解度曲线绘制</b></p>
<p>右半支：锥形瓶中加入4.00 mL氯苯和0.40 mL无水乙醇，用半微量滴定管滴加蒸馏水至浑浊，记录水体积。依次加乙醇至累积1.00、2.00、3.00、5.00、7.00、9.00 mL，重复滴定操作。</p>
<p>左半支：锥形瓶中加入0.40 mL氯苯和1.00 mL无水乙醇，滴加蒸馏水至浑浊。依次加乙醇至累积2.00、3.00、6.00、9.00 mL，重复滴定。</p>
<p><b>2. 联结线绘制</b></p>
<p>量取4.00 mL氯苯、2.00 mL乙醇和1.00 mL蒸馏水加入分液漏斗，静置分层。取部分水层溶液称重（mₐ'）。用50%氯苯-乙醇溶液滴定至澄清→浑浊→再澄清，称重计算混合液质量及mₑ。</p>

<h3>五. 实验数据记录及处理</h3>
<p>密度：氯苯 ${exp7.rho_used_for_mass.chlorobenzene.toFixed(5)} g·cm⁻³，乙醇 ${exp7.rho_used_for_mass.ethanol.toFixed(5)} g·cm⁻³，水 ${exp7.rho_used_for_mass.water.toFixed(6)} g·cm⁻³。</p>

<h4>表1. 滴定终点时各组分的含量</h4>
<table class="wide">
<tr><th>序号</th><th colspan="3">体积/mL</th><th colspan="4">质量/g</th><th colspan="3">质量百分含量/%</th></tr>
<tr><th></th><th>氯苯</th><th>乙醇</th><th>水</th><th>氯苯</th><th>乙醇</th><th>水</th><th>总质量</th><th>氯苯</th><th>乙醇</th><th>水</th></tr>
${buildExp7Table()}
</table>

<h4>表2. 用50%氯苯-乙醇溶液滴定的实验结果</h4>
<table>
<tr><th colspan="4">物系点 p</th><th colspan="4">联结线相关各点质量/g</th></tr>
<tr>
  <td>V氯苯</td><td>V乙醇</td><td>V水</td><td></td>
  <td>空瓶</td><td>空瓶+水层</td><td>空瓶+混合液</td><td></td>
</tr>
<tr>
  <td>${exp7.pointP.v_cb.toFixed(2)}</td>
  <td>${exp7.pointP.v_et.toFixed(2)}</td>
  <td>${exp7.pointP.v_wa.toFixed(2)}</td><td></td>
  <td>${exp7.tieLine.emptyBottle}</td>
  <td>${exp7.tieLine.bottleWaterLayer}</td>
  <td>${exp7.tieLine.bottleMixture}</td><td></td>
</tr>
</table>
<table>
<tr><th>mₐ' (部分水层)</th><th>m_f (混合液)</th><th>mₑ (50%氯苯-乙醇)</th><th>ef/af = mₐ'/mₑ</th></tr>
<tr><td>${exp7.tieLine.m_a_prime} g</td><td>${exp7.tieLine.m_f} g</td><td>${exp7.tieLine.m_e} g</td><td><b>${exp7.tieLine.ratio}</b></td></tr>
</table>

<p><b>计算过程：</b></p>
<p>mₐ' = 空瓶+水层 − 空瓶 = ${exp7.tieLine.bottleWaterLayer} − ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_a_prime} g</p>
<p>m_f = 空瓶+混合液 − 空瓶 = ${exp7.tieLine.bottleMixture} − ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_f} g</p>
<p>mₑ = m_f − mₐ' = ${exp7.tieLine.m_f} − ${exp7.tieLine.m_a_prime} = ${exp7.tieLine.m_e} g</p>
<p>ef/af = mₐ'/mₑ = ${exp7.tieLine.m_a_prime} / ${exp7.tieLine.m_e} = <b>${exp7.tieLine.ratio}</b></p>

<p>p点组成：氯苯 ${exp7.pointP.w_cb.toFixed(2)}%，乙醇 ${exp7.pointP.w_et.toFixed(2)}%，水 ${exp7.pointP.w_wa.toFixed(2)}%</p>
<p>e点组成：氯苯 50%，乙醇 50%，水 0%</p>

<h3>六. 分析讨论</h3>
<p>从溶解度曲线可见，曲线较为平滑，数据点分布在一条连续曲线上。右半支（氯苯富集区）数据点分布合理，左半支（水富集区）也能较好地勾勒出帽形区的边界。联结线通过杠杆规则确定，ef/af = ${exp7.tieLine.ratio}，将此比值应用于三角相图中，可在溶解度曲线上定位a、f相点。</p>

<h3>七. 思考题</h3>
<ol>
<li><b>为什么"溶解度曲线绘制"中记录浑浊时的体系，而"间接法绘制联结线"中a和f对应澄清溶液？</b><br>溶解度曲线绘制时，物系点刚从单相区进入两相区，浑浊表示到达溶解度曲线边界。联结线绘制中，a点（水相饱和溶液）和f点（加入滴定液后刚进入单相区）是两相与单相的分界点，此时体系恰好澄清，也在溶解度曲线上。</li>
<li><b>本实验未用恒温槽，对结果影响？</b><br>温度变化会影响各组分密度和互溶度。本实验温度${exp7.temperature}°C在室温范围，温度波动会导致溶解度曲线位置的微小偏移。</li>
<li><b>为什么所有仪器均需干燥？</b><br>水的存在会改变体系组成，导致物系点偏移，影响溶解度曲线和联结线的准确性。</li>
<li><b>为什么选50%氯苯-乙醇溶液滴定？</b><br>50%比例的e点位于底边中点，在滴定过程中能使物系点沿a→e方向移动，经历澄清→浑浊→再澄清过程。其他比例若e点浓度高于g点（乙醇与氯苯的临界互溶点），可能无法观察到再澄清现象。</li>
<li><b>为什么可以取部分水层溶液替代全部？</b><br>水层是均匀的饱和溶液，组成处处相同。杠杆规则涉及的是质量比，取部分水层不影响mₐ'/mₑ比值。</li>
<li><b>设计用折射率法测定各组分含量的实验步骤。</b><br>配制一系列已知组成的氯苯-乙醇-水饱和溶液，测定折射率，建立折射率-组成工作曲线。实验中取未知组成的样品测定折射率，对照工作曲线确定各组分含量。</li>
</ol>

<!-- ========== 实验20 预习报告 ========== -->
<div class="page-break"></div>
<h2>实验20：电化学-电动势测定 —— 预习报告</h2>

<h3>一. 饱和甘汞电极和Cu²⁺/Cu电极 ${exp20.temperature}°C 的标准电极电势</h3>
<p>饱和甘汞电极：φ(Hg₂Cl₂/Hg, sat, t) = 0.2412 − 6.61×10⁻⁴ × (t − 25)</p>
<p class="ni">φ(Hg₂Cl₂/Hg, ${exp20.temperature}°C) = 0.2412 − 6.61×10⁻⁴ × (${exp20.temperature} − 25) = <b>${exp20.constants.phi_calomel_t} V</b></p>
<p>Cu²⁺/Cu电极：φ°(Cu²⁺/Cu, t) = 0.340 + 0.00001 × (t − 25)</p>
<p class="ni">φ°(Cu²⁺/Cu, ${exp20.temperature}°C) = 0.340 + 0.00001 × (${exp20.temperature} − 25) = <b>${exp20.constants.phi0_Cu_t} V</b></p>
<p>RT/(2F) = ${exp20.constants.RT_nF} V</p>

<h3>二. 待测电极的电势</h3>
<h4>表3. Cu²⁺/Cu电极与饱和甘汞电极构成的电池电动势及电极电势</h4>
<table class="wide">
<tr><th>m / mol·kg⁻¹</th><th>Eᵢ / V (三次测量)</th><th>Ē / V</th><th>d / %</th><th>φ(Cu²⁺/Cu, exp) / V</th></tr>
${buildExp20Table()}
</table>

<p>相对平均偏差公式：d = Σ|Eᵢ − Ē| / (3·Ē) × 100%。从d值看，除最低浓度(0.005 mol/kg)偏差稍大(1.44%)外，其余浓度偏差均在0.5%以内，实验数据精密度良好。</p>

<h3>三. Nernst 外推求标准电极电势</h3>
<div class="img-wrap">
  <img src="data:image/png;base64,${imgNernst}" alt="Nernst外推">
  <div class="img-caption">图3. φ − RT/(2F)·ln(m/m°) vs √(m/m°) 关系图 (T = ${exp20.temperature}°C)</div>
</div>

<p>线性回归：y = ${exp20.nernst_extrapolation.fit_intercept} + (${exp20.nernst_extrapolation.fit_slope})·√m，R² = ${exp20.nernst_extrapolation.r2}</p>
<p><b>外推 φ°(Cu²⁺/Cu, exp, ${exp20.temperature}°C) = ${exp20.nernst_extrapolation.phi0_extrap} V</b></p>

<h3>四. 试剂安全风险及防护措施</h3>
<table>
<tr><th>序号</th><th>试剂名称</th><th>安全风险及防护措施</th></tr>
<tr><td>1</td><td>硫酸铜 (CuSO₄)</td><td class="left">对水生生物有毒；引起皮肤和眼睛刺激。防护：戴防护手套和护目镜。</td></tr>
<tr><td>2</td><td>硫酸 (H₂SO₄)</td><td class="left">强腐蚀性；引起严重皮肤灼伤和眼损伤。防护：戴耐酸手套、防护服和护目镜；在通风橱中操作。</td></tr>
</table>

<!-- ========== 实验20 实验报告 ========== -->
<div class="page-break"></div>
<h2>实验20：电化学 —— 电动势的测定</h2>
<p class="ni"><b>实验温度：${exp20.temperature}°C　　饱和甘汞电极电势：${exp20.constants.phi_calomel_t} V</b></p>

<h3>一. 实验目的</h3>
<ol>
  <li>掌握对消法测定电池电动势的原理和方法。</li>
  <li>测定Cu²⁺/Cu电极在不同浓度CuSO₄溶液中的电极电势。</li>
  <li>通过Nernst方程外推法求Cu²⁺/Cu电极的标准电极电势。</li>
  <li>用实验方法和Debye-Hückel理论计算离子平均活度系数γ±，并对比分析。</li>
</ol>

<h3>二. 实验原理</h3>
<p>电池：(-) Hg|Hg₂Cl₂|KCl(饱和) || CuSO₄(m)|Cu (+)</p>
<p>电动势 E = φ(Cu²⁺/Cu) − φ(饱和甘汞) = φ°(Cu²⁺/Cu) + (RT/2F)ln(a_Cu²⁺) − φ(饱和甘汞)</p>
<p>Nernst方程：φ(Cu²⁺/Cu) = φ° + (RT/2F)ln(m·γ±)。变换得：φ − (RT/2F)ln(m) = φ° + (RT/2F)ln(γ±)。以√m为横坐标、左边为纵坐标作图，外推至√m→0（即无限稀释，γ±→1），截距即为φ°。</p>
<p>Debye-Hückel极限公式：lg(γ±) = −A|z+z−|√I。对于CuSO₄(2-2型电解质)，I = 4m，|z+z−| = 4。27°C时A ≈ ${exp20.debye_huckel_params.A_t}。</p>

<h3>三. 仪器与试剂</h3>
<p><b>仪器</b>：数字电位差综合测试仪（SDC-II型，南京桑力电子设备厂）、饱和甘汞电极、铜电极（自制）。</p>
<p><b>试剂</b>：硫酸铜（A.R.）、硫酸（A.R.）。</p>

<h3>四. 实验步骤</h3>
<p>配制不同浓度CuSO₄溶液（含0.1 mol/kg H₂SO₄为支持电解质），浓度分别为0.005、0.010、0.015、0.020、0.050、0.080、0.100 mol/kg。将饱和甘汞电极和Cu电极插入待测溶液，连接电位差计，用对消法测定各浓度下的电池电动势，每个浓度测量3次取平均值。</p>

<h3>五. 实验数据记录</h3>
<p>（数据表3见预习报告部分）</p>
<p>计算示例（m = 0.005 mol/kg）：</p>
<p class="ni">Ē = (0.02094 + 0.02030 + 0.02025) / 3 = 0.02050 V</p>
<p class="ni">d = (|0.02094−0.02050| + |0.02030−0.02050| + |0.02025−0.02050|) / (3×0.02050) × 100% = 1.44%</p>
<p class="ni">φ(Cu²⁺/Cu) = ${exp20.constants.phi_calomel_t} + 0.02050 = 0.26037 V</p>

<h3>六. 数据处理</h3>

<h4>1. Nernst 外推</h4>
<p>外推得 <b>φ°(Cu²⁺/Cu, exp) = ${exp20.nernst_extrapolation.phi0_extrap} V</b></p>
<p>参考值 φ°(Cu²⁺/Cu, ${exp20.temperature}°C) = ${exp20.constants.phi0_Cu_t} V，相对偏差 = ${Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.constants.phi0_Cu_t) / exp20.constants.phi0_Cu_t * 100}%。</p>

<h4>2. 离子平均活度系数 γ±</h4>
<table class="wide">
<tr><th rowspan="2">m / mol·kg⁻¹</th><th colspan="2">实验方法</th><th colspan="2">Debye-Hückel</th><th>文献</th></tr>
<tr><th>γ±(exp1)</th><th>γ±(exp2)</th><th>γ±(极限)</th><th>γ±(扩展)</th><th>γ±(25°C)</th></tr>
${buildGammaTable()}
</table>

<p class="note">exp1: 使用参考 φ°(${exp20.constants.phi0_Cu_t}V) 计算；exp2: 使用外推 φ°(${exp20.nernst_extrapolation.phi0_extrap}V)；calc(极限): lgγ± = −A|z+z−|√I；calc(扩展): lgγ± = −A|z+z−|√I/(1+Ba√I)。</p>

<h4>3. 对比分析</h4>
<table class="wide">
<tr><th rowspan="2">m</th><th colspan="3">φ(Cu²⁺/Cu) / V</th><th colspan="3">E / V</th></tr>
<tr><th>实验</th><th>DH扩展</th><th>文献γ±</th><th>实验</th><th>DH扩展</th><th>文献γ±</th></tr>
${buildCompareTable()}
</table>

<h3>七. 分析讨论</h3>
<p><b>1. γ±对比分析：</b></p>
<p>Debye-Hückel极限公式（γ±(calc,limiting)）仅在极低浓度下（m ≤ 0.01 mol/kg）与文献值较为接近。浓度增大时，离子间相互作用增强，极限公式偏差显著增大，这与理论预期一致——极限公式仅适用于离子强度极低的溶液。</p>
<p>Debye-Hückel扩展公式（γ±(calc,extended)）引入离子大小参数a后，适用范围有所改善，在中低浓度区域（≤0.05 mol/kg）与文献值趋势一致，但仍存在系统偏差。</p>
<p>实验γ±(exp1) 在低浓度区与文献值较为吻合，说明实验电极电势测定较为准确。γ±(exp2) 由于使用外推φ°（与参考值有偏差），导致计算的γ±系统性偏大。</p>

<p><b>2. φ°外推结果分析：</b></p>
<p>外推φ° = ${exp20.nernst_extrapolation.phi0_extrap} V，与参考值${exp20.constants.phi0_Cu_t} V存在约${Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.constants.phi0_Cu_t).toFixed(3)} V偏差。可能原因：① 液接电势未完全消除；② 温度微小波动；③ 浓度配制的系统误差；④ 铜电极表面状态未达理想可逆条件。</p>

<h3>八. 思考题</h3>
<ol>
<li><b>为什么用伏特表不能准确测定电池电动势？</b><br>伏特表测量时有电流通过电池，引起电极极化，使测定值偏离平衡电动势。对消法在零电流条件下测量，避免了极化效应。</li>
<li><b>电位差计、工作电池、检流计各起什么作用？</b><br>电位差计提供已知可调的标准电势；工作电池为电位差计提供稳定的工作电流；检流计用于检测回路中是否有电流通过（零点检测），确保对消状态。</li>
<li><b>可逆电池的条件及减小极化措施？</b><br>条件：电极反应可逆、电池在接近平衡状态下工作（电流→0）。措施：使用对消法（零电流测量）、增大电极面积、搅拌溶液、控制温度恒定。</li>
<li><b>为什么按电位差计的电按键应间断而短促？</b><br>长时间按下会使电流持续通过电池，引起电极极化和溶液浓度变化，导致测量值漂移。短促按压可减少对平衡状态的扰动。</li>
<li><b>如何通过电动势测定获得热力学函数？</b><br>ΔrGm° = −nFE°；通过测定不同温度下的E°，利用ΔrGm° = ΔrHm° − TΔrSm°关系，作E°-T图得ΔrSm° = nF(dE°/dT)，进而计算ΔrHm°；K° = exp(nFE°/RT)。</li>
</ol>

<h3>九. 参考文献</h3>
<p class="ni">[1] 兰氏化学手册中文译本第二版，科学出版社，北京，2003, p8.4-8.5</p>
<p class="ni">[2] Zaki Ahmad, Principles of Corrosion Engineering and Corrosion Control, Butterworth-Heinemann, 2006, P36</p>

</body>
</html>`;

console.log(`HTML 长度: ${html.length} 字符`);

// 写 HTML 到临时文件（便于调试）
fs.writeFileSync(path.join(__dirname, 'report_temp.html'), html, 'utf-8');
console.log('临时 HTML 已保存');

// 用 Chrome 渲染 PDF
(async () => {
  console.log('启动 Chrome 渲染 PDF...');
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });
  
  const pdfPath = path.join(__dirname, '实验7和20_实验报告.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' },
    printBackground: true,
    displayHeaderFooter: false,
    preferCSSPageSize: true,
  });
  
  await browser.close();
  
  const stat = fs.statSync(pdfPath);
  console.log(`PDF 已生成: ${pdfPath}`);
  console.log(`大小: ${(stat.size / 1024).toFixed(1)} KB`);
})();
