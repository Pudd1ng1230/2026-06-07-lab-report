/**
 * charts.js — 图表绘制模块
 * 在 PDFKit document 上直接绘制矢量图
 * 
 * 导出函数：
 * - drawTernaryDiagram(doc, exp7Data, opts)
 * - drawNernstPlot(doc, exp20Data, opts)
 */

// ============================================================
// 三元相图 (Ternary Phase Diagram)
// ============================================================

/**
 * 在 PDFKit doc 上绘制三角相图
 * 
 * 三角形坐标系:
 *       乙醇 (top)
 *        /\
 *       /  \
 *      /    \
 * 水 /______\ 氯苯
 * (左下)    (右下)
 * 
 * 坐标转换: 三元坐标 (w_cb, w_et, w_wa) 三者和=100
 * → 画布坐标 (px, py)
 */
function ternaryToPixel(w_cb, w_et, w_wa, x0, y0, side) {
  // 等边三角形：高 = side * √3/2
  const h = side * Math.sqrt(3) / 2;
  // 左下角 (水=100%): (x0, y0+h)
  // 右下角 (氯苯=100%): (x0+side, y0+h)
  // 上顶点 (乙醇=100%): (x0+side/2, y0)
  
  // 按三元比例插值
  const p_cb = w_cb / 100;
  const p_et = w_et / 100;
  const p_wa = w_wa / 100;
  
  // 从下边（水-氯苯线）向上（乙醇顶点）
  // x = x0 + side * p_cb + side * p_wa * 0.5  // 水在左边，氯苯在右边
  // Actually the grid: X coordinate is based on chlorobenzene + water*0.5 (since water is left, chlorobenzene is right)
  const x = x0 + side * (1 - p_wa) * (p_cb / (p_cb + p_et || 1)) + side * p_wa * 0.5;
  
  // Simpler approach: use barycentric coordinates
  // Vertex positions:
  // Water (0,0,100): (x0, y0+h)
  // Chlorobenzene (100,0,0): (x0+side, y0+h)
  // Ethanol (0,100,0): (x0+side/2, y0)
  const px = x0 + p_cb * side + p_et * side / 2;
  const py = y0 + h - p_cb * 0 - p_et * h; // p_cb doesn't change y, p_et moves up
  // py = y0 + h * (1 - p_et) = y0 + h * (p_cb + p_wa)
  
  return { x: px, y: y0 + h * (1 - p_et) };
}

