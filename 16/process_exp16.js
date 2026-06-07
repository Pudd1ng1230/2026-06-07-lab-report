/**
 * process_exp16.js — 实验16 黏度法测定聚乙烯醇摩尔质量
 * 
 * 计算内容：
 * 1. 稀释浓度 c' 计算
 * 2. η_r, η_sp, η_sp/c, ln(η_r)/c
 * 3. 线性回归外推求 [η]
 * 4. Mark-Houwink 方程求 M_η
 * 5. 输出临时验证文档
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// 工具函数
// ============================================================
function polyfit(x, y, degree) {
  const n = x.length, m = degree + 1;
  const ATA = Array.from({ length: m }, () => Array(m).fill(0));
  const ATy = Array(m).fill(0);
  for (let i = 0; i < n; i++) {
    let xi = 1;
    const row = [];
    for (let j = 0; j < m; j++) { row.push(xi); xi *= x[i]; }
    for (let j = 0; j < m; j++) {
      ATy[j] += row[j] * y[i];
      for (let k = 0; k < m; k++) ATA[j][k] += row[j] * row[k];
    }
  }
  const aug = ATA.map((r, i) => [...r, ATy[i]]);
  for (let c = 0; c < m; c++) {
    let mx = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(aug[r][c]) > Math.abs(aug[mx][c])) mx = r;
    [aug[c], aug[mx]] = [aug[mx], aug[c]];
    const pv = aug[c][c];
    for (let j = c; j <= m; j++) aug[c][j] /= pv;
    for (let r = 0; r < m; r++) {
      if (r !== c) {
        const f = aug[r][c];
        for (let j = c; j <= m; j++) aug[r][j] -= f * aug[c][j];
      }
    }
  }
  const coeffs = aug.map(r => r[m]);
  const evalFn = t => { let v = 0, tp = 1; for (let i = 0; i < coeffs.length; i++) { v += coeffs[i] * tp; tp *= t; } return v; };
  const yMean = y.reduce((a, b) => a + b, 0) / n;
  const ssRes = y.reduce((s, yi, i) => s + (yi - evalFn(x[i])) ** 2, 0);
  const ssTot = y.reduce((s, yi) => s + (yi - yMean) ** 2, 0);
  return { coeffs, eval: evalFn, r2: 1 - ssRes / ssTot, intercept: coeffs[0], slope: coeffs[1] };
}

// ============================================================
// 常数
// ============================================================
const c0 = 5;           // g/L, 起始浓度
const V0 = 15;          // mL, 起始体积
const alpha = 0.64;     // Mark-Houwink α (30°C)
const K = 6.66e-2;      // mL/g (30°C)
const T = 30;           // °C

// ============================================================
// 数据集定义
// ============================================================
const datasets = [
  {
    id: 'A4-1', t0: 101.57,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [147.5567, 130.3000, 121.9767, 115.6267, 111.7600],
    t_raw: [[147.62,147.65,147.40], [130.19,130.44,130.27], [122.00,121.97,121.96], [115.69,115.63,115.56], [111.91,111.75,111.62]],
  },
  {
    id: 'A4-2', t0: 100.84,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [147.6333, 130.2900, 121.7433, 114.1967, 110.6533],
    t_raw: [[147.58,147.64,147.68], [130.35,130.12,130.40], [121.74,121.89,121.60], [114.00,114.35,114.24], [110.80,110.56,110.60]],
  },
  {
    id: 'A4-3', t0: 101.90,
    // [0,5,10,20,30] 是累积体积！其单次加入量 = [0,5,5,10,10]，与其他组一致
    V_solvent: [0, 5, 5, 10, 10],
    V_is_cumulative: true, // Excel中记录为累积值
    t_bar: [148.1400, 130.6700, 122.7100, 114.7000, 111.3700],
    t_raw: null, // 无原始三次测量数据
  },
  {
    id: 'A4-4', t0: 101.44,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [147.8233, 131.7567, 121.6433, 114.6400, 110.3467],
    t_raw: [[147.92,147.73,147.82], [131.60,131.77,131.90], [121.59,121.53,121.81], [114.59,114.71,114.62], [110.23,110.46,110.35]],
  },
  {
    id: 'A4-5', t0: 90.86,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [132.8300, 117.4767, 110.6867, 103.4667, 100.3867],
    t_raw: [[132.88,132.86,132.75], [117.41,117.40,117.62], [110.78,110.55,110.73], [103.28,103.46,103.66], [100.50,100.47,100.19]],
  },
  {
    id: 'A4-6', t0: 101.49,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [147.2367, 130.5567, 122.1167, 115.6867, 111.7133],
    t_raw: [[147.46,147.07,147.18], [130.47,130.42,130.78], [122.34,122.01,122.00], [115.75,115.50,115.81], [111.72,111.72,111.70]],
  },
  {
    id: 'A4-7', t0: 101.24,
    V_solvent: [0, 5, 5, 10, 10],
    t_bar: [148.8500, 130.3533, 125.7167, 114.9333, 110.9400],
    t_raw: [[148.91,148.81,148.83], [130.15,130.56,130.35], [125.72,125.52,125.91], [115.20,114.60,115.00], [111.31,111.50,110.01]],
  },
];

// ============================================================
// 处理每个数据集
// ============================================================
const results = datasets.map(ds => {
  // 计算累积稀释体积和 c'
  const V_cum = [];
  let sum = 0;
  ds.V_solvent.forEach(v => { sum += v; V_cum.push(sum); });
  
  const c_prime = V_cum.map(v => V0 / (V0 + v)); // c' = V0/(V0+ΣV)
  const c_vals = c_prime.map(cp => c0 * cp);       // c = c0 × c' (g/L)
  
  // 黏度计算
  const eta_r = ds.t_bar.map(t => t / ds.t0);
  const eta_sp = eta_r.map(er => er - 1);
  const eta_sp_over_c = eta_sp.map((es, i) => es / c_vals[i]);
  const ln_eta_r_over_c = eta_r.map((er, i) => Math.log(er) / c_vals[i]);
  
  // 线性回归 (用 c' 还是 c？用 c，因为公式是以 c 为横坐标)
  // η_sp/c = [η] + K'[η]²c
  // 截距 = [η]
  const fit_sp = polyfit(
    c_vals.map(c => +c.toFixed(4)),
    eta_sp_over_c.map(v => +v.toFixed(5)),
    1
  );
  
  const fit_ln = polyfit(
    c_vals.map(c => +c.toFixed(4)),
    ln_eta_r_over_c.map(v => +v.toFixed(5)),
    1
  );
  
  // [η] = 截距 (单位 L/g)
  const eta_intrinsic_sp = fit_sp.intercept;
  const eta_intrinsic_ln = fit_ln.intercept;
  
  // 按注意事项(6)：异常时以 η_sp/c 为准
  const eta_intrinsic = eta_intrinsic_sp;
  
  // 摩尔质量: M = ([η]/K)^(1/α)
  // [η] 单位 L/g，K 单位 mL/g
  // [η] 转为 mL/g: eta_intrinsic * 1000
  const eta_mL_g = eta_intrinsic * 1000;
  const M_eta = Math.pow(eta_mL_g / K, 1 / alpha);
  
  // 数据点详情
  const points = c_vals.map((c, i) => ({
    idx: i + 1,
    V_add: ds.V_solvent[i],
    V_total: V0 + V_cum[i],
    c_prime: +c_prime[i].toFixed(4),
    c: +c.toFixed(4),
    t_bar: +ds.t_bar[i].toFixed(2),
    eta_r: +eta_r[i].toFixed(4),
    eta_sp: +eta_sp[i].toFixed(4),
    eta_sp_c: +eta_sp_over_c[i].toFixed(5),
    ln_eta_r_c: +ln_eta_r_over_c[i].toFixed(5),
  }));
  
  return {
    id: ds.id,
    t0: ds.t0,
    points,
    fit_sp: {
      slope: +fit_sp.slope.toFixed(6),
      intercept: +fit_sp.intercept.toFixed(5),
      r2: +fit_sp.r2.toFixed(5),
    },
    fit_ln: {
      slope: +fit_ln.slope.toFixed(6),
      intercept: +fit_ln.intercept.toFixed(5),
      r2: +fit_ln.r2.toFixed(5),
    },
    eta_intrinsic: +eta_intrinsic.toFixed(5),
    eta_intrinsic_ln: +eta_intrinsic_ln.toFixed(5),
    M_eta: +M_eta.toFixed(0),
    M_eta_sci: M_eta.toExponential(1),
  };
});

// ============================================================
// 输出临时验证文档 (Markdown)
// ============================================================
let md = `# 实验16 黏度法测定聚乙烯醇摩尔质量 — 初步计算结果

> **实验温度**: ${T}°C | **起始浓度 c₀**: ${c0} g/L | **起始体积 V₀**: ${V0} mL
> **Mark-Houwink**: α = ${alpha}, K = ${K} mL/g (30°C)
> **溶剂**: 正庚醇/水 (0.7 mL/L)

---

## 数据总览

| 编号 | t₀/s | η_r 范围 | [η] L/g | Mη g/mol |
|------|------|----------|---------|----------|
`;

results.forEach(r => {
  md += `| ${r.id} | ${r.t0} | ${r.points[0].eta_r.toFixed(4)} ~ ${r.points[4].eta_r.toFixed(4)} | ${r.eta_intrinsic} | ${r.M_eta_sci} |\n`;
});

md += '\n---\n\n';

// 每组详细数据
results.forEach(r => {
  md += `## ${r.id}\n\n`;
  md += `**溶剂流出时间 t₀** = ${r.t0} s\n\n`;
  
  md += `### 原始数据及计算\n\n`;
  md += `| # | V加入/mL | V总/mL | c' | c /g·L⁻¹ | t̄/s | η_r | η_sp | η_sp/c | ln(η_r)/c |\n`;
  md += `|---|----------|--------|-----|-----------|------|------|------|--------|----------|\n`;
  r.points.forEach(p => {
    md += `| ${p.idx} | ${p.V_add} | ${p.V_total} | ${p.c_prime} | ${p.c} | ${p.t_bar} | ${p.eta_r} | ${p.eta_sp} | ${p.eta_sp_c} | ${p.ln_eta_r_c} |\n`;
  });
  
  md += `\n### 线性回归\n\n`;
  md += `**η_sp/c — c**: y = ${r.fit_sp.intercept} + ${r.fit_sp.slope}·c, R² = ${r.fit_sp.r2}\n\n`;
  md += `**ln(η_r)/c — c**: y = ${r.fit_ln.intercept} + ${r.fit_ln.slope}·c, R² = ${r.fit_ln.r2}\n\n`;
  
  md += `### 结果\n\n`;
  md += `- **[η] (η_sp/c 外推)** = **${r.eta_intrinsic} L/g** = ${(r.eta_intrinsic * 1000).toFixed(2)} mL/g\n`;
  md += `- **[η] (ln η_r/c 外推)** = ${r.eta_intrinsic_ln} L/g\n`;
  md += `- **Mη** = (${(r.eta_intrinsic * 1000).toFixed(2)} / ${K})^(1/${alpha}) = **${r.M_eta_sci} g/mol**\n`;
  
  // 判断数据质量
  const eta_r_range = r.points[0].eta_r - r.points[4].eta_r;
  if (r.points[0].eta_r > 2.0) md += `\n⚠️ **警告**: 最浓溶液 η_r = ${r.points[0].eta_r.toFixed(2)} > 2.0，超出推荐范围 1.2~2.0\n`;
  if (r.points[4].eta_r < 1.1) md += `\n⚠️ **注意**: 最稀溶液 η_r = ${r.points[4].eta_r.toFixed(2)}，接近溶剂值\n`;
  if (r.fit_sp.r2 < 0.95) md += `\n⚠️ **警告**: η_sp/c 线性回归 R² = ${r.fit_sp.r2} < 0.95，线性关系不佳\n`;
  if (Math.abs(r.eta_intrinsic - r.eta_intrinsic_ln) > r.eta_intrinsic * 0.1) md += `\n⚠️ **注意**: η_sp/c 与 ln η_r/c 外推截距偏差较大 (${Math.abs(r.eta_intrinsic - r.eta_intrinsic_ln).toFixed(4)})，建议以 η_sp/c 为准\n`;
  
  md += '\n---\n\n';
});

// 汇总
md += `## 汇总对比\n\n`;
md += `| 编号 | t₀/s | [η] L/g | Mη×10⁻⁴ g/mol | R²(sp) | R²(ln) | 备注 |\n`;
md += `|------|------|---------|---------------|--------|--------|------|\n`;

results.forEach(r => {
  const notes = [];
  if (r.points[0].eta_r > 2.0) notes.push('η_r超范围');
  if (r.fit_sp.r2 < 0.95) notes.push('线性不佳');
  if (r.t0 < 95) notes.push('t₀偏低');
  md += `| ${r.id} | ${r.t0} | ${r.eta_intrinsic} | ${(r.M_eta / 10000).toFixed(2)} | ${r.fit_sp.r2} | ${r.fit_ln.r2} | ${notes.join(', ') || '正常'} |\n`;
});

// 无法计算/异常项
md += `\n## ⚠️ 需注意的问题\n\n`;
md += `1. **c' 值**: Excel 中 c' 列为损坏的日期序列号 (45691, 45659...)，已根据稀释体积重新计算\n`;
md += `2. **A4-3**: 无原始三次测量数据，仅有平均值 t̄，无法计算 t 的标准偏差\n`;
md += `3. **A4-5**: 溶剂 t₀ = ${datasets[4].t0} s，明显低于其他组 (~101 s)，可能溶剂量取错或温度不同，结果需谨慎使用\n`;
if (results[4].fit_sp.r2 < 0.90) md += `4. **A4-5 线性**: R² 较低，数据点线性关系差\n`;

// 写入文件
const outPath = path.join(__dirname, 'preliminary_results.md');
fs.writeFileSync(outPath, md, 'utf-8');

// 同时保存 JSON
const jsonPath = path.join(__dirname, 'exp16_data.json');
fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2), 'utf-8');

console.log('临时结果已写入:');
console.log('  Markdown:', outPath);
console.log('  JSON:', jsonPath);
console.log(`\n处理了 ${results.length} 组数据`);
results.forEach(r => {
  console.log(`  ${r.id}: [η]=${r.eta_intrinsic} L/g, Mη=${r.M_eta_sci} g/mol, R²=${r.fit_sp.r2}`);
});
