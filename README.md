# 实验报告 Word 自动生成

根据老师下发的实验报告册模板（PDF）和用户实验数据（Excel），自动生成格式规范的 Word (.docx) 实验报告。

## 包含实验
- **实验7**：部分互溶三组分液-液相图的测绘（氯苯-乙醇-水，29.1°C）
- **实验20**：电化学-电动势测定（Cu²⁺/Cu vs 甘汞电极，27°C）

## 项目结构
```
7_20/                            ← 实验7+20 项目文件
├── 实验7和20_实验报告.docx       ← 最终输出（Word格式）
├── process_exp7.js / process_exp20.js  ← 数据处理
├── chart_images.js              ← 图表渲染（Canvas → PNG）
├── generate_docx.js             ← Word 排版生成
└── exp7_data.json / exp20_data.json
```

## 使用方法
```bash
cd 2026-06-07-lab-report && npm install
cd 7_20
node process_exp7.js    # 实验7数据处理
node process_exp20.js   # 实验20数据处理
node generate_docx.js   # 生成 Word 文档
```

## 输出
`7_20/实验7和20_实验报告.docx`（~90KB，Word格式）
