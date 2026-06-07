/**
 * process_exp7.js — 实验7：三组分液-液相图 数据处理
 * 
 * 功能：
 * 1. 密度-温度拟合 → 29.1°C 各组分密度
 * 2. 氯苯溶解度-温度拟合 → 29.1°C 饱和氯苯质量%
 * 3. 体积→质量转换（验证 Excel 已有计算）
 * 4. 联结线杠杆规则计算
 * 5. 输出 exp7_data.json
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// 1. 最小二乘多项式拟合
// ============================================================
function polyfit(x, y, degree) {
  const n = x.length;
  const m = degree + 1;
  
  // Build normal equations: A^T A c = A^T y
  // A[i][j] = x[i]^j
  const ATA = Array.from({ length: m }, () => Array(m).fill(0));
  const ATy = Array(m).fill(0);
  
  for (let i = 0; i < n; i++) {
    let xi_pow = 1;
    const row = [];
    for (let j = 0; j < m; j++) {
      row.push(xi_pow);
      xi_pow *= x[i];
    }
    for (let j = 0; j < m; j++) {
      ATy[j] += row[j] * y[i];
      for (let k = 0; k < m; k++) {
        ATA[j][k] += row[j] * row[k];
      }
    }
  }
  
  // Gaussian elimination
  const aug = ATA.map((row, i) => [...row, ATy[i]]);
  for (let col = 0; col < m; col++) {
    let maxRow = col;
    for (let row = col + 1; row < m; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];
    
    const pivot = aug[col][col];
    for (let j = col; j <= m; j++) aug[col][j] /= pivot;
    
    for (let row = 0; row < m; row++) {
      if (row !== col) {
        const factor = aug[row][col];
        for (let j = col; j <= m; j++) aug[row][j] -= factor * aug[col][j];
      }
    }
  }
  
  const coeffs = aug.map(row => row[m]);
  
  function evalPoly(t) {
    let result = 0;
    let tp = 1;
    for (let i = 0; i < coeffs.length; i++) {
      result += coeffs[i] * tp;
      tp *= t;
    }
    return result;
  }
  
  // R²
  const yMean = y.reduce((a, b) => a + b, 0) / n;
  const ssRes = y.reduce((sum, yi, i) => sum + (yi - evalPoly(x[i])) ** 2, 0);
  const ssTot = y.reduce((sum, yi) => sum + (yi - yMean) ** 2, 0);
  const r2 = 1 - ssRes / ssTot;
  
  return { coeffs, eval: evalPoly, r2, formula: coeffs.map((c, i) => `${c.toFixed(6)}${i > 0 ? `·T^${i}` : ''}`).join(' + ') };
}

// ============================================================
// 2. 密度数据（表7-1）
// ============================================================
const T_density = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const rho_chlorobenzene = [1.127, 1.116, 1.106, 1.096, 1.085, 1.074, 1.064, 1.053, 1.042, 1.030, 1.019];
const rho_ethanol = [0.8121, 0.8014, 0.7905, 0.7793, 0.7680, 0.7564, 0.7446, 0.7324, 0.7200, 0.7073, 0.6942];
const rho_water = [0.999843, 0.999702, 0.998207, 0.995650, 0.992220, 0.988040, 0.983200, 0.977760, 0.971790, 0.965310, null]; // null for 100°C

// Filter out nulls for water
const T_water = T_density.filter((_, i) => rho_water[i] !== null);
const rho_water_valid = rho_water.filter(v => v !== null);

// Fit: chlorobenzene (linear), ethanol (linear), water (quadratic)
const fit_cb = polyfit(T_density, rho_chlorobenzene, 1);
const fit_et = polyfit(T_density, rho_ethanol, 1);
const fit_wa = polyfit(T_water, rho_water_valid, 2);

const T_exp7 = 29.1; // °C

const density = {
  chlorobenzene: { value: fit_cb.eval(T_exp7), fit: fit_cb },
  ethanol: { value: fit_et.eval(T_exp7), fit: fit_et },
  water: { value: fit_wa.eval(T_exp7), fit: fit_wa },
};

// Verify at 23°C
const T_verify = 23;
const verify = {
  chlorobenzene: { calc: fit_cb.eval(T_verify), ref: 1.104 },
  ethanol: { calc: fit_et.eval(T_verify), ref: 0.7863 },
  water: { calc: fit_wa.eval(T_verify), ref: 0.997659 },
};

// ============================================================
// 3. 氯苯溶解度数据（表7-2）
// ============================================================
const T_sol = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90];
const w_sol = [0.452, 0.450, 0.464, 0.493, 0.536, 0.596, 0.672, 0.765, 0.874, 1.001, 1.145, 1.307, 1.487, 1.684, 1.900, 2.389];

// Exponential or polynomial fit - try quadratic
const fit_sol = polyfit(T_sol, w_sol, 2);
const sol_291 = fit_sol.eval(T_exp7);
const sol_23 = fit_sol.eval(23); // verify: should be ~0.489%

// ============================================================
// 4. 从 Excel 已算数据提取（验证并整理）
// ============================================================
// 这些是 Excel 中预计算的值，学生的密度用的是：
// ρ_cb = 4.38236/4.00000 = 1.09559, ρ_et = 0.77908, ρ_wa = 0.995558

// 右半支 (氯苯固定 4.00 mL)
const rightBranch = [
  { seq: 1,  v_cb: 4.00, v_et: 0.40, v_wa: 0.02 },
  { seq: 2,  v_cb: 4.00, v_et: 1.00, v_wa: 0.04 },
  { seq: 3,  v_cb: 4.00, v_et: 2.00, v_wa: 0.20 },
  { seq: 4,  v_cb: 4.00, v_et: 3.00, v_wa: 0.40 },
  { seq: 5,  v_cb: 4.00, v_et: 5.00, v_wa: 0.96 },
  { seq: 6,  v_cb: 4.00, v_et: 7.00, v_wa: 1.61 },
  { seq: 7,  v_cb: 4.00, v_et: 9.00, v_wa: 2.57 },
];

// 左半支 (氯苯固定 0.40 mL)
const leftBranch = [
  { seq: 8,  v_cb: 0.40, v_et: 1.00, v_wa: 0.29 },
  { seq: 9,  v_cb: 0.40, v_et: 2.00, v_wa: 0.82 },
  { seq: 10, v_cb: 0.40, v_et: 3.00, v_wa: 1.58 },
  { seq: 11, v_cb: 0.40, v_et: 6.00, v_wa: 5.01 },
  { seq: 12, v_cb: 0.40, v_et: 9.00, v_wa: 9.35 },
];

// 物系点 p
const pointP = { v_cb: 4.00, v_et: 2.00, v_wa: 1.00 };

// Excel 中使用的密度
const rho_used = {
  chlorobenzene: 4.38236 / 4.00, // 1.09559
  ethanol: 0.77908,
  water: 0.995558,
};

// 计算质量和百分比的函数
function calcMass(v_cb, v_et, v_wa) {
  const m_cb = v_cb * rho_used.chlorobenzene;
  const m_et = v_et * rho_used.ethanol;
  const m_wa = v_wa * rho_used.water;
  const m_total = m_cb + m_et + m_wa;
  return {
    m_cb: +m_cb.toFixed(5),
    m_et: +m_et.toFixed(5),
    m_wa: +m_wa.toFixed(5),
    m_total: +m_total.toFixed(5),
    w_cb: +(m_cb / m_total * 100),
    w_et: +(m_et / m_total * 100),
    w_wa: +(m_wa / m_total * 100),
  };
}

// 为所有数据点计算
const allPoints = [
  ...rightBranch.map(d => ({ ...d, branch: 'right', ...calcMass(d.v_cb, d.v_et, d.v_wa) })),
  ...leftBranch.map(d => ({ ...d, branch: 'left', ...calcMass(d.v_cb, d.v_et, d.v_wa) })),
];

const pPointData = { ...pointP, ...calcMass(pointP.v_cb, pointP.v_et, pointP.v_wa) };

// ============================================================
// 5. 联结线计算
// ============================================================
const tieLine = {
  emptyBottle: 56.5688,           // 空瓶质量/g
  bottleWaterLayer: 58.1531,      // 空瓶+水层/g
  bottleMixture: 60.2302,         // 空瓶+混合物/g
};

tieLine.m_a_prime = +(tieLine.bottleWaterLayer - tieLine.emptyBottle).toFixed(4); // 部分水层质量
tieLine.m_f = +(tieLine.bottleMixture - tieLine.emptyBottle).toFixed(4);           // 混合液质量
tieLine.m_e = +(tieLine.m_f - tieLine.m_a_prime).toFixed(4);                       // 50%氯苯-乙醇溶液质量
tieLine.ratio = +(tieLine.m_a_prime / tieLine.m_e).toFixed(4);                     // ef/af = m_a'/m_e

// e 点组成 (50%氯苯-乙醇)
const pointE = { w_cb: 50, w_et: 50, w_wa: 0 };

// ============================================================
// 6. 输出
// ============================================================
const output = {
  experiment: '实验7：部分互溶三组分液-液相图的测绘',
  temperature: T_exp7,
  density: {
    chlorobenzene: { value: +density.chlorobenzene.value.toFixed(5), formula: density.chlorobenzene.fit.formula, r2: +density.chlorobenzene.fit.r2.toFixed(6), coeffs: density.chlorobenzene.fit.coeffs },
    ethanol:       { value: +density.ethanol.value.toFixed(5),        formula: density.ethanol.fit.formula,        r2: +density.ethanol.fit.r2.toFixed(6),        coeffs: density.ethanol.fit.coeffs },
    water:         { value: +density.water.value.toFixed(6),          formula: density.water.fit.formula,          r2: +density.water.fit.r2.toFixed(6),          coeffs: density.water.fit.coeffs },
  },
  density_verify_23C: {
    chlorobenzene: { calc: +verify.chlorobenzene.calc.toFixed(4), ref: verify.chlorobenzene.ref },
    ethanol:       { calc: +verify.ethanol.calc.toFixed(4),        ref: verify.ethanol.ref },
    water:         { calc: +verify.water.calc.toFixed(6),          ref: verify.water.ref },
  },
  solubility: {
    formula: fit_sol.formula,
    r2: +fit_sol.r2.toFixed(6),
    at_23C: { calc: +sol_23.toFixed(4), ref: 0.489 },
    at_291C: +sol_291.toFixed(3),
  },
  rho_used_for_mass: rho_used,
  rightBranch: allPoints.filter(p => p.branch === 'right'),
  leftBranch: allPoints.filter(p => p.branch === 'left'),
  pointP: pPointData,
  pointE,
  tieLine,
};

const outPath = path.join(__dirname, 'exp7_data.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');
console.log('exp7_data.json written');
console.log('\n=== 密度拟合结果 ===');
console.log(`氯苯 ρ(${T_exp7}°C) = ${output.density.chlorobenzene.value} g/mL (R²=${output.density.chlorobenzene.r2})`);
console.log(`乙醇 ρ(${T_exp7}°C) = ${output.density.ethanol.value} g/mL (R²=${output.density.ethanol.r2})`);
console.log(`水   ρ(${T_exp7}°C) = ${output.density.water.value} g/mL (R²=${output.density.water.r2})`);
console.log('\n=== 23°C 验证 ===');
console.log(`氯苯: 计算 ${output.density_verify_23C.chlorobenzene.calc} vs 参考 ${output.density_verify_23C.chlorobenzene.ref}`);
console.log(`乙醇: 计算 ${output.density_verify_23C.ethanol.calc} vs 参考 ${output.density_verify_23C.ethanol.ref}`);
console.log(`水:   计算 ${output.density_verify_23C.water.calc} vs 参考 ${output.density_verify_23C.water.ref}`);
console.log('\n=== 氯苯溶解度 ===');
console.log(`29.1°C: ${output.solubility.at_291C}% , 23°C验证: ${output.solubility.at_23C.calc}% vs ${output.solubility.at_23C.ref}%`);
console.log('\n=== 联结线 ===');
console.log(`m_a' = ${tieLine.m_a_prime} g, m_e = ${tieLine.m_e} g, ef/af = ${tieLine.ratio}`);
