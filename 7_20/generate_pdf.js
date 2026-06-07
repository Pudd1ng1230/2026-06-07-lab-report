/**
 * generate_pdf.js — 生成最终 PDF 实验报告
 * 
 * 输入: 7_20/exp7_data.json, 7_20/exp20_data.json
 * 输出: 7_20/实验7和20_实验报告.pdf
 */

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { drawTernaryDiagram, drawNernstPlot, drawDensityPlot } = require('./charts');

// ============================================================
// 加载数据
// ============================================================
const exp7 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp7_data.json'), 'utf-8'));
const exp20 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp20_data.json'), 'utf-8'));

// ============================================================
// 中文内容模板
// ============================================================
const content = {
  exp7: {
    purpose: [
      '1. 进一步学习三角形坐标表达三组分系统的方法。',
      '2. 实践用观察法（浊点法）绘制氯苯-乙醇-水三组分体系在室温常压下的溶解度曲线。',
      '3. 使用杠杆规则完成联结线的测绘，掌握间接法确定相点位置的方法。',
    ],
    principle: [
      '本实验中氯苯、乙醇、水构成部分互溶三组分系统。氯苯与水互溶度极低，乙醇与氯苯、乙醇与水均完全互溶。三组分液-液相图的特征是有一个帽形区，帽形区以外为单相溶液区（澄清透明），帽形区以内为两溶液共存区（分层浑浊）。帽形区的边界线即为溶解度曲线，线上的点为饱和溶液。',
      '本实验采用浊点法（观察法）测定溶解度曲线：配制澄清的氯苯-乙醇起始溶液，滴加水至刚出现浑浊（终点），获得溶解度曲线上一点；再加入乙醇使体系恢复澄清，继续滴加水至浑浊，获得下一点；重复此操作获得一系列溶解度曲线上的点。',
      '联结线测绘采用间接法：配制两相系统p，待分层后取部分水层称重（mₐ\'），用已知组成的50%氯苯-乙醇溶液e滴定至浑浊-再澄清，记录混合液质量m_f，计算滴定液质量mₑ = m_f - mₐ\'。根据杠杆规则 ef/af = mₐ\'/mₑ，结合a、f均在溶解度曲线上的约束，通过作图法确定a、f点位置。连接ap延长线交溶解度曲线于b，完成联结线apb的绘制。',
    ],
    instruments: '分析天平，U型酸式半微量滴定管（5 mL），酸式滴定管（25 mL），具塞锥形瓶（25 mL），吸量管（5 mL），分液漏斗（25 mL），胶头滴管，铁架台，铁圈，滴定管夹。',
    reagents: '氯苯（A.R.），无水乙醇（A.R.），蒸馏水。',
    procedure: [
      '（一）溶解度曲线的绘制',
      '右半支：半微量滴定管装蒸馏水至0.00 mL。锥形瓶中加入4.00 mL氯苯和0.40 mL无水乙醇，用半微量滴定管滴加蒸馏水，边滴加边振摇，至浑浊（2~3 min内不消失）为终点，记录滴入水体积。再加0.60 mL无水乙醇（累计1.00 mL），体系恢复澄清，继续滴加水至浑浊，记录累计水体积。依次加乙醇至累计2.00、3.00、5.00、7.00、9.00 mL，重复滴定操作。',
      '左半支：锥形瓶中加入0.40 mL氯苯和1.00 mL无水乙醇，滴加水至浑浊。依次加乙醇至累计2.00、3.00、6.00、9.00 mL，重复滴定操作。',
      '（二）间接法绘制联结线',
      '量取4.00 mL氯苯、2.00 mL乙醇和1.00 mL蒸馏水加入分液漏斗，振摇后静置分层。用滴管吸取上层水层溶液加入已称重的锥形瓶，称重确定部分水层质量mₐ\'。酸式滴定管装50%氯苯-乙醇溶液，滴定锥形瓶中水层溶液至浑浊，继续缓慢滴定至再澄清，立即停止。称重确定混合液总质量m_f，计算mₑ = m_f - mₐ\'。',
    ],
    safety: [
      { name: '氯苯', risk: '易燃液体；吸入有害；造成皮肤刺激；对水生生物有毒并具有长期持续影响。', protection: '远离热源/火花/明火/热表面；穿防护服、戴橡胶耐油手套和化学安全防护眼镜。', disposal: '含氯有机废液桶' },
      { name: '无水乙醇', risk: '高度易燃液体和蒸气；引起眼睛刺激。', protection: '远离热源/火花/明火/热表面；戴防护手套和防护眼镜。', disposal: '有机废液桶' },
    ],
    questions: [
      { q: '实验过程中，都是寻找溶解度曲线上的点，为什么"溶解度曲线绘制"步骤中物系点记录的是溶液转为浑浊时的体系，而在"间接法绘制联结线"步骤中物系点a和f对应的体系却是澄清的溶液？',
        a: '溶解度曲线上的点是饱和溶液，在"溶解度曲线绘制"步骤中从澄清向浑浊转变的瞬间即为饱和点（开始超出溶解度曲线进入两相区），因此记录浑浊瞬间的体系组成。而在"间接法绘制联结线"中，a点是水层饱和溶液（与有机相平衡的共轭溶液），本身是澄清的；f点是通过滴定水层溶液至两相区（浑浊）后再回到单相区（澄清）的终点，也是饱和溶液，表现为澄清。两者都是溶解度曲线上的饱和溶液点，澄清或浑浊取决于该点位于帽形区的哪一侧。' },
      { q: '实验过程中你是否关注了实验室温度的变化？本实验没有采用恒温槽维持系统温度，对实验结果有多大影响？',
        a: '本实验未使用恒温槽控制温度，实验温度为29.1°C。温度变化主要影响：①各组分密度（~0.1%/°C），②互溶度（溶解度曲线位置随温度变化）。由于实验在较短时间内完成且室温波动较小（±1°C以内），温度变化对结果影响有限。但严格意义上，相图是恒温条件下的平衡状态图，未恒温可能引入一定误差。' },
      { q: '为什么实验用所有仪器均需干燥？',
        a: '仪器中残留的水分会引入额外水量，导致记录的"滴入水体积"与体系中实际水量不一致，从而影响组分质量百分含量的计算准确度，最终使溶解度曲线产生偏差。同理，残留的乙醇或氯苯也会引入类似误差。因此所有仪器使用前必须干燥。' },
      { q: '作联结线时用50%氯苯-乙醇溶液滴定，为什么选50%氯苯-乙醇溶液？采用其他比例是否可行？',
        a: '选择50%氯苯-乙醇溶液的原因：①该比例的e点位于单相区且低于g点（溶解度曲线与底边的交点，不含水），在滴定水层溶液a时，物系点沿a→e方向移动，可经历"澄清→浑浊→再澄清"的过程，便于判断终点。②50%比例适中，滴加量不至于太少（错过现象）或太多（实验时间过长）。其他比例如果满足以上条件也是可行的，但不能太高或太低。若氯苯比例过高导致e点接近或进入两相区，则滴定过程中不会出现再澄清现象。' },
      { q: '找联结线水相的相点时为什么可以取部分水层溶液替代全部水层溶液？',
        a: '因为分层达到平衡后，水层溶液是均一的饱和溶液，其组成处处相同（无论取哪一部分，乙醇含量一致）。杠杆规则中 mₐ/m_b = pb/ap 对于总水层和总有机层成立，而滴定实验中仅需知道水层的组成（乙醇含量），因此取部分水层溶液即可代表整个水层的组成。' },
      { q: '请设计利用折射率-组成工作曲线法完成溶解度曲线和联结线绘制工作的实验步骤。',
        a: '①配制一系列已知组成的氯苯-乙醇-水标准溶液（覆盖预期浓度范围），用阿贝折射仪测定各溶液的折射率，绘制折射率-乙醇含量（或氯苯含量）工作曲线。②按原实验方法，滴定得到各浑浊终点对应的饱和溶液，取样测定其折射率。③根据工作曲线查出各饱和溶液中各组分的含量，即可绘制溶解度曲线。④对于联结线，取分层后的水层和有机层分别测折射率，从工作曲线中确定组成，找到a、b点，完成联结线绘制。此方法无需预先知道各组分密度，且可以分析任意实验体系。' },
      { q: '通过查找手册或文献数据，抄录数据并绘制出"部分互溶三组份体系"液液相图。',
        a: '常见的部分互溶三组分液-液相图有：水-苯-乙醇体系（水和苯部分互溶）、水-氯仿-乙酸体系、水-乙醚-丙酮体系等。以水-苯-乙醇体系为例：苯在水中溶解度约为0.18 g/100g水（25°C），水在苯中溶解度约为0.06 g/100g苯，乙醇与两者均完全互溶。相图同样呈现帽形区，溶解度曲线连接水和苯两端的饱和溶液组成。实验方法类似，可使用浊点法测定溶解度曲线，用气相色谱或折射率法确定各组分含量。需要注意的是，不同温度下的相图形状和位置会有差异，引用文献时必须标注温度条件。（参考文献：Atkins, Physical Chemistry, 10th ed.）' },
    ],
    analysis: `实验在29.1°C条件下完成。从12组滴定数据绘制的溶解度曲线整体平滑，呈现出典型的帽形区特征。右半支（氯苯端）各点数据连贯性好，左半支（水端）在高含水量区域数据点略显稀疏，可能与低浓度氯苯时滴定终点不易判断有关。

密度拟合方面，氯苯、乙醇的密度-温度关系近似线性（R²>0.999），水的密度-温度关系采用二次多项式拟合效果良好（R²>0.999）。23°C验证点与标准值偏差均在0.1%以内，表明拟合公式可靠。

联结线实验数据：mₐ\'=1.5843 g，mₑ=2.0771 g，ef/af=0.7627。该比值用于作图法确定a、f点位置时，需要反复尝试使a、f均落在溶解度曲线上。

实验主要误差来源：①滴定终点判断主观性较强（浑浊在2~3 min内消失的判据）；②室温微小波动；③液体体积测量的量器误差；④联结线操作中水层取样可能混入少量有机相。`,
  },

  exp20: {
    purpose: [
      '1. 掌握对消法（补偿法）测定电池电动势的原理和操作方法。',
      '2. 测定Cu²⁺/Cu电极在不同浓度CuSO₄溶液中的电极电势，加深对Nernst方程的理解。',
      '3. 通过Nernst方程外推法求Cu²⁺/Cu电极的标准电极电势φ°。',
      '4. 掌握离子平均活度系数的实验测定方法，并与Debye-Hückel理论计算值进行比较。',
    ],
    principle: [
      `本实验测定下列电池的电动势：(-) Hg|Hg₂Cl₂|KCl(饱和) || CuSO₄(m)|Cu (+)`,
      `电池电动势 E = φ(Cu²⁺/Cu) - φ(Hg₂Cl₂/Hg, 饱和)。`,
      `根据Nernst方程：φ(Cu²⁺/Cu) = φ°(Cu²⁺/Cu) + (RT/2F)·ln(a_Cu²⁺)，其中 a_Cu²⁺ = m·γ±。`,
      `实验温度27°C下：φ(Hg₂Cl₂/Hg, 饱和) = 0.2412 - 6.61×10⁻⁴ × (27-25) = ${exp20.constants.phi_calomel_t} V。`,
      `φ°(Cu²⁺/Cu, ref, 27°C) = 0.340 + 0.00001 × (27-25) = ${exp20.constants.phi0_Cu_t} V。`,
      `RT/(2F) = 8.314 × 300.15 / (2 × 96485) = ${exp20.constants.RT_nF} V。`,
      `Nernst外推法：由 φ - (RT/2F)·ln(m/m°) = φ° + (RT/2F)·ln(γ±)，当 m→0 时 γ±→1，左边→φ°。以 y = φ - (RT/2F)·ln(m) 对 x = √m 作图，外推至 x→0 的截距即为 φ°。`,
      `离子平均活度系数 γ±(exp1) 直接从实验 φ 和参考 φ° 反算；γ±(exp2) 从外推 φ° 反算；γ±(calc) 通过 Debye-Hückel 极限/扩展公式理论计算：lg(γ±) = -A|z+z-|√I / (1 + Ba√I)。对于 CuSO₄（2-2电解质），I = 4m。`,
    ],
    instruments: '数字电位差综合测试仪（SDC-II型，南京桑力电子设备厂），饱和甘汞电极，铜电极（自制）。',
    reagents: 'CuSO₄溶液（分析纯，浓度分别为0.005、0.010、0.015、0.020、0.050、0.080、0.100 mol·kg⁻¹），饱和KCl溶液。',
    procedure: [
      '1. 按浓度从低到高依次测量各CuSO₄溶液的电池电动势。每次测量前用电极液润洗电极和烧杯。',
      '2. 连接电路：饱和甘汞电极为负极（接电位差计"-"端），铜电极为正极（接"+"端）。',
      '3. 调节电位差计至检流计指零，读取电动势值。每个浓度重复测量3次，取平均值。',
      '4. 测量完成后，记录室温。',
    ],
    safety: [
      { name: '硫酸铜 (CuSO₄)', risk: '吞咽有害；对水生生物毒性极大并具有长期持续影响；引起严重眼刺激。', protection: '戴防护手套和防护眼镜；避免吸入粉尘；避免释放到环境中。', disposal: '含重金属废液回收瓶' },
      { name: '硫酸 (H₂SO₄)', risk: '可能对皮肤、眼睛和呼吸道造成严重灼伤。', protection: '戴防护手套、防护眼镜和防护服；在通风橱中操作。', disposal: '酸性废液回收瓶（中和后处理）' },
    ],
    questions: [
      { q: '为什么用伏特表不能准确地测定电池电动势？',
        a: '伏特表测量的是电池的端电压而非电动势。当伏特表接入电路时，有电流流过电池，导致：①电池内阻产生电压降（IR降）；②电极发生极化（电化学极化、浓差极化），使电极电势偏离平衡值。因此伏特表读数低于电池的真实电动势。对消法（补偿法）通过外加反向电压抵消电池电动势，使回路中电流为零（检流计指零），此时测量的才是真正的平衡电动势。' },
      { q: '在对消法测定电池电动势的装置中，电位差计、工作电池以及检流计各起什么作用？如何维护这些部件？',
        a: '工作电池：提供稳定的直流电压源，其电压必须大于待测电池的电动势。维护：长期不用时取出电池，防止漏液腐蚀；定期检查电压是否稳定。电位差计：将工作电池电压分压，通过调节滑线电阻提供与待测电动势大小相等、方向相反的外加电压，实现对消。维护：保持接触点清洁，定期清洁滑线电阻表面；避免机械冲击损坏精密电阻。检流计：检测回路中是否有电流通过，指零表示达到对消状态。维护：使用前调零；避免过载（大电流通过会损坏线圈）；搬运时锁紧指针或短路接线柱以保护悬挂系统；存放时避免潮湿和震动。' },
      { q: '可逆电池的条件是什么？测定过程中如何尽可能地减小极化现象的发生？',
        a: '可逆电池应满足两个条件：①电极反应可逆——当反向电流通过电池时，电极反应完全逆向进行；②电池在无限接近平衡状态下工作——通过的电流无限小。减小极化的措施：①使用对消法在电流为零的条件下测量；②检流计按键应间断而短促地按下，避免持续大电流通过；③电极表面积应足够大以降低电流密度；④溶液应充分搅拌以减小浓差极化。' },
      { q: '测定电池电动势时，为什么按电位差计的电按键应间断而短促？',
        a: '每次按下电键时间过长会导致持续电流通过电池，引起电极极化和溶液浓度变化，使电动势漂移。间断而短促地按键可在电流刚产生、极化尚未明显发生时完成读数，同时在间歇期间让电极恢复到平衡状态。' },
      { q: '如何通过测定电池电动势来获得电池反应的热力学函数变化值？',
        a: '由电动势及其温度系数可计算：ΔrGm° = -nFE°，ΔrSm° = nF(∂E/∂T)p，ΔrHm° = -nFE° + nFT(∂E/∂T)p，平衡常数 Ka° = exp(nFE°/RT)。通过在不同温度下测定电池电动势，得到E-T曲线，求斜率(∂E/∂T)p，即可计算所有热力学函数。若仅有单一温度下的电动势数据，只能得到ΔrGm°和Ka°。' },
    ],
    analysis: function() {
      return `实验在27°C条件下完成。7个浓度梯度的电动势测定值相对平均偏差总体较小（<1.5%），表明测量重复性良好。其中0.005 mol·kg⁻¹浓度点的偏差（1.44%）略大，可能与低浓度时铜电极平衡建立较慢有关。

Nernst外推法得到φ°(Cu²⁺/Cu, exp) = ${exp20.nernst_extrapolation.phi0_extrap} V，与参考值φ°(ref) = ${exp20.constants.phi0_Cu_t} V相差约${Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.constants.phi0_Cu_t).toFixed(3)} V（相对偏差约${(Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.constants.phi0_Cu_t) / exp20.constants.phi0_Cu_t * 100).toFixed(1)}%）。R² = ${exp20.nernst_extrapolation.r2.toFixed(4)}表明线性拟合良好，但外推值与参考值的偏差可能来源于：①稀浓度范围数据点偏少（最低仅0.005 mol·kg⁻¹），外推距离较大；②低浓度时实验误差对γ±的影响更显著；③温度系数使用的是近似值（0.00001 V/K），可能不够精确。

活度系数方面，γ±(exp1)（以参考φ°为基准）在低浓度时（0.005~0.02 mol·kg⁻¹）为0.33~0.42，与文献值（0.31~0.53）基本吻合但系统偏小。γ±(exp2)（以外推φ°为基准）在低浓度时接近0.6~0.8，明显偏高，说明外推法在低浓度区间的精度有限。Debye-Hückel扩展公式计算结果（γ±(calc) = 0.20~0.57）在高浓度端明显低于实验值，印证了简化的Debye-Hückel理论在高浓度（特别是2-2型电解质）时的局限性。

总体而言，本实验结果较好地验证了Nernst方程的基本关系，电动势的浓度依赖趋势与理论预测一致。实验精度的主要限制因素包括：电动势测量的仪器精度、溶液浓度的准确度、电极的可逆性以及温度控制等。`;
    },
  },
};

