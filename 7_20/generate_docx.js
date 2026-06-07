/**
 * generate_docx.js — 生成 Word (.docx) 实验报告
 * 
 * 使用 docx 库生成格式规范的 Word 文档
 * 图表通过 @napi-rs/canvas 渲染为 PNG 嵌入
 */

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, PageBreak, HeadingLevel, AlignmentType, WidthType,
  BorderStyle, ShadingType, TabStopPosition, TabStopType,
  convertInchesToTwip, LevelFormat,
} = require('docx');
const { drawTernaryDiagram, drawNernstPlot, drawDensityPlot } = require('./chart_images');

// ============================================================
// 加载数据
// ============================================================
const exp7 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp7_data.json'), 'utf-8'));
const exp20 = JSON.parse(fs.readFileSync(path.join(__dirname, 'exp20_data.json'), 'utf-8'));

// ============================================================
// 生成图表 PNG
// ============================================================
console.log('生成图表...');
const ternaryPng = drawTernaryDiagram(exp7);
const nernstPng = drawNernstPlot(exp20);
const densityPng = drawDensityPlot(exp7);
console.log('图表生成完成');

// ============================================================
// 样式常量
// ============================================================
const FONT_BODY = '宋体';
const FONT_HEADING = '黑体';
const FONT_EN = 'Times New Roman';
const SIZE_TITLE = 32;       // 二号
const SIZE_H1 = 28;          // 小二
const SIZE_H2 = 24;          // 小三
const SIZE_BODY = 24;        // 小四 (12pt = 24 half-pt)
const SIZE_TABLE = 21;       // 五号 (10.5pt = 21 half-pt)
const SIZE_SMALL = 18;       // 小五 (9pt)

const thinBorder = { style: BorderStyle.SINGLE, size: 1, color: '333333' };
const noBorder = { style: BorderStyle.NONE };

function cell(text, opts = {}) {
  const { bold, align, colSpan, shading, fontSize } = opts;
  const children = [];
  if (text) {
    children.push(new Paragraph({
      alignment: align || AlignmentType.CENTER,
      spacing: { before: 20, after: 20 },
      children: [new TextRun({
        text: String(text),
        font: FONT_BODY,
        size: fontSize || SIZE_TABLE,
        bold: bold || false,
      })],
    }));
  }
  return new TableCell({
    children,
    columnSpan: colSpan,
    shading: shading ? { type: ShadingType.SOLID, color: shading } : undefined,
    borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
    verticalAlign: 'center',
  });
}

function p(text, opts = {}) {
  const { bold, fontSize, alignment, spacing, font, color, heading } = opts;
  return new Paragraph({
    heading,
    alignment: alignment || AlignmentType.LEFT,
    spacing: spacing || { before: 60, after: 60 },
    children: [new TextRun({
      text: String(text),
      font: font || FONT_BODY,
      size: fontSize || SIZE_BODY,
      bold: bold || false,
      color: color,
    })],
  });
}

function richP(runs, opts = {}) {
  return new Paragraph({
    alignment: opts.alignment || AlignmentType.LEFT,
    spacing: opts.spacing || { before: 60, after: 60 },
    children: runs.map(r => new TextRun({
      text: r.text,
      font: r.font || FONT_BODY,
      size: r.size || SIZE_BODY,
      bold: r.bold || false,
    })),
  });
}

function emptyP() {
  return new Paragraph({ spacing: { before: 0, after: 0 }, children: [] });
}

// ============================================================
// 构建文档
// ============================================================
console.log('构建 Word 文档...');

