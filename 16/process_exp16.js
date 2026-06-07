/**
 * process_exp16_v2.js — 重新处理实验16数据（Excel已更新c'值）
 * 
 * 关键修正：
 * 1. c' 值使用Excel中的正确分数 [1, 2/3, 1/2, 1/3, 1/4]
 * 2. 外推图需要两条线：η_sp/c' vs c' 和 ln η_r/c' vs c'
 * 3. [η] = 截距D / c₀
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// ============================================================
// 读取 Excel
// ============================================================
const wb = XLSX.readFile(path.join(__dirname, 'A4组-实验16-预习报告待处理数据.xlsx'));
const ws = wb.Sheets['A4-5'];
const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

console.log('=== Excel 原始数据 ===');
raw.forEach((r, i) => console.log(`[${i}]`, r.map(c => typeof c === 'number' ? c.toFixed(6) : String(c)).join(' | ')));

// 解析
const t0 = raw[1][1];                    // 90.86
const c0 = raw[2][1];                    // 5
const c_prime = raw[1].slice(4, 9);      // [1, 2/3, 0.5, 1/3, 0.25]
const t1 = raw[2].slice(4, 9);
const t2 = raw[3].slice(4, 9);
const t3 = raw[4].slice(4, 9);
const t_bar = raw[5].slice(4, 9);

// Excel中已有的计算值（验证用）
const eta_r_xls = raw[6] ? raw[6].slice(4, 9) : null;
const ln_eta_r_xls = raw[7] ? raw[7].slice(4, 9) : null;
const ln_eta_r_c_xls = raw[8] ? raw[8].slice(4, 9) : null;
const eta_sp_xls = raw[9] ? raw[9].slice(4, 9) : null;
const eta_sp_c_xls = raw[10] ? raw[10].slice(4, 9) : null;

console.log('\nt0 =', t0);
console.log('c0 =', c0);
console.log("c' =", c_prime.map(v => +v.toFixed(6)));
console.log('t̄ =', t_bar.map(v => +v.toFixed(2)));

// V_solvent (from Excel row 0) - just for reference
const V_solvent = raw[0].slice(4, 9);
console.log('V_solvent (ref) =', V_solvent);

// ============================================================
// 验证并重新计算
// ============================================================
function polyfit(x, y, degree) {
  const n = x.length, m = degree + 1;
  const ATA = Array.from({ length: m }, () => Array(m).fill(0));
  const ATy = Array(m).fill(0);
  for (let i = 0; i < n; i++) {
    let xi = 1;
    for (let j = 0; j < m; j++) {
      ATy[j] += xi * y[i];
      for (let k = 0; k < m; k++) ATA[j][k] += xi * (k === 0 ? 1 : Math.pow(x[i], k));
      xi *= x[i];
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
      if (r !== c) { const f = aug[r][c]; for (let j = c; j <= m; j++) aug[r][j] -= f * aug[c][j]; }
    }
  }
  const coeffs = aug.map(r => r[m]);
  const evalFn = t => { let v = 0, tp = 1; for (let i = 0; i < coeffs.length; i++) { v += coeffs[i] * tp; tp *= t; } return v; };
  const yMean = y.reduce((a, b) => a + b, 0) / n;
  const ssRes = y.reduce((s, yi, i) => s + (yi - evalFn(x[i])) ** 2, 0);
  const ssTot = y.reduce((s, yi) => s + (yi - yMean) ** 2, 0);
  return { coeffs, eval: evalFn, r2: 1 - ssRes / ssTot, intercept: coeffs[0], slope: coeffs[1] };
}

const points = c_prime.map((cp, i) => {
  const tb = t_bar[i];
  const eta_r = tb / t0;
  const eta_sp = eta_r - 1;
  const ln_eta_r = Math.log(eta_r);
  const eta_sp_c = eta_sp / cp;    // η_sp / c'
  const ln_eta_r_c = ln_eta_r / cp; // ln(η_r) / c'
  
  // 对比Excel值
  const xls_match_sp = eta_sp_c_xls ? Math.abs(eta_sp_c - eta_sp_c_xls[i]) < 0.0001 : null;
  const xls_match_ln = ln_eta_r_c_xls ? Math.abs(ln_eta_r_c - ln_eta_r_c_xls[i]) < 0.0001 : null;
  
  return {
    idx: i + 1,
    c_prime: +cp.toFixed(4),
    c: +(c0 * cp).toFixed(3),  // 实际浓度 g/L（不用c'，仅参考）
    t_bar: +tb.toFixed(2),
    t1: t1[i], t2: t2[i], t3: t3[i],
    eta_r: +eta_r.toFixed(4),
    eta_sp: +eta_sp.toFixed(4),
    ln_eta_r: +ln_eta_r.toFixed(4),
    eta_sp_c: +eta_sp_c.toFixed(4),    // η_sp / c'
    ln_eta_r_c: +ln_eta_r_c.toFixed(4), // ln(η_r) / c'
    xls_ok_sp: xls_match_sp,
    xls_ok_ln: xls_match_ln,
  };
});

// 线性回归：η_sp/c' vs c' 和 ln(η_r)/c' vs c'
const fit_sp = polyfit(
  points.map(p => p.c_prime),
  points.map(p => p.eta_sp_c),
  1
);
const fit_ln = polyfit(
  points.map(p => p.c_prime),
  points.map(p => p.ln_eta_r_c),
  1
);

// [η] = D / c₀ (D是外推截距，单位 L/g... actually 无量纲/c')
// D = intercept of η_sp/c' vs c'
// [η] (L/g) = D / c₀
const D_sp = fit_sp.intercept;
const D_ln = fit_ln.intercept;
const eta_intrinsic = D_sp / c0;     // L/g
const eta_intrinsic_ln = D_ln / c0;  // L/g

// Mη
const alpha = 0.64, K = 6.66e-2; // mL/g
const eta_mL_g = eta_intrinsic * 1000; // 转为 mL/g
const M_eta = Math.pow(eta_mL_g / K, 1 / alpha);

console.log('\n=== 计算结果 ===');
console.log('数据点:');
points.forEach(p => {
  console.log(`  c'=${p.c_prime.toFixed(4)}  t̄=${p.t_bar}  η_sp/c'=${p.eta_sp_c.toFixed(4)}  lnη_r/c'=${p.ln_eta_r_c.toFixed(4)}  [Excel OK: sp=${p.xls_ok_sp} ln=${p.xls_ok_ln}]`);
});

console.log(`\nη_sp/c' vs c': y = ${D_sp.toFixed(4)} + ${fit_sp.slope.toFixed(4)}·c', R² = ${fit_sp.r2.toFixed(5)}`);
console.log(`ln(η_r)/c' vs c': y = ${D_ln.toFixed(4)} + ${fit_ln.slope.toFixed(4)}·c', R² = ${fit_ln.r2.toFixed(5)}`);
console.log(`\n[η] = D_sp / c₀ = ${D_sp.toFixed(4)} / ${c0} = ${eta_intrinsic.toFixed(5)} L/g = ${eta_mL_g.toFixed(1)} mL/g`);
console.log(`[η]_ln = D_ln / c₀ = ${D_ln.toFixed(4)} / ${c0} = ${eta_intrinsic_ln.toFixed(5)} L/g`);
console.log(`Mη = (${eta_mL_g.toFixed(1)} / 0.0666)^(1/0.64) = ${M_eta.toExponential(2)} g/mol`);

// 检查异常
console.log('\n=== 数据质量检查 ===');
const eta_r_range = points[0].eta_r - points[4].eta_r;
console.log(`η_r 范围: ${points[0].eta_r} ~ ${points[4].eta_r} (跨度 ${eta_r_range.toFixed(3)})`);
if (points[0].eta_r > 2.0) console.log('⚠ 最浓 η_r > 2.0');
if (points[4].eta_r < 1.1) console.log('⚠ 最稀 η_r < 1.1');
if (fit_sp.r2 < 0.95) console.log('⚠ η_sp/c 线性 R² < 0.95');
if (Math.abs(D_sp - D_ln) > Math.abs(D_sp) * 0.15) console.log('⚠ 两线截距偏差 > 15%');

// 检查V_solvent与c'的一致性
console.log('\n=== c\' 与 V_solvent 一致性检查 ===');
console.log('Excel V_solvent:', V_solvent);
console.log("Excel c':", c_prime.map(v => +v.toFixed(4)));
// 从 c' 反推需要的累积体积: V_cum = V₀(1/c' - 1)
const V0 = 15;
const V_cum_from_c = c_prime.map(cp => V0 * (1/cp - 1));
console.log('从c\'反推累积体积:', V_cum_from_c.map(v => +v.toFixed(1)));
console.log('→ 对应标准稀释 [0, 7.5, 7.5, 15, 15]（累积 [0, 7.5, 15, 30, 45]）');
console.log('→ Excel V_solvent 行 [0, 5, 5, 10, 10] 与 c\' 不匹配！以 c\' 为准');

// 保存结果
const result = {
  experiment: '实验16 黏度法测定聚乙烯醇摩尔质量',
  temperature: 30,
  t0, c0, V0,
  alpha, K,
  points,
  fit_sp: { intercept: +D_sp.toFixed(4), slope: +fit_sp.slope.toFixed(4), r2: +fit_sp.r2.toFixed(5) },
  fit_ln: { intercept: +D_ln.toFixed(4), slope: +fit_ln.slope.toFixed(4), r2: +fit_ln.r2.toFixed(5) },
  eta_intrinsic: +eta_intrinsic.toFixed(5),
  eta_intrinsic_ln: +eta_intrinsic_ln.toFixed(5),
  M_eta: +M_eta.toFixed(0),
  M_eta_sci: M_eta.toExponential(1),
  // 问题记录
  issues: {
    vsolvent_mismatch: 'Excel V_solvent [0,5,5,10,10] 与 c\' [1,2/3,1/2,1/3,1/4] 不匹配，以 c\' 为准',
    t0_note: `t₀ = ${t0}s，若模板溶剂为 ~116s 则偏低，但相对计算应不受影响`,
  }
};

fs.writeFileSync(path.join(__dirname, 'exp16_data.json'), JSON.stringify(result, null, 2));
fs.writeFileSync(path.join(__dirname, 'preliminary_results.md'), 
`# 实验16 初步复核结果

## 数据来源
- Excel: A4组-实验16-预习报告待处理数据.xlsx（已更新c'值）
- Sheet: A4-5（仅1组数据）

## 原始数据

| # | c' | t₁/s | t₂/s | t₃/s | t̄/s |
|---|-----|------|------|------|------|
${points.map(p => `| ${p.idx} | ${p.c_prime} | ${p.t1} | ${p.t2} | ${p.t3} | ${p.t_bar} |`).join('\n')}

- t₀ = ${t0} s
- c₀ = ${c0} g/L

## 计算值

| # | c' | η_r | η_sp | η_sp/c' | ln(η_r) | ln(η_r)/c' |
|---|-----|------|------|---------|---------|------------|
${points.map(p => `| ${p.idx} | ${p.c_prime} | ${p.eta_r} | ${p.eta_sp} | ${p.eta_sp_c} | ${p.ln_eta_r} | ${p.ln_eta_r_c} |`).join('\n')}

## 线性回归

**η_sp/c' vs c'**: y = ${D_sp.toFixed(4)} + ${fit_sp.slope.toFixed(4)}·c', R² = ${fit_sp.r2.toFixed(5)}

**ln(η_r)/c' vs c'**: y = ${D_ln.toFixed(4)} + ${fit_ln.slope.toFixed(4)}·c', R² = ${fit_ln.r2.toFixed(5)}

## 最终结果

- [η] = D_sp / c₀ = ${D_sp.toFixed(4)} / ${c0} = **${eta_intrinsic.toFixed(5)} L/g** = ${eta_mL_g.toFixed(1)} mL/g
- Mη = **${M_eta.toExponential(1)} g/mol**

## ⚠ 发现的问题

1. **V_solvent vs c' 不一致**: Excel中V_solvent行=[0,5,5,10,10]，但c'行=[1,2/3,1/2,1/3,1/4]。c'对应的是标准稀释方案[0,7.5,7.5,15,15]。以c'为准（用户已修正）。

2. **仅1组数据（A4-5）**: 旧版Excel有7组(A4-1~A4-7)，新版只有A4-5。确认是否只需要这一组的数据。
`);
console.log('\n✅ 数据已写入 exp16_data.json 和 preliminary_results.md');