// ============================================================
// PDF 生成
// ============================================================
function generatePDF() {
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 50, bottom: 50, left: 55, right: 55 },
    info: {
      Title: '实验7和20 实验报告',
      Author: '庄芷祺',
      Subject: '物理化学实验报告',
    },
  });
  
  const outPath = path.join(__dirname, '实验7和20_实验报告.pdf');
  const stream = fs.createWriteStream(outPath);
  doc.pipe(stream);
  
  // 注册中文字体
  const fontPath = 'C:/Windows/Fonts/simkai.ttf'; // 楷体
  doc.registerFont('CN', fontPath);
  
  const pageW = doc.page.width;
  const pageH = doc.page.height;
  const margin = 55;
  const contentW = pageW - 2 * margin;
  
  let pageNum = 0;
  
  // ========== 辅助函数 ==========
  function newPage() {
    doc.addPage();
    pageNum++;
    // 页脚页码
    doc.fontSize(8).fillColor('#999999');
    doc.text(`— ${pageNum} —`, pageW / 2, pageH - 35, { align: 'center' });
  }
  
  function cn(text, x, y, opts = {}) {
    return doc.font('CN').fontSize(opts.size || 10).fillColor(opts.color || '#000000').text(text, x, y, opts);
  }
  
  function sectionTitle(text) {
    doc.font('CN').fontSize(14).fillColor('#1a1a1a');
    const y = doc.y;
    doc.text(text, margin, y, { underline: true });
    doc.moveDown(0.8);
    return doc.y;
  }
  
  function subTitle(text) {
    doc.font('CN').fontSize(12).fillColor('#333333');
    const y = doc.y;
    doc.text(text, margin, y);
    doc.moveDown(0.5);
    return doc.y;
  }
  
  function bodyText(text, opts = {}) {
    doc.font('CN').fontSize(opts.size || 10).fillColor('#333333');
    doc.text(text, margin, doc.y, {
      width: contentW,
      lineGap: opts.lineGap || 3,
      ...opts,
    });
  }
  
  function checkPageBreak(needed) {
    if (doc.y + needed > pageH - margin) {
      newPage();
    }
  }
  
  // ========== 封面 ==========
  function drawCover() {
    pageNum = 1; // 封面为第1页
    
    // 顶部留白
    doc.y = 180;
    
    cn('物理化学实验报告', margin, doc.y, { size: 22, align: 'center', width: contentW });
    doc.moveDown(2);
    
    cn('实验7  部分互溶三组分液-液相图的测绘', margin, doc.y, { size: 16, align: 'center', width: contentW });
    cn('实验20  电化学——电动势的测定', margin, doc.y + 2, { size: 16, align: 'center', width: contentW });
    
    doc.moveDown(3);
    
    // 分隔线
    const lineY = doc.y;
    doc.moveTo(margin + 80, lineY).lineTo(pageW - margin - 80, lineY).strokeColor('#999999').lineWidth(0.5).stroke();
    doc.moveDown(2);
    
    cn(`姓    名：庄芷祺`, margin, doc.y, { size: 12, width: contentW });
    cn(`实验日期：2025年  月  日`, margin, doc.y + 2, { size: 12, width: contentW });
    cn(`实验温度：实验7 — ${exp7.temperature}°C    实验20 — ${exp20.temperature}°C`, margin, doc.y + 2, { size: 12, width: contentW });
    
    doc.moveDown(4);
    cn('（本报告根据实验数据自动生成）', margin, doc.y, { size: 9, color: '#999999', align: 'center', width: contentW });
  }
  
  // ========== 实验7 预习报告 ==========
  function drawExp7PreLab() {
    newPage();
    sectionTitle('实验7：部分互溶三组分液-液相图的测绘 — 预习报告');
    doc.moveDown(0.5);
    
    // 一、密度拟合
    subTitle(`一. ${exp7.temperature}°C 各组分密度`);
    bodyText(`根据表7-1数据，对各组分密度-温度进行多项式拟合：`, { size: 9 });
    
    const d = exp7.density;
    const formulas = [
      `氯苯：ρ(T) = ${d.chlorobenzene.formula}，R² = ${d.chlorobenzene.r2.toFixed(4)}`,
      `乙醇：ρ(T) = ${d.ethanol.formula}，R² = ${d.ethanol.r2.toFixed(4)}`,
      `水：ρ(T) = ${d.water.formula}，R² = ${d.water.r2.toFixed(4)}`,
    ];
    formulas.forEach(f => bodyText(f, { size: 9, indent: 20 }));
    
    bodyText(`23°C验证：`, { size: 9 });
    bodyText(`氯苯：计算 ${exp7.density_verify_23C.chlorobenzene.calc} g/mL vs 参考 ${exp7.density_verify_23C.chlorobenzene.ref} g/mL`, { size: 9, indent: 20 });
    bodyText(`乙醇：计算 ${exp7.density_verify_23C.ethanol.calc} g/mL vs 参考 ${exp7.density_verify_23C.ethanol.ref} g/mL`, { size: 9, indent: 20 });
    bodyText(`水：  计算 ${exp7.density_verify_23C.water.calc} g/mL vs 参考 ${exp7.density_verify_23C.water.ref} g/mL`, { size: 9, indent: 20 });
    
    bodyText(`ρ(氯苯, ${exp7.temperature}°C) = ${d.chlorobenzene.value} g·mL⁻¹`, { size: 9 });
    bodyText(`ρ(乙醇, ${exp7.temperature}°C) = ${d.ethanol.value} g·mL⁻¹`, { size: 9 });
    bodyText(`ρ(水, ${exp7.temperature}°C) = ${d.water.value} g·mL⁻¹`, { size: 9 });
    
    checkPageBreak(180);
    // 密度图 (简化版：文本替代)
    bodyText('[密度-温度拟合图见附图]', { size: 8, color: '#888888', align: 'center', width: contentW });
    
    // 二、氯苯溶解度
    subTitle(`二. ${exp7.temperature}°C 下氯苯在水中的溶解度`);
    bodyText(`拟合公式：w(T) = ${exp7.solubility.formula}，R² = ${exp7.solubility.r2.toFixed(4)}`, { size: 9 });
    bodyText(`23°C验证：计算 ${exp7.solubility.at_23C.calc}% vs 参考 ${exp7.solubility.at_23C.ref}%`, { size: 9 });
    bodyText(`${exp7.temperature}°C时氯苯-水饱和溶液中氯苯质量百分数为：${exp7.solubility.at_291C}%`, { size: 9 });
    
    checkPageBreak(350);
    // 三、三元相图
    subTitle('三. 三组分液-液相图绘制');
    cn('氯苯-乙醇-水 三组分液-液相图（溶解度曲线 + 联结线）', margin, doc.y, { size: 9, align: 'center', width: contentW });
    doc.moveDown(0.5);
    
    // 绘制三角相图
    const ternOpts = { x0: margin + 50, y0: doc.y + 10, side: Math.min(contentW - 100, 350), fontSize: 8 };
    const ternResult = drawTernaryDiagram(doc, exp7, ternOpts);
    doc.y = ternResult.y0 + ternResult.height + 15;
    
    checkPageBreak(150);
    // 四、试剂安全
    subTitle('四. 试剂安全风险及防护措施');
    
    // 表格
    const tableTop = doc.y;
    const cols = [30, 90, 260, 160];
    const headers = ['序号', '试剂名称', '安全风险及防护措施', '废液处理'];
    
    doc.font('CN').fontSize(8);
    let ty = tableTop;
    // 表头
    let tx = margin;
    headers.forEach((h, i) => {
      cn(h, tx + 2, ty + 3, { size: 8 });
      tx += cols[i];
    });
    ty += 18;
    // 横线
    doc.moveTo(margin, ty).lineTo(pageW - margin, ty).strokeColor('#333').lineWidth(0.5).stroke();
    
    content.exp7.safety.forEach((item, idx) => {
      checkPageBreak(60);
      const rowH = Math.max(40, 12 * Math.ceil(item.risk.length / 45));
      tx = margin;
      cn(String(idx + 1), tx + 5, ty + 3, { size: 8 }); tx += cols[0];
      cn(item.name, tx + 3, ty + 3, { size: 8 }); tx += cols[1];
      cn(`风险：${item.risk}\n防护：${item.protection}`, tx + 3, ty + 3, { size: 7, width: cols[2] - 6 }); tx += cols[2];
      cn(item.disposal, tx + 3, ty + 3, { size: 8 });
      ty += rowH;
      doc.moveTo(margin, ty).lineTo(pageW - margin, ty).strokeColor('#ccc').lineWidth(0.3).stroke();
    });
    doc.y = ty + 10;
  }
  
  // ========== 实验7 实验报告 ==========
  function drawExp7Report() {
    newPage();
    sectionTitle('实验7：相平衡 — 部分互溶三液系相图的测绘');
    cn(`实验日期：      年    月    日    室温：${exp7.temperature}°C`, margin, doc.y + 2, { size: 9 });
    doc.moveDown(1);
    
    // 实验目的
    subTitle('一. 实验目的');
    content.exp7.purpose.forEach(p => bodyText(p, { size: 9, indent: 10 }));
    doc.moveDown(0.5);
    
    // 实验原理
    subTitle('二. 实验原理');
    content.exp7.principle.forEach(p => bodyText(p, { size: 9 }));
    doc.moveDown(0.5);
    
    // 仪器与试剂
    subTitle('三. 仪器与试剂');
    bodyText(`仪器：${content.exp7.instruments}`, { size: 9 });
    bodyText(`试剂：${content.exp7.reagents}`, { size: 9 });
    doc.moveDown(0.5);
    
    // 实验步骤
    checkPageBreak(200);
    subTitle('四. 实验步骤');
    content.exp7.procedure.forEach(s => bodyText(s, { size: 9 }));
    
    // 数据记录与处理
    newPage();
    subTitle('五. 实验数据记录及处理');
    cn(`实验温度：${exp7.temperature}°C`, margin, doc.y, { size: 9 });
    cn(`密度（${exp7.temperature}°C）：氯苯 ${exp7.rho_used_for_mass.chlorobenzene.toFixed(4)} g·cm⁻³，乙醇 ${exp7.rho_used_for_mass.ethanol.toFixed(4)} g·cm⁻³，水 ${exp7.rho_used_for_mass.water.toFixed(5)} g·cm⁻³`, margin, doc.y + 2, { size: 9 });
    doc.moveDown(1);
    
    // Table 1
    cn('表1. 滴定终点时各组分的含量', margin, doc.y, { size: 9 });
    doc.moveDown(0.5);
    
    drawExp7Table1();
    
    checkPageBreak(150);
    // Table 2
    cn('表2. 用50%的氯苯-乙醇溶液滴定的实验结果', margin, doc.y + 5, { size: 9 });
    doc.moveDown(0.5);
    
    drawExp7Table2();
    
    // 计算过程
    checkPageBreak(120);
    subTitle('计算过程');
    bodyText(`联结线计算：`, { size: 9 });
    bodyText(`mₐ' = 空瓶+水层 - 空瓶 = ${exp7.tieLine.bottleWaterLayer} - ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_a_prime} g`, { size: 9, indent: 10 });
    bodyText(`m_f = 空瓶+混合液 - 空瓶 = ${exp7.tieLine.bottleMixture} - ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_f} g`, { size: 9, indent: 10 });
    bodyText(`mₑ = m_f - mₐ' = ${exp7.tieLine.m_f} - ${exp7.tieLine.m_a_prime} = ${exp7.tieLine.m_e} g`, { size: 9, indent: 10 });
    bodyText(`根据杠杆规则：ef/af = mₐ'/mₑ = ${exp7.tieLine.m_a_prime}/${exp7.tieLine.m_e} = ${exp7.tieLine.ratio}`, { size: 9, indent: 10 });
    
    // 分析讨论
    checkPageBreak(150);
    subTitle('六. 分析讨论');
    bodyText(content.exp7.analysis, { size: 9 });
    
    // 思考题
    checkPageBreak(200);
    subTitle('七. 思考题');
    content.exp7.questions.forEach((item, i) => {
      checkPageBreak(80);
      cn(`${i + 1}. ${item.q}`, margin, doc.y, { size: 9, width: contentW });
      doc.moveDown(0.3);
      cn(`答：${item.a}`, margin + 10, doc.y, { size: 8, width: contentW - 10, color: '#444444' });
      doc.moveDown(0.5);
    });
  }
  
  function drawExp7Table1() {
    const allPts = [...exp7.rightBranch, ...exp7.leftBranch];
    const fontSize = 7;
    const rowH = 16;
    
    // 列宽
    const cw = [30, 25, 25, 30, 55, 55, 55, 55, 55, 55, 55];
    const headers1 = ['步骤', '序号', 'V氯苯', 'V乙醇', 'V水', 'm氯苯', 'm乙醇', 'm水', 'm总', 'w氯苯%', 'w乙醇%', 'w水%'];
    const headers2 = ['', '', '/mL', '/mL', '/mL', '/g', '/g', '/g', '/g', '', '', ''];
    
    checkPageBreak(rowH * (allPts.length + 3) + 30);
    let tx = margin - 15;
    const t0 = doc.y;
    
    // 表头
    doc.font('CN').fontSize(fontSize);
    tx = margin - 15;
    headers1.forEach((h, i) => {
      cn(h, tx + 1, t0 + 1, { size: fontSize, width: cw[i], align: 'center' });
      tx += cw[i];
    });
    tx = margin - 15;
    headers2.forEach((h, i) => {
      cn(h, tx + 1, t0 + 9, { size: fontSize - 1, width: cw[i], align: 'center' });
      tx += cw[i];
    });
    
    let ty = t0 + 17;
    doc.moveTo(margin - 15, ty).lineTo(margin - 15 + cw.reduce((a, b) => a + b, 0), ty).strokeColor('#333').lineWidth(0.5).stroke();
    
    // 数据行
    const rightLabels = ['(1)', '', '', '', '', '', ''];
    const leftLabels = ['(2)', '', '', '', ''];
    
    allPts.forEach((p, i) => {
      const vals = [
        i < 7 ? rightLabels[i] : leftLabels[i - 7],
        String(p.seq),
        p.v_cb.toFixed(2),
        p.v_et.toFixed(2),
        p.v_wa.toFixed(2),
        p.m_cb.toFixed(i < 7 ? 4 : 5),
        p.m_et.toFixed(5),
        p.m_wa.toFixed(i < 7 ? 5 : 5),
        p.m_total.toFixed(i < 7 ? 5 : 5),
        p.w_cb.toFixed(2),
        p.w_et.toFixed(2),
        p.w_wa.toFixed(2),
      ];
      tx = margin - 15;
      vals.forEach((v, j) => {
        cn(String(v), tx + 1, ty + 2, { size: fontSize, width: cw[j], align: 'center' });
        tx += cw[j];
      });
      ty += rowH;
      doc.moveTo(margin - 15, ty).lineTo(margin - 15 + cw.reduce((a, b) => a + b, 0), ty).strokeColor('#ddd').lineWidth(0.2).stroke();
    });
    
    doc.y = ty + 5;
  }
  
  function drawExp7Table2() {
    const fontSize = 7;
    const rowH = 16;
    const cw = [70, 55, 55, 55, 55, 55, 55, 55, 55, 55];
    
    // p点数据
    const pp = exp7.pointP;
    const tl = exp7.tieLine;
    
    checkPageBreak(180);
    let tx = margin;
    let ty = doc.y;
    
    // 物系点 p
    cn('物系点p', tx, ty, { size: fontSize }); ty += rowH;
    cn(`氯苯 ${pp.v_cb.toFixed(2)}mL (${pp.m_cb.toFixed(4)}g)  ${pp.w_cb.toFixed(2)}%`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`乙醇 ${pp.v_et.toFixed(2)}mL (${pp.m_et.toFixed(5)}g)  ${pp.w_et.toFixed(2)}%`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`水   ${pp.v_wa.toFixed(2)}mL (${pp.m_wa.toFixed(6)}g)  ${pp.w_wa.toFixed(2)}%`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`总质量：${pp.m_total.toFixed(6)} g`, tx + 10, ty, { size: fontSize }); ty += rowH + 5;
    
    cn('联结线相关各点质量', tx, ty, { size: fontSize }); ty += rowH;
    cn(`空瓶质量：${tl.emptyBottle} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`空瓶+水层质量：${tl.bottleWaterLayer} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`空瓶+混合液质量：${tl.bottleMixture} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`部分水层 mₐ'：${tl.m_a_prime} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`混合液 m_f：${tl.m_f} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`50%氯苯-乙醇溶液 mₑ：${tl.m_e} g`, tx + 10, ty, { size: fontSize }); ty += rowH;
    cn(`ef/af = mₐ'/mₑ = ${tl.ratio}`, tx + 10, ty, { size: fontSize }); ty += rowH + 5;
    
    cn('各点组分（质量百分含量/%）', tx, ty, { size: fontSize }); ty += rowH;
    cn('e点：氯苯 50  |  乙醇 50  |  水 0', tx + 10, ty, { size: fontSize }); ty += rowH;
    cn('f、a、b点组成由作图法在三角相图中读出（见相图）。', tx + 10, ty, { size: fontSize }); ty += rowH;
    
    doc.y = ty + 5;
  }
  
  // ========== 实验20 预习报告 ==========
  function drawExp20PreLab() {
    newPage();
    sectionTitle('实验20：电化学-电动势测定 — 预习报告');
    doc.moveDown(0.5);
    
    subTitle(`一. 饱和甘汞电极和Cu²⁺/Cu电极 (${exp20.temperature}°C) 的标准电极电势`);
    bodyText(`φ(Hg₂Cl₂/Hg, 饱和, ${exp20.temperature}°C) = 0.2412 - 6.61×10⁻⁴ × (${exp20.temperature} - 25) = ${exp20.constants.phi_calomel_t} V`, { size: 9 });
    bodyText(`φ°(Cu²⁺/Cu, ref, ${exp20.temperature}°C) = 0.340 + 0.00001 × (${exp20.temperature} - 25) = ${exp20.constants.phi0_Cu_t.toFixed(3)} V`, { size: 9 });
    bodyText(`RT/(2F) = ${exp20.constants.RT_nF} V`, { size: 9 });
    doc.moveDown(0.5);
    
    // 数据表
    subTitle('二. 待测电极的电势');
    drawExp20Table1_pre();
    
    checkPageBreak(250);
    // Nernst 外推图
    subTitle(`三. 三种方法计算离子平均活度系数 γ±`);
    cn(`Debye-Hückel参数 (${exp20.temperature}°C)：A = ${exp20.debye_huckel_params.A_t}，B = ${exp20.debye_huckel_params.B_t}`, margin, doc.y, { size: 9 });
    
    cn('Nernst 外推图（φ - RT/2F·ln(m) vs √m）', margin, doc.y + 5, { size: 9, align: 'center', width: contentW });
    doc.moveDown(0.5);
    
    const nernstOpts = { x0: margin + 20, y0: doc.y, width: contentW - 40, height: 250, fontSize: 8 };
    const nernstResult = drawNernstPlot(doc, exp20, nernstOpts);
    doc.y = nernstResult.y0 + nernstResult.height + 10;
    
    checkPageBreak(80);
    // 试剂安全
    subTitle('四. 试剂安全风险及防护措施');
    const tableTop20 = doc.y;
    const cols20 = [30, 80, 250, 150];
    const headers20 = ['序号', '试剂名称', '安全风险及防护措施', '废液处理'];
    
    doc.font('CN').fontSize(8);
    let ty20 = tableTop20;
    let tx20 = margin;
    headers20.forEach((h, i) => {
      cn(h, tx20 + 2, ty20 + 3, { size: 8 });
      tx20 += cols20[i];
    });
    ty20 += 18;
    doc.moveTo(margin, ty20).lineTo(pageW - margin, ty20).strokeColor('#333').lineWidth(0.5).stroke();
    
    content.exp20.safety.forEach((item, idx) => {
      tx20 = margin;
      cn(String(idx + 1), tx20 + 5, ty20 + 3, { size: 8 }); tx20 += cols20[0];
      cn(item.name, tx20 + 3, ty20 + 3, { size: 8 }); tx20 += cols20[1];
      cn(`风险：${item.risk}\n防护：${item.protection}`, tx20 + 3, ty20 + 3, { size: 7, width: cols20[2] - 6 }); tx20 += cols20[2];
      cn(item.disposal, tx20 + 3, ty20 + 3, { size: 7 });
      ty20 += 40;
      doc.moveTo(margin, ty20).lineTo(pageW - margin, ty20).strokeColor('#ccc').lineWidth(0.3).stroke();
    });
    doc.y = ty20 + 10;
  }
  
  function drawExp20Table1_pre() {
    const data = exp20.data;
    const fs = 7;
    const rh = 15;
    const cw = [75, 75, 75, 75, 100];
    const headers = ['m/mol·kg⁻¹', 'E_xi/V', 'E_avg/V', 'd/%', 'φ_Cu/V'];
    
    checkPageBreak(rh * (data.length + 2) + 20);
    let t = doc.y;
    let tx = margin + 20;
    
    // Headers
    headers.forEach((h, i) => {
      cn(h, tx, t, { size: fs, width: cw[i], align: 'center' });
      tx += cw[i];
    });
    t += rh + 2;
    doc.moveTo(margin + 20, t).lineTo(margin + 20 + cw.reduce((a, b) => a + b, 0), t).strokeColor('#333').lineWidth(0.5).stroke();
    
    data.forEach(d => {
      tx = margin + 20;
      const vals = [
        d.m.toFixed(3),
        d.E_values.map(v => v.toFixed(5)).join(', '),
        d.E_avg.toFixed(5),
        d.d_pct.toFixed(2),
        d.phi_Cu_exp.toFixed(5),
      ];
      vals.forEach((v, i) => {
        cn(v, tx, t + 2, { size: fs, width: cw[i], align: 'center' });
        tx += cw[i];
      });
      t += rh;
      doc.moveTo(margin + 20, t).lineTo(margin + 20 + cw.reduce((a, b) => a + b, 0), t).strokeColor('#ddd').lineWidth(0.2).stroke();
    });
    doc.y = t + 8;
  }
  
  // ========== 实验20 实验报告 ==========
  function drawExp20Report() {
    newPage();
    sectionTitle('实验20：电化学 — 电动势测定实验报告');
    cn(`实验日期：      年    月    日    室温：${exp20.temperature}°C`, margin, doc.y + 2, { size: 9 });
    doc.moveDown(1);
    
    // 实验目的
    subTitle('一. 实验目的');
    content.exp20.purpose.forEach(p => bodyText(p, { size: 9, indent: 10 }));
    doc.moveDown(0.5);
    
    // 实验原理
    subTitle('二. 实验原理');
    content.exp20.principle.forEach(p => bodyText(p, { size: 9 }));
    doc.moveDown(0.5);
    
    // 仪器与试剂
    subTitle('三. 仪器与试剂');
    bodyText(`仪器：${content.exp20.instruments}`, { size: 9 });
    bodyText(`试剂：${content.exp20.reagents}`, { size: 9 });
    doc.moveDown(0.5);
    
    // 实验步骤
    checkPageBreak(100);
    subTitle('四. 实验步骤');
    content.exp20.procedure.forEach(s => bodyText(s, { size: 9, indent: 10 }));
    
    // 数据记录
    newPage();
    subTitle('五. 实验数据记录');
    cn(`实验温度：${exp20.temperature}°C    饱和甘汞电极电势：${exp20.constants.phi_calomel_t} V`, margin, doc.y, { size: 9 });
    doc.moveDown(0.5);
    
    cn('表1. 电池电动势和Cu²⁺/Cu电极的电极电势实验值', margin, doc.y, { size: 9 });
    doc.moveDown(0.3);
    drawExp20Table1();
    
    bodyText(`(1) 饱和甘汞电极电势：φ(Hg₂Cl₂/Hg, ${exp20.temperature}°C) = 0.2412 - 6.61×10⁻⁴ × (${exp20.temperature}-25) = ${exp20.constants.phi_calomel_t} V`, { size: 8 });
    bodyText(`(2) 铜电极为正极：φ(Cu²⁺/Cu, exp) = φ(Hg₂Cl₂/Hg) + E`, { size: 8 });
    
    // 数据处理
    checkPageBreak(300);
    subTitle('六. 数据处理');
    
    // Nernst 外推图
    cn('图1. Nernst 外推求 φ°(Cu²⁺/Cu)', margin, doc.y, { size: 9, align: 'center', width: contentW });
    doc.moveDown(0.3);
    
    const nernstOpts2 = { x0: margin + 20, y0: doc.y, width: contentW - 40, height: 260, fontSize: 8 };
    const nernstResult2 = drawNernstPlot(doc, exp20, nernstOpts2);
    doc.y = nernstResult2.y0 + nernstResult2.height + 10;
    
    bodyText(`线性回归：y = ${exp20.nernst_extrapolation.fit_intercept} + ${exp20.nernst_extrapolation.fit_slope}·√m，R² = ${exp20.nernst_extrapolation.r2.toFixed(4)}`, { size: 9 });
    bodyText(`外推截距 φ°(Cu²⁺/Cu, exp) = ${exp20.nernst_extrapolation.phi0_extrap} V（参考值：${exp20.constants.phi0_Cu_t} V）`, { size: 9 });
    
    // γ± 对比表
    checkPageBreak(250);
    subTitle('表2. 离子平均活度系数 γ± 对比');
    drawExp20GammaTable();
    
    // 分析讨论
    checkPageBreak(200);
    subTitle('七. 结果分析与讨论');
    const analysisFn = content.exp20.analysis;
    const analysisText = typeof analysisFn === 'function' ? analysisFn() : analysisFn;
    bodyText(analysisText, { size: 9 });
    
    // 思考题
    checkPageBreak(200);
    subTitle('八. 思考题');
    content.exp20.questions.forEach((item, i) => {
      checkPageBreak(80);
      cn(`${i + 1}. ${item.q}`, margin, doc.y, { size: 9, width: contentW });
      doc.moveDown(0.3);
      cn(`答：${item.a}`, margin + 10, doc.y, { size: 8, width: contentW - 10, color: '#444444' });
      doc.moveDown(0.5);
    });
    
    // 参考文献
    checkPageBreak(60);
    subTitle('九. 参考文献');
    bodyText('[1] 兰氏化学手册（中文译本第二版），根据McGraw-Hill, Inc. 1988年第15版译出，科学出版社，北京，2003, p8.4-8.5', { size: 8 });
    bodyText('[2] Zaki Ahmad, Principles of Corrosion Engineering and Corrosion Control, Butterworth-Heinemann, 2006, P36', { size: 8 });
  }
  
  function drawExp20Table1() {
    const data = exp20.data;
    const fs = 7;
    const rh = 15;
    const cw = [65, 55, 55, 55, 60, 65, 70];
    const hdrs = ['m/mol·kg⁻¹', 'E₁/V', 'E₂/V', 'E₃/V', 'E_avg/V', 'd/%', 'φ_Cu/V'];
    
    checkPageBreak(rh * (data.length + 2) + 15);
    let t = doc.y;
    let tx = margin + 5;
    
    hdrs.forEach((h, i) => {
      cn(h, tx, t, { size: fs, width: cw[i], align: 'center' });
      tx += cw[i];
    });
    t += rh + 2;
    const totalW = cw.reduce((a, b) => a + b, 0);
    doc.moveTo(margin + 5, t).lineTo(margin + 5 + totalW, t).strokeColor('#333').lineWidth(0.5).stroke();
    
    data.forEach(d => {
      tx = margin + 5;
      const vals = [
        d.m.toFixed(3),
        d.E_values[0]?.toFixed(5) || '',
        d.E_values[1]?.toFixed(5) || '',
        d.E_values[2]?.toFixed(5) || '',
        d.E_avg.toFixed(5),
        d.d_pct.toFixed(2),
        d.phi_Cu_exp.toFixed(5),
      ];
      vals.forEach((v, i) => {
        cn(v, tx, t + 2, { size: fs, width: cw[i], align: 'center' });
        tx += cw[i];
      });
      t += rh;
      doc.moveTo(margin + 5, t).lineTo(margin + 5 + totalW, t).strokeColor('#ddd').lineWidth(0.2).stroke();
    });
    doc.y = t + 8;
  }
  
  function drawExp20GammaTable() {
    const data = exp20.data;
    const fs = 7;
    const rh = 15;
    const cw = [60, 60, 60, 65, 65, 65];
    const hdrs = ['m/mol·kg⁻¹', 'γ±(exp1)', 'γ±(exp2)', 'γ±(DH-ext)', 'γ±(ref,25°)', 'γ±(calc,25°)'];
    
    let t = doc.y;
    let tx = margin + 5;
    
    hdrs.forEach((h, i) => {
      cn(h, tx, t, { size: fs, width: cw[i], align: 'center' });
      tx += cw[i];
    });
    t += rh + 2;
    const totalW = cw.reduce((a, b) => a + b, 0);
    doc.moveTo(margin + 5, t).lineTo(margin + 5 + totalW, t).strokeColor('#333').lineWidth(0.5).stroke();
    
    data.forEach(d => {
      tx = margin + 5;
      const vals = [
        d.m.toFixed(3),
        d.gamma_exp1?.toFixed(4) || '',
        d.gamma_exp2?.toFixed(4) || '',
        d.gamma_calc_extended?.toFixed(4) || '',
        d.gamma_ref_25?.toFixed(2) || '',
        d.gamma_calc_limiting?.toFixed(4) || '',
      ];
      vals.forEach((v, i) => {
        cn(String(v), tx, t + 2, { size: fs, width: cw[i], align: 'center' });
        tx += cw[i];
      });
      t += rh;
      doc.moveTo(margin + 5, t).lineTo(margin + 5 + totalW, t).strokeColor('#ddd').lineWidth(0.2).stroke();
    });
    doc.y = t + 10;
    
    // 对比分析表
    cn('表3. 各方法计算电势对比', margin, doc.y, { size: 9 });
    doc.moveDown(0.3);
    
    const cw2 = [65, 70, 70, 70];
    const hdrs2 = ['m/mol·kg⁻¹', 'φ(exp)/V', 'φ(DH-ext)/V', 'φ(ref)/V'];
    t = doc.y;
    tx = margin + 20;
    
    hdrs2.forEach((h, i) => {
      cn(h, tx, t, { size: fs, width: cw2[i], align: 'center' });
      tx += cw2[i];
    });
    t += rh + 2;
    doc.moveTo(margin + 20, t).lineTo(margin + 20 + 275, t).strokeColor('#333').lineWidth(0.5).stroke();
    
    data.forEach(d => {
      tx = margin + 20;
      const vals = [
        d.m.toFixed(3),
        d.phi_Cu_exp?.toFixed(5) || '',
        d.phi_calc_dh?.toFixed(5) || '',
        d.phi_calc_ref?.toFixed(5) || '',
      ];
      vals.forEach((v, i) => {
        cn(String(v), tx, t + 2, { size: fs, width: cw2[i], align: 'center' });
        tx += cw2[i];
      });
      t += rh;
      doc.moveTo(margin + 20, t).lineTo(margin + 20 + 275, t).strokeColor('#ddd').lineWidth(0.2).stroke();
    });
    doc.y = t + 10;
  }
  
  // ============================================================
  // 执行生成
  // ============================================================
  console.log('开始生成 PDF...');
  
  drawCover();
  drawExp7PreLab();
  drawExp7Report();
  drawExp20PreLab();
  drawExp20Report();
  
  // 总页码重置（可选）
  doc.end();
  
  console.log(`PDF 已生成: ${outPath}`);
}

generatePDF();