const doc = new Document({
  sections: [
    // ========================================
    // 封面
    // ========================================
    {
      properties: {
        page: {
          margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
        },
      },
      children: [
        emptyP(), emptyP(), emptyP(), emptyP(), emptyP(), emptyP(),
        p('物理化学实验报告', { bold: true, fontSize: 44, alignment: AlignmentType.CENTER, font: FONT_HEADING }),
        emptyP(),
        p('实验7  部分互溶三组分液-液相图的测绘', { bold: true, fontSize: SIZE_H1, alignment: AlignmentType.CENTER, font: FONT_HEADING }),
        p('实验20  电化学——电动势的测定', { bold: true, fontSize: SIZE_H1, alignment: AlignmentType.CENTER, font: FONT_HEADING }),
        emptyP(), emptyP(), emptyP(),
        p('姓    名：庄芷祺', { fontSize: SIZE_H2, alignment: AlignmentType.CENTER }),
        p('实验日期：2025年    月    日', { fontSize: SIZE_H2, alignment: AlignmentType.CENTER }),
        p(`实验温度：实验7 — ${exp7.temperature}°C    实验20 — ${exp20.temperature}°C`, { fontSize: SIZE_H2, alignment: AlignmentType.CENTER }),
        emptyP(), emptyP(),
        p('（本报告根据实验数据自动生成）', { fontSize: SIZE_SMALL, alignment: AlignmentType.CENTER, color: '888888' }),
      ],
    },

    // ========================================
    // 实验7 预习报告
    // ========================================
    {
      properties: {
        page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } },
      },
      children: [
        p('实验7：部分互溶三组分液-液相图的测绘 — 预习报告', { heading: HeadingLevel.HEADING_1, bold: true, font: FONT_HEADING, fontSize: SIZE_H1 }),
        
        // 一、密度
        p('一. 29.1°C 各组分密度', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('根据表7-1数据，对各组分密度-温度进行多项式拟合：', { fontSize: SIZE_BODY }),
        p(`氯苯：ρ(T) = ${exp7.density.chlorobenzene.formula}，R² = ${exp7.density.chlorobenzene.r2}`, { fontSize: SIZE_BODY }),
        p(`乙醇：ρ(T) = ${exp7.density.ethanol.formula}，R² = ${exp7.density.ethanol.r2}`, { fontSize: SIZE_BODY }),
        p(`水：ρ(T) = ${exp7.density.water.formula}，R² = ${exp7.density.water.r2}`, { fontSize: SIZE_BODY }),
        
        richP([
          { text: '23°C验证：', bold: true },
          { text: `氯苯：计算 ${exp7.density_verify_23C.chlorobenzene.calc} g/mL vs 参考 ${exp7.density_verify_23C.chlorobenzene.ref} g/mL；` },
        ]),
        richP([
          { text: `乙醇：计算 ${exp7.density_verify_23C.ethanol.calc} g/mL vs 参考 ${exp7.density_verify_23C.ethanol.ref} g/mL；` },
        ]),
        richP([
          { text: `水：计算 ${exp7.density_verify_23C.water.calc} g/mL vs 参考 ${exp7.density_verify_23C.water.ref} g/mL。` },
        ]),
        emptyP(),
        richP([
          { text: `ρ(氯苯, ${exp7.temperature}°C) = ${exp7.density.chlorobenzene.value} g·mL⁻¹`, bold: true },
        ]),
        richP([
          { text: `ρ(乙醇, ${exp7.temperature}°C) = ${exp7.density.ethanol.value} g·mL⁻¹`, bold: true },
        ]),
        richP([
          { text: `ρ(水, ${exp7.temperature}°C) = ${exp7.density.water.value} g·mL⁻¹`, bold: true },
        ]),
        emptyP(),
        
        // 密度图
        p('图1. 各组分密度-温度图', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 100 },
          children: [new ImageRun({
            data: densityPng,
            transformation: { width: 480, height: 288 },
          })],
        }),
        
        // 二、溶解度
        p('二. 29.1°C 下氯苯在水中的溶解度', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`拟合公式：w(T) = ${exp7.solubility.formula}，R² = ${exp7.solubility.r2}`, { fontSize: SIZE_BODY }),
        p(`23°C验证：计算 ${exp7.solubility.at_23C.calc}% vs 参考 ${exp7.solubility.at_23C.ref}%`, { fontSize: SIZE_BODY }),
        richP([{ text: `${exp7.temperature}°C时氯苯-水饱和溶液中氯苯质量百分数为：`, bold: true }, { text: `${exp7.solubility.at_291C}%`, bold: true }]),
        
        // 三、三元相图
        new Paragraph({ children: [new PageBreak()] }),
        p('三. 三组分液-液相图绘制', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        emptyP(),
        p('图2. 氯苯-乙醇-水 三组分液-液相图（溶解度曲线 + 联结线）', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 100 },
          children: [new ImageRun({
            data: ternaryPng,
            transformation: { width: 480, height: 448 },
          })],
        }),
        
        // 四、试剂安全
        p('四. 试剂安全风险及防护措施', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        createReagentTable(),
      ],
    },

    // ========================================
    // 实验7 实验报告
    // ========================================
    {
      properties: {
        page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } },
      },
      children: [
        p('实验7：相平衡 — 部分互溶三液系相图的测绘', { heading: HeadingLevel.HEADING_1, bold: true, font: FONT_HEADING, fontSize: SIZE_H1 }),
        p(`实验日期：      年    月    日    室温：${exp7.temperature}°C`, { fontSize: SIZE_BODY }),
        
        // 实验目的
        p('一. 实验目的', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('1. 进一步学习三角形坐标表达三组分系统的方法。'),
        p('2. 实践用观察法（浊点法）绘制氯苯-乙醇-水三组分体系在室温常压下的溶解度曲线。'),
        p('3. 使用杠杆规则完成联结线的测绘，掌握间接法确定相点位置的方法。'),
        
        // 实验原理
        p('二. 实验原理', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('本实验中氯苯、乙醇、水构成部分互溶三组分系统。氯苯与水互溶度极低，乙醇与氯苯、乙醇与水均完全互溶。三组分液-液相图的特征是有一个帽形区，帽形区以外为单相溶液区（澄清透明），帽形区以内为两溶液共存区（分层浑浊）。帽形区的边界线即为溶解度曲线，线上的点为饱和溶液。'),
        p('本实验采用浊点法（观察法）测定溶解度曲线：配制澄清的氯苯-乙醇起始溶液，滴加水至刚出现浑浊（终点），获得溶解度曲线上一点；再加入乙醇使体系恢复澄清，继续滴加水至浑浊，获得下一点；重复此操作获得一系列溶解度曲线上的点。'),
        p('联结线的测绘采用间接法：配制分层的两相系统p；取部分水层溶液称重（mₐ\'）；用已知组成的氯苯-乙醇溶液e滴定水层溶液至澄清→浑浊→再澄清；利用杠杆规则 mₐ\'/mₑ = ef/af，通过图形方法确定相点a和f的位置，连接ap并延长交溶解度曲线于b，完成联结线apb的绘制。'),
        
        // 仪器与试剂
        p('三. 仪器与试剂', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('试剂：氯苯（A.R.，分析纯），无水乙醇（A.R.，分析纯），蒸馏水。'),
        p('仪器：分析天平，U型酸式半微量滴定管（5 mL），酸式滴定管（25 mL），具塞锥形瓶（25 mL），吸量管（5 mL），分液漏斗（25 mL），胶头滴管，铁架台，铁圈，滴定管夹。'),
        
        // 实验步骤
        p('四. 实验步骤', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('1. 右半支溶解度曲线：向锥形瓶中加入4.00 mL氯苯和0.40 mL无水乙醇，用半微量滴定管滴加蒸馏水至浑浊，记录水体积。依次增加乙醇累计体积至1.00、2.00、3.00、5.00、7.00、9.00 mL，每次滴加水至浑浊并记录累计水体积。'),
        p('2. 左半支溶解度曲线：向锥形瓶中加入0.40 mL氯苯和1.00 mL无水乙醇，滴加水至浑浊。依次增加乙醇累计体积至2.00、3.00、6.00、9.00 mL，每次滴加水至浑浊并记录。'),
        p('3. 联结线：量取4.00 mL氯苯、2.00 mL乙醇和1.00 mL蒸馏水加入分液漏斗，静置分层。取部分水层溶液称重。用50%氯苯-乙醇溶液滴定至澄清→浑浊→再澄清，称量混合液质量。'),
        p('注意事项：氯苯和乙醇均属易燃物质，使用时远离热源/明火；所有仪器均需干燥；滴加需逐滴加入并不断振摇；浑浊在2~3 min内未消失方确定为终点。'),
        
        // 数据记录
        new Paragraph({ children: [new PageBreak()] }),
        p('五. 实验数据记录及处理', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`实验温度：${exp7.temperature}°C`, { bold: true }),
        richP([
          { text: '密度：', bold: true },
          { text: `氯苯 ${exp7.rho_used_for_mass.chlorobenzene.toFixed(5)} g·cm⁻³；` },
          { text: `乙醇 ${exp7.rho_used_for_mass.ethanol.toFixed(5)} g·cm⁻³；` },
          { text: `水 ${exp7.rho_used_for_mass.water.toFixed(6)} g·cm⁻³。` },
        ]),
        emptyP(),
        p('表1. 滴定终点时各组分的含量', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createExp7Table1(),
        emptyP(),
        p('表2. 用50%的氯苯-乙醇溶液滴定的实验结果', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createExp7Table2(),
        
        // 计算过程
        new Paragraph({ children: [new PageBreak()] }),
        p('六. 计算过程', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('1. 体积→质量转换：m = ρ × V，使用拟合所得实验温度下各组分密度计算各数据点的质量和质量百分含量。'),
        p('2. 联结线计算：'),
        p(`   空瓶质量：${exp7.tieLine.emptyBottle} g`),
        p(`   空瓶 + 水层质量：${exp7.tieLine.bottleWaterLayer} g`),
        p(`   部分水层质量 mₐ\' = ${exp7.tieLine.bottleWaterLayer} − ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_a_prime} g`),
        p(`   空瓶 + 混合液质量：${exp7.tieLine.bottleMixture} g`),
        p(`   混合液质量 m_f = ${exp7.tieLine.bottleMixture} − ${exp7.tieLine.emptyBottle} = ${exp7.tieLine.m_f} g`),
        p(`   50%氯苯-乙醇溶液质量 mₑ = ${exp7.tieLine.m_f} − ${exp7.tieLine.m_a_prime} = ${exp7.tieLine.m_e} g`),
        richP([{ text: `   杠杆规则：ef / af = mₐ\' / mₑ = ${exp7.tieLine.m_a_prime} / ${exp7.tieLine.m_e} = ${exp7.tieLine.ratio}`, bold: true }]),
        
        // 分析讨论
        p('七. 分析讨论', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`本实验在${exp7.temperature}°C下测定了氯苯-乙醇-水三组分体系的溶解度曲线。从表1数据可以看出，右半支（氯苯富集区）中水的质量百分含量从0.42%逐渐增加到18.34%；左半支（水富集区）中氯苯的质量百分含量从29.10%逐渐降低到2.62%。溶解度曲线整体呈平滑的帽形，符合部分互溶三组分系统的典型特征。`),
        p('数据点整体趋势合理，无明显异常点。各组分密度拟合的R²均大于0.999，证明密度-温度线性（或二次）关系良好。23°C下的密度验证值与参考值的偏差均在0.1%以内，说明拟合公式具有较高的准确性。'),
        p(`联结线测定中，杠杆规则比值ef/af = ${exp7.tieLine.ratio}，通过图形方法可确定相点a和b的位置，完成联结线apb的绘制。50%氯苯-乙醇滴定液的选择合理，滴定过程中呈现出澄清→浑浊→再澄清的完整现象。`),
        
        // 思考题
        new Paragraph({ children: [new PageBreak()] }),
        p('八. 思考题', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        createExp7Questions(),
      ],
    },

    // ========================================
    // 实验20 预习报告
    // ========================================
    {
      properties: {
        page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } },
      },
      children: [
        p('实验20：电化学-电动势测定 — 预习报告', { heading: HeadingLevel.HEADING_1, bold: true, font: FONT_HEADING, fontSize: SIZE_H1 }),
        
        p('一. 饱和甘汞电极和Cu²⁺/Cu电极在实验温度下的标准电极电势', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`饱和甘汞电极：φ(Hg₂Cl₂/Hg, ${exp20.temperature}°C) = 0.2412 − 6.61×10⁻⁴ × (${exp20.temperature} − 25) = ${exp20.constants.phi_calomel_t} V`),
        p(`Cu²⁺/Cu标准电极电势：φ°(Cu²⁺/Cu, ${exp20.temperature}°C) = 0.340 + 0.00001 × (${exp20.temperature} − 25) = ${exp20.constants.phi0_Cu_t} V`),
        p(`RT/(2F) = ${exp20.constants.RT_nF} V`),
        emptyP(),
        
        p('二. 待测电极的电势', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('表1. Cu²⁺/Cu电极与饱和甘汞电极构成的电池的电动势及电极电势计算值', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createExp20Table1(),
        
        p('三. Nernst方程外推求标准电极电势', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`将φ(Cu²⁺/Cu) − (RT/2F)·ln(m/m°)对√(m/m°)作图，线性回归外推至m→0：`),
        p(`回归方程：y = ${exp20.nernst_extrapolation.fit_intercept} + ${exp20.nernst_extrapolation.fit_slope}·√m，R² = ${exp20.nernst_extrapolation.r2}`),
        p(`外推得 φ°(Cu²⁺/Cu, exp, ${exp20.temperature}°C) = ${exp20.nernst_extrapolation.phi0_extrap} V`),
        p(`与参考值 φ°(Cu²⁺/Cu, ref, ${exp20.temperature}°C) = ${exp20.nernst_extrapolation.phi0_ref} V 的偏差：${Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.nernst_extrapolation.phi0_ref).toFixed(4)} V`),
        emptyP(),
        p('图1. Nernst外推图', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 100 },
          children: [new ImageRun({
            data: nernstPng,
            transformation: { width: 480, height: 336 },
          })],
        }),
        
        p('四. 试剂安全风险及防护措施', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        createExp20ReagentTable(),
      ],
    },

    // ========================================
    // 实验20 实验报告
    // ========================================
    {
      properties: {
        page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } },
      },
      children: [
        p('实验20：电化学-电动势测定实验报告', { heading: HeadingLevel.HEADING_1, bold: true, font: FONT_HEADING, fontSize: SIZE_H1 }),
        p(`实验日期：      年    月    日    室温：${exp20.temperature}°C`, { fontSize: SIZE_BODY }),
        
        p('一. 实验目的', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('1. 掌握对消法测定电池电动势的原理和操作方法。'),
        p('2. 测定Cu²⁺/Cu电极在不同浓度CuSO₄溶液中的电极电势。'),
        p('3. 通过Nernst方程外推求Cu²⁺/Cu电极的标准电极电势。'),
        p('4. 学习离子平均活度系数的实验测定方法和Debye-Hückel理论计算。'),
        
        p('二. 实验原理', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('本实验测定下列电池的电动势：'),
        p('    (−) Hg | Hg₂Cl₂ | KCl(饱和) || CuSO₄(m) | Cu (+)'),
        p('电池电动势 E = φ(Cu²⁺/Cu) − φ(Hg₂Cl₂/Hg, 饱和)'),
        p('其中饱和甘汞电极电势 φ(Hg₂Cl₂/Hg, 饱和) 已知，因此可求得铜电极电势：'),
        p('    φ(Cu²⁺/Cu, exp) = φ(Hg₂Cl₂/Hg, 饱和) + E'),
        p('根据Nernst方程：φ(Cu²⁺/Cu) = φ°(Cu²⁺/Cu) + (RT/2F)·ln(a_Cu²⁺)'),
        p('其中 a_Cu²⁺ = m·γ±。以φ − (RT/2F)·ln(m)对√m作图，外推至m→0可得φ°。'),
        p('离子平均活度系数γ±可通过以下方法获得：'),
        p('  (1) exp1：从实验φ和参考φ°直接计算；'),
        p('  (2) exp2：从实验φ和外推φ°计算；'),
        p('  (3) calc：Debye-Hückel极限/扩展公式理论计算。'),
        
        p('三. 仪器与试剂', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('仪器：数字电位差综合测试仪（SDC-II型，南京桑力电子设备厂），饱和甘汞电极，铜电极（自制）。'),
        p('试剂：CuSO₄溶液（分析纯，浓度梯度0.005~0.100 mol/kg），饱和KCl溶液。'),
        
        p('四. 实验步骤', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('1. 配制不同浓度（0.005, 0.010, 0.015, 0.020, 0.050, 0.080, 0.100 mol/kg）的CuSO₄溶液。'),
        p('2. 组装电池：将饱和甘汞电极和铜电极分别插入饱和KCl溶液和CuSO₄溶液中，用盐桥连接。'),
        p('3. 使用数字电位差综合测试仪，按对消法原理测定各浓度下电池的电动势，每个浓度平行测定3次。'),
        p('4. 记录实验室温度，用于电极电势的温度修正。'),
        
        // 数据记录
        new Paragraph({ children: [new PageBreak()] }),
        p('五. 实验数据记录', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`实验温度：${exp20.temperature}°C；饱和甘汞电极电势：${exp20.constants.phi_calomel_t} V`, { bold: true }),
        emptyP(),
        p('表1. 电池电动势和Cu²⁺/Cu电极的电极电势实验值', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createExp20FullTable(),
        
        // 数据处理
        new Paragraph({ children: [new PageBreak()] }),
        p('六. 数据处理', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p(`Cu²⁺/Cu电极标准电极电势 φ°(Cu²⁺/Cu, ref, ${exp20.temperature}°C) = ${exp20.constants.phi0_Cu_t} V`),
        p(`Nernst外推得 φ°(Cu²⁺/Cu, exp, ${exp20.temperature}°C) = ${exp20.nernst_extrapolation.phi0_extrap} V (R² = ${exp20.nernst_extrapolation.r2})`),
        emptyP(),
        p('表2. 实验方法及Debye-Hückel方法计算的γ±与文献值对比', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createGammaTable(),
        emptyP(),
        p('表3. 各方法回算电动势与实验值对比', { bold: true, alignment: AlignmentType.CENTER, fontSize: SIZE_TABLE }),
        createComparisonTable(),
        
        // 分析讨论
        new Paragraph({ children: [new PageBreak()] }),
        p('七. 分析讨论', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        createExp20Analysis(),
        
        // 思考题
        p('八. 思考题', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        createExp20Questions(),
        
        // 参考文献
        p('九. 参考文献', { bold: true, fontSize: SIZE_H2, font: FONT_HEADING }),
        p('[1] 兰氏化学手册中文译本第二版，科学出版社，北京，2003, p8.4-8.5'),
        p('[2] Zaki Ahmad, Principles of Corrosion Engineering and Corrosion Control, Butterworth-Heinemann, 2006, P36'),
      ],
    },
  ],
});

// ============================================================
// 创建表格的辅助函数
// ============================================================

function createReagentTable() {
  const header = new TableRow({
    children: [
      cell('序号', { bold: true, shading: 'd9e8f7' }),
      cell('试剂名称', { bold: true, shading: 'd9e8f7' }),
      cell('安全风险及防护措施', { bold: true, shading: 'd9e8f7' }),
      cell('废液处理', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  const r1 = new TableRow({
    children: [
      cell('1'), cell('氯苯'),
      cell('风险：易燃液体；吸入有害；造成皮肤刺激；对水生生物有毒并具有长期持续影响。\n防护：远离热源/火花/明火/热表面；穿防护服、戴橡胶耐油手套和化学安全防护眼镜。', { align: AlignmentType.LEFT }),
      cell('含氯有机废液桶'),
    ],
  });
  
  const r2 = new TableRow({
    children: [
      cell('2'), cell('无水乙醇'),
      cell('风险：高度易燃液体和蒸气；引起眼睛刺激。\n防护：远离热源/火花/明火/热表面；戴防护手套和防护眼镜。', { align: AlignmentType.LEFT }),
      cell('有机废液桶'),
    ],
  });
  
  return new Table({ rows: [header, r1, r2], width: { size: 100, type: WidthType.PERCENTAGE } });
}

function createExp7Table1() {
  const data = [...exp7.rightBranch, ...exp7.leftBranch];
  
  const headerRow = new TableRow({
    children: [
      cell('步骤', { bold: true, shading: 'd9e8f7' }),
      cell('序号', { bold: true, shading: 'd9e8f7' }),
      cell('氯苯/mL', { bold: true, shading: 'd9e8f7' }),
      cell('乙醇/mL', { bold: true, shading: 'd9e8f7' }),
      cell('水/mL', { bold: true, shading: 'd9e8f7' }),
      cell('氯苯/g', { bold: true, shading: 'd9e8f7' }),
      cell('乙醇/g', { bold: true, shading: 'd9e8f7' }),
      cell('水/g', { bold: true, shading: 'd9e8f7' }),
      cell('总质量/g', { bold: true, shading: 'd9e8f7' }),
      cell('氯苯%', { bold: true, shading: 'd9e8f7' }),
      cell('乙醇%', { bold: true, shading: 'd9e8f7' }),
      cell('水%', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  const rows = [headerRow];
  let step = '';
  data.forEach((d, i) => {
    if (i === 0) step = '(1)';
    else if (i === 7) step = '(2)';
    else step = '';
    
    rows.push(new TableRow({
      children: [
        cell(step), cell(d.seq),
        cell(d.v_cb.toFixed(2)), cell(d.v_et.toFixed(2)), cell(d.v_wa.toFixed(2)),
        cell(d.m_cb.toFixed(4)), cell(d.m_et.toFixed(4)), cell(d.m_wa.toFixed(4)),
        cell(d.m_total.toFixed(4)),
        cell(d.w_cb.toFixed(2)), cell(d.w_et.toFixed(2)), cell(d.w_wa.toFixed(2)),
      ],
    }));
  });
  
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

function createExp7Table2() {
  const pp = exp7.pointP;
  const tl = exp7.tieLine;
  
  const rows = [
    new TableRow({
      children: [
        cell('物系点p', { bold: true, colSpan: 10, shading: 'd9e8f7' }),
      ],
    }),
    new TableRow({
      children: [
        cell('', { colSpan: 3 }),
        cell('体积/mL', { bold: true, colSpan: 3 }),
        cell('质量/g', { bold: true, colSpan: 3 }),
        cell('质量百分含量/%', { bold: true, colSpan: 3 }),
      ].flatMap(c => [c]), // hack: just use
    }),
    new TableRow({
      children: [
        cell('', { colSpan: 3 }),
        cell('氯苯'), cell('乙醇'), cell('水'),
        cell('氯苯'), cell('乙醇'), cell('水'), cell('总'),
        cell('氯苯'), cell('乙醇'), cell('水'),
      ],
    }),
    new TableRow({
      children: [
        cell('', { colSpan: 3 }),
        cell('4.00'), cell('2.00'), cell('1.00'),
        cell(pp.m_cb.toFixed(4)), cell(pp.m_et.toFixed(4)), cell(pp.m_wa.toFixed(4)), cell(pp.m_total.toFixed(4)),
        cell(pp.w_cb.toFixed(2)), cell(pp.w_et.toFixed(2)), cell(pp.w_wa.toFixed(2)),
      ],
    }),
    new TableRow({
      children: [
        cell('联结线', { bold: true, colSpan: 10, shading: 'd9e8f7' }),
      ],
    }),
    new TableRow({
      children: [
        cell('空瓶/g', { bold: true }), cell(tl.emptyBottle.toFixed(4)),
        cell('空瓶+水层/g', { bold: true }), cell(tl.bottleWaterLayer.toFixed(4)),
        cell('空瓶+混合液/g', { bold: true }), cell(tl.bottleMixture.toFixed(4)),
        cell('', { colSpan: 4 }),
      ],
    }),
    new TableRow({
      children: [
        cell('部分水层mₐ\'/g', { bold: true }), cell(tl.m_a_prime.toFixed(4)),
        cell('混合液/g', { bold: true }), cell(tl.m_f.toFixed(4)),
        cell('50%氯苯-乙醇mₑ/g', { bold: true }), cell(tl.m_e.toFixed(4)),
        cell('mₐ\'/mₑ', { bold: true }), cell(tl.ratio.toFixed(4)),
      ],
    }),
  ];
  
  return new Table({ rows: fixRowSpans(rows), width: { size: 100, type: WidthType.PERCENTAGE } });
}

function fixRowSpans(rows) {
  // Flatten rows to handle colSpan properly
  return rows.map(row => {
    const cells = [];
    row.cells.forEach(c => cells.push(c));
    return new TableRow({ children: cells.length > 0 ? cells : row.cells });
  });
}

function createExp20Table1() {
  const header = new TableRow({
    children: [
      cell('m/mol·kg⁻¹', { bold: true, shading: 'd9e8f7' }),
      cell('E₁/V', { bold: true, shading: 'd9e8f7' }),
      cell('E₂/V', { bold: true, shading: 'd9e8f7' }),
      cell('E₃/V', { bold: true, shading: 'd9e8f7' }),
      cell('E_avg/V', { bold: true, shading: 'd9e8f7' }),
      cell('d/%', { bold: true, shading: 'd9e8f7' }),
      cell('φ_Cu/V', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  const rows = [header];
  exp20.data.forEach(d => {
    rows.push(new TableRow({
      children: [
        cell(d.m.toFixed(3)),
        cell(d.E_values[0].toFixed(5)),
        cell(d.E_values[1].toFixed(5)),
        cell(d.E_values[2].toFixed(5)),
        cell(d.E_avg.toFixed(5)),
        cell(d.d_pct.toFixed(2)),
        cell(d.phi_Cu_exp.toFixed(5)),
      ],
    }));
  });
  
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

function createExp20FullTable() {
  return createExp20Table1(); // Same structure
}

function createGammaTable() {
  const header = new TableRow({
    children: [
      cell('m/mol·kg⁻¹', { bold: true, shading: 'd9e8f7' }),
      cell('γ±(exp1)', { bold: true, shading: 'd9e8f7' }),
      cell('γ±(exp2)', { bold: true, shading: 'd9e8f7' }),
      cell('γ±(DH极限)', { bold: true, shading: 'd9e8f7' }),
      cell('γ±(DH扩展)', { bold: true, shading: 'd9e8f7' }),
      cell('γ±(ref,25°C)', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  const rows = [header];
  exp20.data.forEach(d => {
    rows.push(new TableRow({
      children: [
        cell(d.m.toFixed(3)),
        cell(d.gamma_exp1.toFixed(4)),
        cell(d.gamma_exp2.toFixed(4)),
        cell(d.gamma_calc_limiting.toFixed(4)),
        cell(d.gamma_calc_extended.toFixed(4)),
        cell(d.gamma_ref_25 !== null ? d.gamma_ref_25.toFixed(2) : '—'),
      ],
    }));
  });
  
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

function createComparisonTable() {
  const header = new TableRow({
    children: [
      cell('m/mol·kg⁻¹', { bold: true, shading: 'd9e8f7' }),
      cell('E(exp)/V', { bold: true, shading: 'd9e8f7' }),
      cell('E(exp1)/V', { bold: true, shading: 'd9e8f7' }),
      cell('E(DH扩展)/V', { bold: true, shading: 'd9e8f7' }),
      cell('E(ref)/V', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  const rows = [header];
  exp20.data.forEach(d => {
    rows.push(new TableRow({
      children: [
        cell(d.m.toFixed(3)),
        cell(d.E_avg.toFixed(5)),
        cell(d.E_calc_exp1 ? d.E_calc_exp1.toFixed(5) : '—'),
        cell(d.E_calc_dh ? d.E_calc_dh.toFixed(5) : '—'),
        cell(d.E_calc_ref ? d.E_calc_ref.toFixed(5) : '—'),
      ],
    }));
  });
  
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

function createExp20ReagentTable() {
  const header = new TableRow({
    children: [
      cell('序号', { bold: true, shading: 'd9e8f7' }),
      cell('试剂名称', { bold: true, shading: 'd9e8f7' }),
      cell('安全风险及防护措施', { bold: true, shading: 'd9e8f7' }),
    ],
  });
  
  return new Table({
    rows: [
      header,
      new TableRow({ children: [cell('1'), cell('硫酸铜(CuSO₄)'), cell('风险：对水生生物有毒，可能对水体环境产生长期不良影响；引起皮肤和眼睛刺激。\n防护：戴防护手套和防护眼镜；避免释放到环境中。', { align: AlignmentType.LEFT })] }),
      new TableRow({ children: [cell('2'), cell('硫酸(H₂SO₄)'), cell('风险：可能引起严重皮肤灼伤和眼睛损伤；对金属有腐蚀性。\n防护：戴防护手套、防护服和防护眼镜；避免吸入蒸气。', { align: AlignmentType.LEFT })] }),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

// ============================================================
// 分析讨论与思考题
// ============================================================

function createExp7Questions() {
  return [
    p('1. 实验过程中，都是寻找溶解度曲线上的点，为什么"溶解度曲线绘制"步骤中，物系点记录的是溶液转为浑浊时的体系，而在"间接法绘制联结线"步骤中，物系点a和f对应的体系却是澄清的溶液？', { bold: true }),
    p('答：在溶解度曲线绘制中，浑浊点恰好是溶解度曲线上的点（饱和溶液），此时体系由单相区进入两相区，记录的是溶解度曲线上的组成。而在联结线绘制中，点a（水层溶液）是分液后取出的饱和水相，属于溶解度曲线上的点但本身是澄清的；点f是滴定至再澄清时对应的体系组成，此时体系从两相区重新进入单相区，f点也在溶解度曲线上。两者虽然都处于溶解度曲线上，但所处的相态不同。'),
    p('2. 实验过程中你是否关注了实验室温度的变化？本实验没有采用恒温槽维持系统温度，对实验结果有多大影响？', { bold: true }),
    p('答：本实验未使用恒温槽，温度波动会影响各组分密度和互溶度。密度随温度变化约0.1%/°C，互溶度受温度影响更为显著。在29.1°C的环境温度下，若温度波动±1°C，密度变化约0.1%，对质量计算影响较小；但互溶度的变化可能导致溶解度曲线位置的微小偏移。总体而言，在室温相对稳定的条件下，温度波动对实验结果的影响在可接受范围内。'),
    p('3. 为什么实验用所有仪器均需干燥？', { bold: true }),
    p('答：本实验通过加入的液体体积和各组分密度计算体系组成。如果仪器不干燥，残留的水或乙醇会改变实际体系中各组分的含量，导致计算得到的组成与真实组成之间存在偏差，影响溶解度曲线的准确性。'),
    p('4. 作联结线时用50%氯苯-乙醇溶液滴定，为什么选50%氯苯-乙醇溶液？采用其他比例是否可行？', { bold: true }),
    p('答：选择50%氯苯-乙醇溶液是为了使滴定过程中呈现出"澄清→浑浊→再澄清"的完整现象。此比例需低于帽形区顶点g对应的乙醇含量，使滴定液的物系点位于单相区。其他比例也可行，但需满足两个条件：①在滴定过程中能呈现完整的三阶段现象；②滴加量适中，既不过少（容易错过观察终点），也不过多（实验时间过长）。50%比例经尝试被证明是合适的。'),
    p('5. 找联结线水相的相点时为什么可以取部分水层溶液替代全部水层溶液？', { bold: true }),
    p('答：根据相律，在一定温度和压力下，两相平衡时各相的组成是确定的（与总量无关）。分液漏斗中静置分层后，水层溶液是均匀的饱和溶液（水相），其组成在整层中一致。因此取部分水层溶液进行分析，其组成与全部水层溶液相同，可以代表水相的组成。取部分溶液操作更方便且能节省试剂。'),
    p('6. 利用折射率测定各组分含量的实验方案设计。', { bold: true }),
    p('答：可设计如下方案：①配制一系列已知组成的氯苯-乙醇-水饱和溶液（标准系列），使用阿贝折射仪测定各标准溶液的折射率；②绘制折射率-组成工作曲线（以乙醇含量为变量）；③实验中得到未知组成的样品，测定其折射率，从工作曲线上读出对应的组成。此方法避免了繁琐的称量和体积测量，但需要预先建立可靠的工作曲线。'),
    p('7. 文献中部分互溶三组分体系液-液相图举例。', { bold: true }),
    p('答：典型的"部分互溶三组份体系"包括：苯-乙醇-水体系、正丁醇-醋酸-水体系、丙酮-氯仿-水体系等。以苯-乙醇-水为例：苯与水几乎不互溶，乙醇与两者均完全互溶。其实验原理与本实验相同——采用浊点法测定溶解度曲线，再通过联结线法确定两相平衡组成。此类相图在液-液萃取工业中有重要应用。'),
  ];
}

function createExp20Analysis() {
  return [
    p(`1. 实验精度分析：由表1可知，${exp20.temperature}°C下各浓度电动势的相对平均偏差均小于2%（除最低浓度0.005 mol/kg外），表明本次实验的测量精度较高，重复性良好。最低浓度处偏差稍大（${exp20.data[0].d_pct}%），可能是由于离子强度较低时电极平衡较慢所致。`),
    p(`2. 标准电极电势对比：Nernst外推得φ°(Cu²⁺/Cu, exp) = ${exp20.nernst_extrapolation.phi0_extrap} V，与参考值φ°(Cu²⁺/Cu, ref) = ${exp20.nernst_extrapolation.phi0_ref} V 相比偏低${Math.abs(exp20.nernst_extrapolation.phi0_extrap - exp20.nernst_extrapolation.phi0_ref).toFixed(4)} V。偏差可能来源于：液接电势未被完全消除；铜电极表面可能存在氧化层；溶液浓度的配制误差；外推所用浓度范围较宽，低浓度点数目不够多。`),
    p(`3. 活度系数分析：对比γ±(exp1)、γ±(exp2)、γ±(DH扩展)和γ±(ref)可知——`),
    p(`   (a) γ±(DH扩展)与γ±(ref)在低浓度时吻合较好（如0.005 mol/kg处：${exp20.data[0].gamma_calc_extended} vs ${exp20.data[0].gamma_ref_25}），但随浓度增大偏差增大。这是因为Debye-Hückel扩展公式在低浓度（<0.01 mol/kg）时较为准确，高浓度时离子间相互作用复杂，理论偏差增大。`),
    p(`   (b) γ±(DH极限)在高浓度时严重偏低（如0.1 mol/kg处：${exp20.data[6].gamma_calc_limiting} vs ${exp20.data[6].gamma_ref_25}），说明Debye-Hückel极限公式仅适用于极稀溶液。`),
    p(`   (c) γ±(exp1)整体偏低，这是因为使用了参考φ°值，而实验测得的电极电势偏低，导致计算出的活度系数偏小。γ±(exp2)使用外推φ°值，在理论上应更接近真实值，但外推过程本身引入了额外的不确定性。`),
    p(`4. 电动势回算对比：将各种γ±值代入Nernst方程回算电动势，与实验值E(exp)对比。在低浓度时（0.01~0.02 mol/kg），DH扩展公式回算的E值与实验值较为接近；在高浓度时，所有方法的偏差都增大，反映了Debye-Hückel理论在浓溶液中的局限性。`),
    p('5. 总体评价：本实验成功测定了Cu²⁺/Cu电极在不同浓度CuSO₄溶液中的电极电势，获得了合理的外推标准电极电势和离子平均活度系数。实验数据趋势符合Nernst方程预测，与Debye-Hückel理论的对比揭示了该理论在稀溶液中的适用性和在浓溶液中的局限性。'),
  ];
}

function createExp20Questions() {
  return [
    p('1. 为什么用伏特表不能准确地测定电池电动势？', { bold: true }),
    p('答：伏特表测定的是电池的工作电压（端电压），而非电动势。伏特表测量时有电流通过电池，电池内部产生极化（活化极化、浓差极化、欧姆极化）和内阻电压降（IR降），使测得的电压低于真实电动势。电动势的定义是可逆条件下（电流趋于零时）电池两极间的电势差，因此必须采用对消法（补偿法）——在外电路施加一个大小相等、方向相反的外电势，使通过电池的电流为零，此时的端电压等于电池电动势。'),
    p('2. 在对消法测定电池电动势的装置中，电位差计、工作电池以及检流计各起什么作用？如何维护这些部件？', { bold: true }),
    p('答：电位差计用于提供已知的、可调节的补偿电势，其核心是精密电阻分压器。工作电池为电位差计提供稳定的直流电源。检流计用于检测回路中是否有电流通过，是对消是否完成的指示器。维护：电位差计应保持清洁干燥，定期校准标准电池；工作电池应保持充足电量；检流计使用时应轻拿轻放，避免震动，不使用时锁紧动圈。'),
    p('3. 可逆电池的条件是什么？测定过程中如何尽可能地减小极化现象的发生？', { bold: true }),
    p('答：可逆电池的条件：①电池反应本身是可逆的（热力学可逆）；②电池工作时通过电池的电流无限小（实际可逆），即电极反应在接近平衡的条件下进行。减小极化的措施：①采用对消法，使测量时电流趋近于零；②适当增大电极表面积，减小电流密度；③充分搅拌溶液，减小浓差极化；④保持电极表面清洁。'),
    p('4. 测定电池电动势时，为什么按电位差计的电按键应间断而短促？', { bold: true }),
    p('答：长时间接通电路会使电流持续通过电池，导致：①电极极化加剧，使测得的电势偏离平衡值；②电池放电消耗活性物质，改变电极表面状态和溶液浓度；③检流计长时间通电可能损坏。因此应间断而短促地按键，仅在观察检流计偏转的瞬间接通电路，找到完全补偿点后读数。'),
    p('5. 如何通过测定电池电动势的方法来获得电池反应的热力学函数变化值和平衡常数？', { bold: true }),
    p('答：测定不同温度下电池的标准电动势E°，利用热力学关系式：ΔrG° = −nFE°；通过测定不同温度下E°的变化得到温度系数(∂E°/∂T)p，利用Gibbs-Helmholtz方程：ΔrH° = −nFE° + nFT(∂E°/∂T)p；ΔrS° = nF(∂E°/∂T)p；平衡常数：lnK° = nFE°/(RT)。因此，通过测定一系列温度下的标准电动势并拟合得到温度系数，即可获得全部热力学函数和平衡常数。'),
  ];
}

// ============================================================
// 输出
// ============================================================
const outPath = path.join(__dirname, '实验7和20_实验报告.docx');
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(outPath, buffer);
  console.log(`Word 文档已生成: ${outPath}`);
  console.log(`大小: ${(buffer.length / 1024).toFixed(1)} KB`);
}).catch(err => {
  console.error('生成失败:', err);
});
