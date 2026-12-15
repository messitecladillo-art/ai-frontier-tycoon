# 算力纪元：AI 全球智算漫游记（Token & Silicon Pixel RPG）

一款面向大众普及 AI 全栈认知的 **Web 原生 2D 像素开放世界养成 RPG**。

采用 **「表层：零数学门槛应用层开放小镇」 × 「里层：渐进可选 Stanford CS336 A1~A5 真计算原理实验台」** 双层架构，玩家可选择 **「🎓 应届大学毕业生」**（出租屋 ¥3,500 起步）或 **「🚀 AI 创业公司掌舵人」** 开局，漫步三大像素街区、打卡国内外 **14 大前沿 AI 巨头**，做现实应用任务赚取 **现金 ¥ + 算力积分 ⚡**，找皮衣老黄抵扣买显卡、白嫖开源权重、打造扛住 1 元注入攻击的自动化 Agent！

---

## 核心特性

1. **三大像素街区 · 14 大国内外前沿 AI 巨头 · 17 位 `side2` 双向行走像素角色**
   - **个人基地（3 阶段视觉进化）**：城中村出租屋 → 极客算力车库 → 霓虹智算总部（含随身 `agent_bot` 精灵与来访金主）。
   - **西区 · 硅谷算力大道（5 家）**：绿厂算力大厦（NVIDIA · 皮衣老黄显卡直营店）、星门模型大厦（OpenAI · 山姆）、宪章安全书房（Anthropic & MCP · 达里奥）、深思双子塔（Google DeepMind · 德米斯）、羊驼开源广场（Meta/HF · 小扎）。
   - **东区 · 东方智算大道（5 家）**：深度求索鲸鱼坊（DeepSeek · 量化梁总）、通义千问云栈（阿里 Qwen · 千问架构师）、月之暗面咖啡馆（Moonshot Kimi · 月面杨总）、智谱清言研究院（智谱 GLM · 清言教授）、火山豆包梦工厂（字节豆包 · 豆包产品官）。
   - **先锋区 · 超算与多模态大道（4 家）**：巨像超算大棚（xAI · 火箭马老板）、巴黎开源风车坊（Mistral AI · 巴黎亚瑟）、海螺音影梦工坊（MiniMax · 海螺闫总）、阶跃多模态实验室（阶跃星辰 · 阶跃姜博士）。

2. **6 大纯前端真计算原理实验台（完整覆盖 Stanford CS336 A1~A5 + 现代 Agent/MCP）**
   - **Lab 0（推理黑盒台）**：真实 Softmax + Temperature / Top-P 概率轮盘抽奖与 Context Window 记忆截断模拟。
   - **Lab 1（CS336 A1 · Basics）**：真实无损 BPE 切词拼图（含 `strawberry` 拆词揭秘）+ 纯 TypeScript `Float32Array` 浏览器本地真训练微型因果 Transformer（Pre-RMSNorm + Causal Self-Attention + AdamW）与因果聚光灯可视化。
   - **Lab 2（CS336 A4 · Data）**：4 级语料清洗流水线（长度/广告正则/3-gram Jaccard 模糊去重/1元毒化拦截）+ 清洗后语料现场喂给微模型重训验收。
   - **Lab 3（CS336 A2 & A3 · Systems & Scaling）**：真实 VRAM 显存分解（权重 + GQA KV Cache + 激活开销，FP16/INT8/INT4 防 OOM）+ Chinchilla 算力缩放律 IsoFLOP 甜点 + 云 API vs 买卡盈亏平衡测算。
   - **Lab 4（CS336 A5 · Alignment & GRPO）**：SFT 开关 + RLHF Reward Hacking 翻车喜剧（一键演示“水字数复读机 / 1 元舔狗 / 过度拒答”）+ 人类偏好 A/B 标注 + 真实 **GRPO 组内相对优势** $A_i = (r_i - \mu)/(\sigma + \varepsilon)$ 与 Test-Time Compute 草稿纸缩放。
   - **Lab 5（Agent 双轨实战沙盒）**：ReAct 工具循环 + MCP 权限与防 1 元购 Prompt 注入红队考场，支持 **离线零成本仿真** 与 **自填真实 OpenAI / DeepSeek / 通义千问 / 本地 Ollama API** 双轨切换，并可一键导出标准 Function Calling JSON 配置。

3. **行业动态与 RPG 质感**
   - **每周 AI 时代突发头条**：API 价格战、MCP 标准爆发、显卡抢购溢价、1 元购安全热搜、开源权重红利动态影响每周单位经济核算。
   - **全球打卡护照 & 22 条可导出学习笔记**：一键导出你在游戏中解锁的所有 AI 知识词条为 Markdown 笔记（`.md`）。
   - **零依赖 Web Audio 8-Bit 复古芯片音效**（支持顶栏一键静音）。

---

## 快速启动与测试

```bash
npm install
npm run dev       # 本地开发预览 http://localhost:5173
npm run test      # 运行全部 19 项 Vitest 引擎与集成测试
npm run typecheck # TypeScript 严格类型检查
npm run build     # 代码分包生产构建
```

---

## 目录结构

```text
src/
├── engine/
│   ├── ai/         # 7 套零 DOM 依赖纯 TS 真计算 AI 引擎 (BPE/MiniTransformer/Data/VRAM/RLHF+GRPO/Agent)
│   ├── audio/      # 8-Bit Web Audio 复古音效合成器
│   └── game/       # 14 大厂商世界数据、行业黑天鹅事件、双路线经济引擎与 22 条图鉴
├── store/          # Zustand + localStorage 持久化全局状态机
└── components/
    ├── world/      # 640x220 整数像素三区开放世界 Canvas 与大厂应用层交互台
    ├── studio/     # 256x128 side2 像素角色头像/动画精灵组件
    ├── dashboard/  # 开局选路、主控制台、五层栈纵剖图、打卡护照、可导出笔记图鉴
    └── labs/       # 6 大按需懒加载 CS336 & Agent 真计算交互实验台
public/sprites/     # 17 位独立 256x128 双向透明 side2 像素精灵表
tests/              # Vitest 引擎数学验证、资产完整性校验与全流程通关集成测试
```
