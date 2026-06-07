/**
 * process_exp20.js — 实验20：电化学-电动势测定 数据处理
 * 
 * 功能：
 * 1. 饱和甘汞电极电势（温度修正）
 * 2. Cu²⁺/Cu 标准电极电势
 * 3. 电动势平均值、相对平均偏差
 * 4. Nernst 方程外推求 φ°（φ - RT/2F·ln(m) vs √m 线性回归）
 * 5. 离子平均活度系数 γ±（exp1/exp2/calc 三种方法）
 * 6. 输出 exp20_data.json
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// 0. 工具函数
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
  return { coeffs, eval: evalFn, r2: 1 - ssRes / ssTot };
}

// ============================================================
// 1. 常数与温度
// ============================================================
const T_exp20 = 27; // °C
const T_K = T_exp20 + 273.15; // K
const R = 8.314;    // J/(mol·K)
const F = 96485;    // C/mol
const n = 2;        // Cu²⁺ + 2e⁻ → Cu

const RT_nF = R * T_K / (n * F); // RT/(2F)

// ============================================================
// 2. 饱和甘汞电极电势
// φ(Hg₂Cl₂/Hg, sat, t) = 0.2412 - 6.61×10⁻⁴ × (t - 25)
// ============================================================
const phi_calomel_25 = 0.2412;
const dphi_calomel_dT = -6.61e-4;
const phi_calomel_t = phi_calomel_25 + dphi_calomel_dT * (T_exp20 - 25);

// ============================================================
// 3. Cu²⁺/Cu 标准电极电势
// φ°(Cu²⁺/Cu, t) = 0.340 + 0.00001 × (t - 25)   (近似)
// 更精确的温度系数约为 +0.008 mV/K
// ============================================================
const phi0_Cu_25 = 0.340;
const dphi0_Cu_dT = 1e-5; // 0.00001 V/K (模板给定)
const phi0_Cu_t = phi0_Cu_25 + dphi0_Cu_dT * (T_exp20 - 25);

// ============================================================
// 4. 实验数据
// ============================================================
const rawData = [
  { m: 0.005, E: [0.02094, 0.02030, 0.02025] },
  { m: 0.010, E: [0.02645, 0.02660, 0.02670] },
  { m: 0.015, E: [0.03226, 0.03216, 0.03212] },
  { m: 0.020, E: [0.03526, 0.03515, 0.03505] },
  { m: 0.050, E: [0.04060, 0.04060, 0.04060] },
  { m: 0.080, E: [0.04600, 0.04593, 0.04587] },
  { m: 0.100, E: [0.04730, 0.04740, 0.04735] },
];

// 处理每个浓度点
const processed = rawData.map(d => {
  const E_avg = d.E.reduce((a, b) => a + b, 0) / d.E.length;
  const abs_devs = d.E.map(ei => Math.abs(ei - E_avg));
  const sum_abs_dev = abs_devs.reduce((a, b) => a + b, 0);
  const d_pct = sum_abs_dev / (d.E.length * E_avg) * 100; // 相对平均偏差%
  
  // φ(Cu²⁺/Cu, exp) = φ(甘汞) + E
  const phi_Cu = phi_calomel_t + E_avg;
  
  return {
    m: d.m,
    E_values: d.E,
    E_avg: +E_avg.toFixed(6),
    d_pct: +d_pct.toFixed(2),
    phi_Cu_exp: +phi_Cu.toFixed(5),
  };
});

// ============================================================
// 5. Nernst 外推：φ - (RT/2F)·ln(m) vs √m → 截距 = φ°
// ============================================================
const nernstPoints = processed.map(p => {
  const y = p.phi_Cu_exp - RT_nF * Math.log(p.m); // φ - RT/2F·ln(m)
  const x = Math.sqrt(p.m);                        // √m
  return { x: +x.toFixed(5), y: +y.toFixed(6), m: p.m };
});

const fit_nernst = polyfit(
  nernstPoints.map(p => p.x),
  nernstPoints.map(p => p.y),
  1 // 线性回归
);

const phi0_extrap = fit_nernst.eval(0); // 截距 = φ°(外推)

// 为每个点计算回归线上的 y 值
nernstPoints.forEach(p => {
  p.y_fit = +fit_nernst.eval(p.x).toFixed(6);
});

// ============================================================
// 6. 离子平均活度系数 γ± 三种方法
// ============================================================

// 6.1 Debye-Hückel 参数 A, B 在 27°C
// A 的温度依赖：A ∝ 1/(εT)^(3/2)·ρ^(1/2)
// 标准值: A(25°C) = 0.509 kg^(1/2)·mol^(-1/2)
//          B(25°C) = 0.328×10^8 cm^(-1)·mol^(-1/2)·L^(1/2)
// 使用线性插值近似
const A_25 = 0.509;
const A_30 = 0.5161;
const A_t = A_25 + (A_30 - A_25) * (T_exp20 - 25) / 5; // A(27°C)

const B_25 = 0.328e8; // cm⁻¹·mol⁻¹/²·L¹/² (近似)
const B_t = B_25 * (1 + 0.002 * (T_exp20 - 25)); // 微小温度修正

const ion_size_a = 4.0e-8; // cm (CuSO₄ 离子大小参数)
const z_plus = 2, z_minus = -2;
const z_product = Math.abs(z_plus * z_minus); // = 4

// 6.2 对每个浓度计算 γ±
processed.forEach(p => {
  const m = p.m;
  
  // exp1: 使用 φ°(ref, 27°C) = phi0_Cu_t
  // φ = φ° + RT/(2F)·ln(m·γ±)
  // ln(γ±) = (φ - φ°)·2F/RT - ln(m)
  const ln_gamma_exp1 = (p.phi_Cu_exp - phi0_Cu_t) * 2 * F / (R * T_K) - Math.log(m);
  p.gamma_exp1 = +Math.exp(ln_gamma_exp1).toFixed(4);
  
  // exp2: 使用外推 φ°
  const ln_gamma_exp2 = (p.phi_Cu_exp - phi0_extrap) * 2 * F / (R * T_K) - Math.log(m);
  p.gamma_exp2 = +Math.exp(ln_gamma_exp2).toFixed(4);
  
  // calc: Debye-Hückel 极限公式 lg(γ±) = -A·|z+z-|·√I
  // CuSO₄: I = 4m, √I = 2√m
  const sqrt_I = 2 * Math.sqrt(m);
  const lg_gamma_limiting = -A_t * z_product * sqrt_I;
  p.gamma_calc_limiting = +Math.pow(10, lg_gamma_limiting).toFixed(4);
  
  // calc: Debye-Hückel 扩展公式 lg(γ±) = -A·|z+z-|·√I / (1 + B·a·√I)
  const denominator = 1 + B_t * ion_size_a * sqrt_I;
  const lg_gamma_extended = -A_t * z_product * sqrt_I / denominator;
  p.gamma_calc_extended = +Math.pow(10, lg_gamma_extended).toFixed(4);
  
  // 文献值 γ±(ref, 25°C) for CuSO₄
  const ref_gamma = {
    0.005: 0.53, 0.010: 0.41, 0.015: 0.34, 0.020: 0.31,
    0.050: 0.21, 0.080: 0.16, 0.100: 0.16
  };
  p.gamma_ref_25 = ref_gamma[m] || null;
});

// ============================================================
// 7. 对比分析：用各种 γ± 回算 φ 和 E
// ============================================================
processed.forEach(p => {
  // 用 γ±(exp1) 回算 φ
  p.phi_calc_exp1 = +(phi0_Cu_t + RT_nF * Math.log(p.m * p.gamma_exp1)).toFixed(5);
  // 用 γ±(calc_extended) 回算 φ (用 ref φ°)
  p.phi_calc_dh = +(phi0_Cu_t + RT_nF * Math.log(p.m * p.gamma_calc_extended)).toFixed(5);
  // 用 γ±(ref) 回算 φ (用 ref φ°)
  if (p.gamma_ref_25) {
    p.phi_calc_ref = +(phi0_Cu_t + RT_nF * Math.log(p.m * p.gamma_ref_25)).toFixed(5);
  }
  // 回算 E
  p.E_calc_exp1 = +(p.phi_calc_exp1 - phi_calomel_t).toFixed(6);
  p.E_calc_dh = +(p.phi_calc_dh - phi_calomel_t).toFixed(6);
  if (p.gamma_ref_25) {
    p.E_calc_ref = +(p.phi_calc_ref - phi_calomel_t).toFixed(6);
  }
});

// ============================================================
// 8. 输出
// ============================================================
const output = {
  experiment: '实验20：电化学-电动势测定',
  temperature: T_exp20,
  constants: {
    R, F, n, T_K,
    RT_nF: +RT_nF.toFixed(6),
    phi_calomel_25,
    phi_calomel_t: +phi_calomel_t.toFixed(4),
    phi0_Cu_25,
    phi0_Cu_t: +phi0_Cu_t.toFixed(3),
  },
  debye_huckel_params: {
    A_25, A_t: +A_t.toFixed(4),
    B_25, B_t: +B_t.toExponential(3),
    ion_size_a_cm: ion_size_a,
    z_product,
  },
  data: processed,
  nernst_extrapolation: {
    points: nernstPoints,
    fit_slope: +fit_nernst.coeffs[1].toFixed(6),
    fit_intercept: +fit_nernst.coeffs[0].toFixed(5),
    r2: +fit_nernst.r2.toFixed(6),
    phi0_extrap: +phi0_extrap.toFixed(4),
    phi0_ref: +phi0_Cu_t.toFixed(4),
  },
};

const outPath = path.join(__dirname, 'exp20_data.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');
console.log('exp20_data.json written\n');

console.log('=== 电极电势 ===');
console.log(`φ(甘汞, ${T_exp20}°C) = ${output.constants.phi_calomel_t} V`);
console.log(`φ°(Cu²⁺/Cu, ${T_exp20}°C) = ${output.constants.phi0_Cu_t} V`);
console.log(`RT/(2F) = ${output.constants.RT_nF} V`);

console.log('\n=== EMF 数据 ===');
console.log('m(mol/kg)  E_avg(V)    d(%)   φ_Cu(V)');
processed.forEach(p => {
  console.log(`${p.m.toFixed(3).padEnd(10)} ${p.E_avg.toFixed(5).padEnd(10)} ${String(p.d_pct).padEnd(6)} ${p.phi_Cu_exp.toFixed(5)}`);
});

console.log('\n=== Nernst 外推 ===');
console.log(`y = ${output.nernst_extrapolation.fit_intercept} + ${output.nernst_extrapolation.fit_slope}·√m`);
console.log(`R² = ${output.nernst_extrapolation.r2}`);
console.log(`φ°(外推) = ${output.nernst_extrapolation.phi0_extrap} V`);
console.log(`φ°(参考) = ${output.nernst_extrapolation.phi0_ref} V`);

console.log('\n=== 活度系数 γ± ===');
console.log('m        exp1    exp2    DH-lim  DH-ext  ref(25°C)');
processed.forEach(p => {
  console.log(`${String(p.m).padEnd(8)} ${String(p.gamma_exp1).padEnd(7)} ${String(p.gamma_exp2).padEnd(7)} ${String(p.gamma_calc_limiting).padEnd(7)} ${String(p.gamma_calc_extended).padEnd(7)} ${p.gamma_ref_25}`);
});