function drawTernaryDiagram(doc, exp7Data, opts = {}) {
  const {
    x0 = 50, y0 = 50, side = 400,
    title = '氯苯-乙醇-水 三组分液-液相图',
    fontSize = 9,
  } = opts;
  
  const h = side * Math.sqrt(3) / 2;
  
  // Helper
  function tp(w_cb, w_et, w_wa) {
    const p = ternaryToPixel(w_cb, w_et, w_wa, x0, y0, side);
    return p;
  }
  
  doc.save();
  
  // === 网格线 (每 25%) ===
  doc.lineWidth(0.3);
  doc.strokeColor('#cccccc');
  for (let g = 25; g < 100; g += 25) {
    // 与底边平行的线 (乙醇含量 = g%)
    const left = tp(0, g, 100 - g);
    const right = tp(100 - g, g, 0);
    doc.moveTo(left.x, left.y).lineTo(right.x, right.y).stroke();
    
    // 与右边平行的线 (氯苯含量 = g%)
    const bottom_r = tp(g, 0, 100 - g);
    const top_r = tp(g, 100 - g, 0);
    doc.moveTo(bottom_r.x, bottom_r.y).lineTo(top_r.x, top_r.y).stroke();
    
    // 与左边平行的线 (水含量 = g%)
    const bottom_l = tp(0, 100 - g, g);
    const top_l = tp(100 - g, 0, g);
    doc.moveTo(bottom_l.x, bottom_l.y).lineTo(top_l.x, top_l.y).stroke();
  }
  
  // === 三角形外框 ===
  const v_water = tp(0, 0, 100);
  const v_cb = tp(100, 0, 0);
  const v_et = tp(0, 100, 0);
  
  doc.lineWidth(1.2);
  doc.strokeColor('#333333');
  doc.moveTo(v_water.x, v_water.y)
     .lineTo(v_cb.x, v_cb.y)
     .lineTo(v_et.x, v_et.y)
     .lineTo(v_water.x, v_water.y)
     .stroke();
  
  // === 顶点标签 ===
  doc.fontSize(fontSize + 1);
  doc.fillColor('#000000');
  doc.text('H₂O\n(水)', v_water.x - 35, v_water.y + 5, { align: 'center' });
  doc.text('C₆H₅Cl\n(氯苯)', v_cb.x + 5, v_cb.y + 5, { align: 'left' });
  doc.text('C₂H₅OH\n(乙醇)', v_et.x - 25, v_et.y - 30, { align: 'center' });
  
  // === 溶解度曲线数据点 ===
  const allPoints = [...exp7Data.rightBranch, ...exp7Data.leftBranch];
  
  // Sort by chlorobenzene % for smooth curve
  allPoints.sort((a, b) => a.w_cb - b.w_cb);
  
  // 画连线
  doc.lineWidth(1.5);
  doc.strokeColor('#2d9ba8');
  doc.strokeOpacity(0.8);
  if (allPoints.length > 0) {
    const p0 = tp(allPoints[0].w_cb, allPoints[0].w_et, allPoints[0].w_wa);
    doc.moveTo(p0.x, p0.y);
    for (let i = 1; i < allPoints.length; i++) {
      const pi = tp(allPoints[i].w_cb, allPoints[i].w_et, allPoints[i].w_wa);
      doc.lineTo(pi.x, pi.y);
    }
    doc.stroke();
  }
  doc.strokeOpacity(1);
  
  // 画数据点
  allPoints.forEach(p => {
    const pt = tp(p.w_cb, p.w_et, p.w_wa);
    doc.circle(pt.x, pt.y, 2.5).fillColor('#2d9ba8').fill();
  });
  
  // === 联结线 ===
  // p 点
  const pp = exp7Data.pointP;
  const ppt = tp(pp.w_cb, pp.w_et, pp.w_wa);
  doc.circle(ppt.x, ppt.y, 3.5).fillColor('#e87850').fill();
  doc.fontSize(fontSize - 1).fillColor('#e87850');
  doc.text('p', ppt.x + 5, ppt.y - 10);
  
  // e 点 (50%氯苯-50%乙醇)
  const pet = tp(50, 50, 0);
  doc.circle(pet.x, pet.y, 3).fillColor('#333333').fill();
  doc.fillColor('#333333').text('e', pet.x + 5, pet.y - 10);

  // f 点 — 在水层和 e 点连线上，靠近溶解度曲线
  // ef/af = 0.7627, 且 a, f 在溶解度曲线上
  // 简单起见，我们在图上示意性地放置 f 和 a 点
  // f 在 e-p 延长线附近、溶解度曲线内侧
  // 此处需要精确计算，但作为示意，我们手动近似放置
  
  // 实际上 a, f 点的精确位置需要通过图形方法确定
  // 我们使用一个模拟位置
  // a 点在水层附近（低氯苯，高水），f 点在水层和 e 之间
  
  // 模拟 a 点 — 靠近水端溶解度曲线 (从 exp7 左半支推测)
  // 取左半支中靠近中部的点作为近似
  // 实际需要图形确定，这里做近似
  const fa_note = `ef/af = mₐ'/mₑ = ${exp7Data.tieLine.ratio}`;
  
  doc.fontSize(fontSize - 2).fillColor('#555555');
  doc.text(fa_note, x0, y0 + h + 10);
  
  // === 标题 ===
  doc.fontSize(fontSize + 3).fillColor('#000000');
  doc.text(title, x0 + side / 2, y0 - 25, { align: 'center' });
  
  // 温度标注
  doc.fontSize(fontSize);
  doc.text(`T = ${exp7Data.temperature}°C`, x0 + side / 2, y0 - 12, { align: 'center' });
  
  doc.restore();
  
  return { height: h + 60, y0, side };
}


// ============================================================
// Nernst 外推图 (φ - RT/nF·ln(m) vs √m)
// ============================================================

