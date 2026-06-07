/**
 * chart_images.js — 使用 @napi-rs/canvas 生成图表 PNG
 * 
 * 输出函数返回 PNG Buffer，供 generate_docx.js 嵌入 Word
 */

const { createCanvas } = require('@napi-rs/canvas');

// ============================================================
// 三元相图
// ============================================================
function drawTernaryDiagram(exp7Data) {
  const W = 600, H = 560;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  
  // 白色背景
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  
  const side = 420;
  const triH = side * Math.sqrt(3) / 2;
  const ox = 80, oy = H - 60; // 左下原点
  
  // 三元坐标 → 像素
  function tp(wCb, wEt, wWa) {
    const pCb = wCb / 100;
    const pEt = wEt / 100;
    return {
      x: ox + pCb * side + pEt * side / 2,
      y: oy - pEt * triH,
    };
  }
  
  // 网格线 (25%)
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 0.5;
  for (let g = 25; g < 100; g += 25) {
    // 平行底边
    const l1 = tp(0, g, 100 - g), r1 = tp(100 - g, g, 0);
    ctx.beginPath(); ctx.moveTo(l1.x, l1.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    // 平行右边
    const b2 = tp(g, 0, 100 - g), t2 = tp(g, 100 - g, 0);
    ctx.beginPath(); ctx.moveTo(b2.x, b2.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
    // 平行左边
    const b3 = tp(0, 100 - g, g), t3 = tp(100 - g, 0, g);
    ctx.beginPath(); ctx.moveTo(b3.x, b3.y); ctx.lineTo(t3.x, t3.y); ctx.stroke();
  }
  
  // 三角形边框
  const vH2O = tp(0, 0, 100);
  const vCB = tp(100, 0, 0);
  const vEt = tp(0, 100, 0);
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(vH2O.x, vH2O.y);
  ctx.lineTo(vCB.x, vCB.y);
  ctx.lineTo(vEt.x, vEt.y);
  ctx.closePath();
  ctx.stroke();
  
  // 顶点标签
  ctx.fillStyle = '#000000';
  ctx.font = '13px SimHei, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H₂O (水)', vH2O.x - 30, vH2O.y + 18);
  ctx.textAlign = 'left';
  ctx.fillText('C₆H₅Cl (氯苯)', vCB.x + 5, vCB.y + 5);
  ctx.textAlign = 'center';
  ctx.fillText('C₂H₅OH (乙醇)', vEt.x, vEt.y - 15);
  
  // 溶解度曲线
  const allPoints = [...exp7Data.rightBranch, ...exp7Data.leftBranch];
  allPoints.sort((a, b) => a.w_cb - b.w_cb);
  
  if (allPoints.length > 0) {
    ctx.strokeStyle = '#2d9ba8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const p0 = tp(allPoints[0].w_cb, allPoints[0].w_et, allPoints[0].w_wa);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < allPoints.length; i++) {
      const pi = tp(allPoints[i].w_cb, allPoints[i].w_et, allPoints[i].w_wa);
      ctx.lineTo(pi.x, pi.y);
    }
    ctx.stroke();
  }
  
  // 数据点
  allPoints.forEach(p => {
    const pt = tp(p.w_cb, p.w_et, p.w_wa);
    ctx.fillStyle = '#2d9ba8';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });
  
  // p 点
  const pp = exp7Data.pointP;
  const ppt = tp(pp.w_cb, pp.w_et, pp.w_wa);
  ctx.fillStyle = '#e87850';
  ctx.beginPath();
  ctx.arc(ppt.x, ppt.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e87850';
  ctx.font = 'bold 12px SimHei, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('p', ppt.x + 7, ppt.y + 4);
  
  // e 点
  const pet = tp(50, 50, 0);
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(pet.x, pet.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.fillText('e', pet.x + 7, pet.y + 4);
  
  // 联结线说明
  ctx.fillStyle = '#555';
  ctx.font = '11px SimHei, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ef/af = mₐ' / mₑ = ${exp7Data.tieLine.ratio}`, ox, oy + 25);
  
  // 标题
  ctx.fillStyle = '#000';
  ctx.font = 'bold 14px SimHei, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('氯苯-乙醇-水 三组分液-液相图', ox + side / 2, 30);
  ctx.font = '11px SimHei, sans-serif';
  ctx.fillText(`T = ${exp7Data.temperature}°C`, ox + side / 2, 48);
  
  return canvas.toBuffer('image/png');
}

// ============================================================
// Nernst 外推图
// ============================================================
function drawNernstPlot(exp20Data) {
  const W = 600, H = 420;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  
  const { nernst_extrapolation: ne, constants } = exp20Data;
  const points = ne.points;
  
  // 轴范围
  const xMin = 0, xMax = Math.max(...points.map(p => p.x)) * 1.1;
  const yVals = [...points.map(p => p.y), ...points.map(p => p.y_fit)];
  let yMin = Math.min(...yVals), yMax = Math.max(...yVals);
  const pad = (yMax - yMin) * 0.12;
  yMin -= pad; yMax += pad;
  
  const mx = 90, my = 50, pw = 440, ph = 300; // 绘图区域
  
  function toX(x) { return mx + (x - xMin) / (xMax - xMin) * pw; }
  function toY(y) { return my + ph - (y - yMin) / (yMax - yMin) * ph; }
  
  // 网格
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 1; i += 0.1) {
    const gx = toX(i * xMax);
    ctx.beginPath(); ctx.moveTo(gx, my); ctx.lineTo(gx, my + ph); ctx.stroke();
  }
  
  // 坐标轴
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(toX(0), my); ctx.lineTo(toX(0), my + ph); ctx.stroke(); // Y轴
  ctx.beginPath();
  ctx.moveTo(mx, toY(0)); ctx.lineTo(mx + pw, toY(0)); ctx.stroke();   // X轴
  
  // 刻度标签
  ctx.fillStyle = '#333';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  for (let x = 0; x <= xMax; x += 0.05) {
    const px = toX(x);
    ctx.fillText(x.toFixed(2), px, toY(0) + 14);
  }
  ctx.textAlign = 'right';
  const yStep = 0.005;
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
    ctx.fillText(y.toFixed(4), mx - 6, toY(y) + 3);
  }
  
  // 回归线
  ctx.strokeStyle = '#e87850';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(toX(xMin), toY(ne.fit_intercept + ne.fit_slope * xMin));
  ctx.lineTo(toX(xMax), toY(ne.fit_intercept + ne.fit_slope * xMax));
  ctx.stroke();
  
  // 数据点
  points.forEach(p => {
    ctx.fillStyle = '#2d9ba8';
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.y), 4, 0, Math.PI * 2);
    ctx.fill();
  });
  
  // φ° 标记
  const phi0x = toX(0), phi0y = toY(ne.fit_intercept);
  ctx.fillStyle = '#e87850';
  ctx.beginPath();
  ctx.arc(phi0x, phi0y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e87850';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`φ° = ${ne.phi0_extrap.toFixed(4)} V`, phi0x + 10, phi0y - 8);
  ctx.fillStyle = '#666';
  ctx.font = '10px sans-serif';
  ctx.fillText(`R² = ${ne.r2.toFixed(4)}`, phi0x + 10, phi0y + 8);
  
  // 图例
  const lx = mx + pw - 140, ly = my + 5;
  ctx.fillStyle = '#2d9ba8';
  ctx.beginPath(); ctx.arc(lx + 5, ly + 5, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#333'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('实验数据', lx + 14, ly + 9);
  ctx.strokeStyle = '#e87850'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(lx, ly + 22); ctx.lineTo(lx + 12, ly + 22); ctx.stroke();
  ctx.fillStyle = '#333';
  ctx.fillText('线性回归', lx + 14, ly + 26);
  
  // 轴标签
  ctx.fillStyle = '#000';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('√(m / mol·kg⁻¹)', mx + pw / 2, my + ph + 35);
  ctx.save();
  ctx.translate(mx - 55, my + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('φ − RT/(2F)·ln(m/m°) / V', 0, 0);
  ctx.restore();
  
  // 标题
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Nernst 外推求 φ°(Cu²⁺/Cu)', mx + pw / 2, my - 25);
  ctx.font = '10px sans-serif';
  ctx.fillText(`T = ${exp20Data.temperature}°C    φ°(ref) = ${constants.phi0_Cu_t} V`, mx + pw / 2, my - 10);
  
  return canvas.toBuffer('image/png');
}

// ============================================================
// 密度-温度图（三合一）
// ============================================================
function drawDensityPlot(exp7Data) {
  const W = 600, H = 360;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  
  const mx = 70, my = 35, pw = 480, ph = 280;
  
  // 氯苯 Y 轴 (右) → 1.01 ~ 1.13
  // 乙醇/水 Y 轴 (左) → 0.69 ~ 1.01
  const cbMin = 1.015, cbMax = 1.13;
  const ewMin = 0.69, ewMax = 1.005;
  
  function toX(t) { return mx + (t / 100) * pw; }
  function toYCb(r) { return my + ph - ((r - cbMin) / (cbMax - cbMin)) * ph; }
  function toYEw(r) { return my + ph - ((r - ewMin) / (ewMax - ewMin)) * ph; }
  
  // 网格
  ctx.strokeStyle = '#f0f0f0'; ctx.lineWidth = 0.5;
  for (let t = 0; t <= 100; t += 20) {
    ctx.beginPath(); ctx.moveTo(toX(t), my); ctx.lineTo(toX(t), my + ph); ctx.stroke();
  }
  
  // 框
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, pw, ph);
  
  // 轴标签
  ctx.fillStyle = '#333'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
  for (let t = 0; t <= 100; t += 20) ctx.fillText(t + '', toX(t), my + ph + 16);
  ctx.fillText('T / °C', mx + pw / 2, my + ph + 30);
  
  // 左侧 Y (乙醇/水)
  ctx.textAlign = 'right';
  for (let v = 0.70; v <= 1.00; v += 0.05) {
    ctx.fillText(v.toFixed(2), mx - 5, toYEw(v) + 3);
  }
  // 右侧 Y (氯苯)
  ctx.textAlign = 'left';
  for (let v = 1.02; v <= 1.13; v += 0.02) {
    ctx.fillText(v.toFixed(2), mx + pw + 5, toYCb(v) + 3);
  }
  
  ctx.save();
  ctx.translate(mx - 45, my + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('ρ / g·mL⁻¹', 0, 0);
  ctx.restore();
  
  // 曲线
  // 从 coeffs 重建 eval
  function makeEval(coeffs) {
    return (t) => { let v = 0, tp = 1; for (let i = 0; i < coeffs.length; i++) { v += coeffs[i] * tp; tp *= t; } return v; };
  }
  
  const density = exp7Data.density;
  const colors = { chlorobenzene: '#2d9ba8', ethanol: '#e87850', water: '#5a8f3c' };
  const labels = { chlorobenzene: '氯苯 (右轴)', ethanol: '乙醇 (左轴)', water: '水 (左轴)' };
  const yFns = { chlorobenzene: toYCb, ethanol: toYEw, water: toYEw };
  const fits = {
    chlorobenzene: { eval: makeEval(density.chlorobenzene.coeffs) },
    ethanol: { eval: makeEval(density.ethanol.coeffs) },
    water: { eval: makeEval(density.water.coeffs) },
  };
  
  Object.entries(fits).forEach(([key, fit]) => {
    const color = colors[key];
    const yFn = yFns[key];
    
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let first = true;
    for (let t = 0; t <= 100; t += 1) {
      const rho = key === 'chlorobenzene' ? fit.eval(t) :
                  key === 'ethanol' ? fit.eval(t) :
                  fit.eval(t);
      if (first) { ctx.moveTo(toX(t), yFn(rho)); first = false; }
      else ctx.lineTo(toX(t), yFn(rho));
    }
    ctx.stroke();
    
    // 数据点
    [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].forEach(t => {
      const rho = key === 'chlorobenzene' ? fit.eval(t) :
                  key === 'ethanol' ? fit.eval(t) :
                  fit.eval(t);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(toX(t), yFn(rho), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // 标签
    ctx.fillStyle = color;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    const lt = key === 'chlorobenzene' ? 10 : key === 'ethanol' ? 35 : 60;
    const lrho = key === 'chlorobenzene' ? fit.eval(lt) :
                 key === 'ethanol' ? fit.eval(lt) :
                 fit.eval(lt);
    ctx.fillText(labels[key], toX(lt) + 5, yFn(lrho) - 5);
  });
  
  // 标题
  ctx.fillStyle = '#000';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('各组分密度-温度关系图', mx + pw / 2, my - 12);
  
  return canvas.toBuffer('image/png');
}

module.exports = { drawTernaryDiagram, drawNernstPlot, drawDensityPlot };