function drawNernstPlot(doc, exp20Data, opts = {}) {
  const {
    x0 = 80, y0 = 50,
    width = 350, height = 280,
    title = 'Nernst 外推求 φ°(Cu²⁺/Cu)',
    fontSize = 9,
  } = opts;
  
  const { nernst_extrapolation, constants, data } = exp20Data;
  const points = nernst_extrapolation.points;
  
  // 确定轴范围
  const xMin = 0, xMax = Math.max(...points.map(p => p.x)) * 1.1;
  const yVals = [...points.map(p => p.y), ...points.map(p => p.y_fit)];
  let yMin = Math.min(...yVals), yMax = Math.max(...yVals);
  const yPad = (yMax - yMin) * 0.1;
  yMin -= yPad;
  yMax += yPad;
  
  // 转换函数
  function toX(x) { return x0 + (x - xMin) / (xMax - xMin) * width; }
  function toY(y) { return y0 + height - (y - yMin) / (yMax - yMin) * height; }
  
  doc.save();
  
  // === 坐标轴 ===
  doc.lineWidth(0.8);
  doc.strokeColor('#333333');
  
  // Y 轴
  doc.moveTo(toX(0), toY(yMin)).lineTo(toX(0), toY(yMax)).stroke();
  // X 轴
  doc.moveTo(toX(xMin), toY(0)).lineTo(toX(xMax), toY(0)).stroke();
  
  // === 刻度 ===
  doc.fontSize(fontSize - 1);
  doc.fillColor('#333333');
  
  // X 轴刻度 (√m)
  const xStep = 0.05;
  for (let x = 0; x <= xMax; x += xStep) {
    const px = toX(x);
    doc.moveTo(px, toY(0) - 3).lineTo(px, toY(0) + 3).stroke();
    if (x > 0) doc.text(x.toFixed(2), px - 8, toY(0) + 6);
  }
  
  // Y 轴刻度
  const yStep = 0.005;
  const yTickStart = Math.ceil(yMin / yStep) * yStep;
  for (let y = yTickStart; y <= yMax; y += yStep) {
    const py = toY(y);
    doc.moveTo(toX(0) - 3, py).lineTo(toX(0) + 3, py).stroke();
    doc.text(y.toFixed(4), toX(0) - 55, py - 3);
  }
  
  // === 轴标签 ===
  doc.fontSize(fontSize);
  doc.fillColor('#000000');
  doc.text('√(m/mol·kg⁻¹)', x0 + width / 2, toY(0) + 20, { align: 'center' });
  
  doc.save();
  doc.rotate(-90, { origin: [x0 - 60, y0 + height / 2] });
  doc.text('φ - RT/(2F)·ln(m/m°) / V', x0 - 60, y0 + height / 2, { align: 'center' });
  doc.restore();
  
  // === 回归线 ===
  doc.lineWidth(1.2);
  doc.strokeColor('#e87850');
  doc.moveTo(toX(xMin), toY(nernst_extrapolation.fit_intercept + nernst_extrapolation.fit_slope * xMin));
  doc.lineTo(toX(xMax), toY(nernst_extrapolation.fit_intercept + nernst_extrapolation.fit_slope * xMax));
  doc.stroke();
  
  // === 数据点 ===
  points.forEach(p => {
    const px = toX(p.x), py = toY(p.y);
    doc.circle(px, py, 2.5).fillColor('#2d9ba8').fill();
    // 拟合线上的点
    const pyFit = toY(p.y_fit);
    doc.circle(px, pyFit, 1.5).fillColor('#e87850').fill();
  });
  
  // === 图例 ===
  const lx = x0 + width - 130, ly = y0 + 5;
  doc.fontSize(fontSize - 1);
  doc.circle(lx + 3, ly + 3, 2.5).fillColor('#2d9ba8').fill();
  doc.fillColor('#333333').text('实验数据', lx + 10, ly);
  doc.circle(lx + 3, ly + 15, 2.5).fillColor('#e87850').fill();
  doc.text('线性回归', lx + 10, ly + 12);
  
  // === φ° 标注 ===
  const phi0x = toX(0), phi0y = toY(nernst_extrapolation.fit_intercept);
  doc.circle(phi0x, phi0y, 4).fillColor('#e87850').fill();
  doc.fontSize(fontSize);
  doc.fillColor('#e87850');
  doc.text(`φ° = ${nernst_extrapolation.phi0_extrap.toFixed(4)} V`, phi0x + 8, phi0y - 5);
  doc.fillColor('#555555');
  doc.text(`R² = ${nernst_extrapolation.r2.toFixed(4)}`, phi0x + 8, phi0y + 8);
  
  // === 标题 ===
  doc.fontSize(fontSize + 3).fillColor('#000000');
  doc.text(title, x0 + width / 2, y0 - 30, { align: 'center' });
  doc.fontSize(fontSize);
  doc.text(`T = ${exp20Data.temperature}°C   φ°(ref) = ${constants.phi0_Cu_t} V`, x0 + width / 2, y0 - 15, { align: 'center' });
  
  doc.restore();
  
  return { height: height + 60, y0, width };
}


// ============================================================
// 密度-温度拟合图
// ============================================================

function drawDensityPlot(doc, exp7Data, opts = {}) {
  const {
    x0 = 60, y0 = 30,
    width = 450, height = 200,
    title = '各组分密度-温度关系',
    fontSize = 8,
  } = opts;
  
  const density = exp7Data.density;
  const T_range = [0, 110]; // °C
  
  function toX(t) { return x0 + (t - T_range[0]) / (T_range[1] - T_range[0]) * width; }
  
  // 氯苯 ~1.02-1.13, 乙醇 ~0.69-0.81, 水 ~0.96-1.00
  // 需要分开 Y 轴，或做子图
  const rhoMin = 0.68, rhoMax = 1.14;
  function toY(r) { return y0 + height - (r - rhoMin) / (rhoMax - rhoMin) * height; }
  
  doc.save();
  
  // 坐标框
  doc.lineWidth(0.8).strokeColor('#333333');
  doc.rect(x0, y0, width, height).stroke();
  
  // 轴标签
  doc.fontSize(fontSize).fillColor('#000000');
  doc.text('T / °C', x0 + width / 2, y0 + height + 15, { align: 'center' });
  doc.save();
  doc.rotate(-90, { origin: [x0 - 40, y0 + height / 2] });
  doc.text('ρ / g·mL⁻¹', x0 - 40, y0 + height / 2, { align: 'center' });
  doc.restore();
  
  // 数据点（简化：画三条拟合曲线的点）
  const T_pts = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  
  const colors = { chlorobenzene: '#2d9ba8', ethanol: '#e87850', water: '#5a8f3c' };
  const labels = { chlorobenzene: '氯苯', ethanol: '乙醇', water: '水' };
  
  Object.entries(density).forEach(([key, obj]) => {
    const color = colors[key];
    const fit = obj.fit || {};
    
    // 画曲线
    doc.lineWidth(1.0).strokeColor(color);
    doc.moveTo(toX(0), toY(obj.value)); // dummy start
    let first = true;
    for (let t = 0; t <= 100; t += 1) {
      // Need eval function - reconstruct from formula
      if (fit.eval) {
        const rho = fit.eval(t);
        if (first) { doc.moveTo(toX(t), toY(rho)); first = false; }
        else doc.lineTo(toX(t), toY(rho));
      }
    }
    doc.stroke();
    
    // 画数据点
    T_pts.forEach(t => {
      if (fit.eval) {
        doc.circle(toX(t), toY(fit.eval(t)), 1.5).fillColor(color).fill();
      }
    });
    
    // 标签
    doc.fontSize(fontSize).fillColor(color);
    const labelT = key === 'chlorobenzene' ? 15 : key === 'ethanol' ? 40 : 65;
    if (fit.eval) {
      doc.text(labels[key], toX(labelT), toY(fit.eval(labelT)) - 12);
    }
  });
  
  // 标题
  doc.fontSize(fontSize + 2).fillColor('#000000');
  doc.text(title, x0 + width / 2, y0 - 15, { align: 'center' });
  
  doc.restore();
  
  return { height: height + 40 };
}


module.exports = {
  drawTernaryDiagram,
  drawNernstPlot,
  drawDensityPlot,
};
