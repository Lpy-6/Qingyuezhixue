/* 轻悦智学平台 —— 前端原型共享模拟数据（第 34 轮合并反转版：云枢全集 ∪ 轻悦独有，结论 108–122） */
window.DB = (function () {
  'use strict';

  /* ---------------- 小工具 ---------------- */
  const DAY = 864e5;
  const ts = (agoDays, h, m) => { const d = new Date(); d.setHours(h || 9, m || 0, 0, 0); return d.getTime() - agoDays * DAY; };
  const pad2 = n => String(n).padStart(2, '0');
  const maskPhone = p => (p ? p.slice(0, 3) + '****' + p.slice(7) : '');
  const fmtClock = sec => {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
  };
  const fmtDT = t => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const fmtMD = t => { const d = new Date(t); return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const fmtDate = t => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  const dayKey = t => fmtDate(t);
  const round1 = n => Math.round(n * 10) / 10;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- 常量 ---------------- */
  const TYPES = { judge: '判断题', single: '单选题', multiple: '多选题', short: '简答题' };
  const DIFFS = { 1: '简单', 2: '中等', 3: '困难' };
  const diffClass = d => (d === 1 ? 'diff-easy' : d === 2 ? 'diff-mid' : 'diff-hard');
  const scoreBand = s => (s >= 8 ? 'good' : s >= 6 ? 'mid' : 'bad');
  /* 题目五状态（结论 108） */
  const Q_STATES = { draft: '草稿', pending: '待审核', published: '已上架', offline: '已下架', rejected: '已驳回' };
  const stateClass = s => ({ pending: 'warn', published: 'good', offline: 'off', rejected: 'bad', draft: 'off' }[s] || 'off');
  const QUOTA_DAILY = 5;
  const IV_TIMEOUT = 300;
  const DRILL_MAX = 10;
  const MASTERY_STREAK = 3;

  /* ---------------- 学科（9 个预置，结论 121） ---------------- */
  const subjects = [
    { id: 'sub1', name: 'Java 后端开发', icon: '☕', color: '#4f7cff', desc: '从语言基础到框架实战的就业方向，一期存量内容所在。', order: 1, enabled: true },
    { id: 'sub2', name: 'AI应用与智能体开发', icon: '🤖', color: '#7a5cff', desc: '大模型应用、Agent 与工作流编排。', order: 2, enabled: true },
    { id: 'sub3', name: 'AI大模型开发', icon: '🧠', color: '#e05656', desc: '模型训练、微调与推理部署。', order: 3, enabled: true },
    { id: 'sub4', name: 'AI具身智能机器人开发', icon: '🦾', color: '#0ea5a4', desc: '具身智能、运动控制与仿真。', order: 4, enabled: true },
    { id: 'sub5', name: 'AI嵌入式_机器人开发', icon: '🔌', color: '#d97706', desc: '嵌入式系统与机器人开发。', order: 5, enabled: true },
    { id: 'sub6', name: 'AI测试', icon: '🧪', color: '#16a34a', desc: '智能化测试与质量保障。', order: 6, enabled: true },
    { id: 'sub7', name: 'AI运维', icon: '🛠️', color: '#64748b', desc: 'AIOps 与智能运维。', order: 7, enabled: true },
    { id: 'sub8', name: 'AI视觉设计', icon: '🎨', color: '#ec4899', desc: 'AI 辅助视觉与设计工作流。', order: 8, enabled: true },
    { id: 'sub9', name: 'AI视频与短剧创作', icon: '🎬', color: '#8b5cf6', desc: 'AI 视频生成与短剧创作。', order: 9, enabled: true }
  ];

  /* ---------------- 知识点树（挂学科之下，轻悦独有） ---------------- */
  const kpCategories = [
    { id: 'kc1', name: 'Java 基础', subId: 'sub1', enabled: true },
    { id: 'kc2', name: '并发编程', subId: 'sub1', enabled: true },
    { id: 'kc3', name: 'JVM', subId: 'sub1', enabled: true },
    { id: 'kc4', name: '数据库', subId: 'sub1', enabled: true },
    { id: 'kc5', name: 'Spring 框架', subId: 'sub1', enabled: true },
    { id: 'kc6', name: 'Redis', subId: 'sub1', enabled: true }
  ];
  const knowledgePoints = [
    { id: 'k1', catId: 'kc1', name: 'HashMap 扩容机制', enabled: true },
    { id: 'k2', catId: 'kc1', name: 'String 不可变性', enabled: true },
    { id: 'k3', catId: 'kc1', name: '集合框架对比', enabled: true },
    { id: 'k4', catId: 'kc1', name: '异常处理体系', enabled: true },
    { id: 'k5', catId: 'kc1', name: '面向对象三大特性', enabled: true },
    { id: 'k6', catId: 'kc2', name: '线程池参数', enabled: true },
    { id: 'k7', catId: 'kc2', name: 'volatile 与可见性', enabled: true },
    { id: 'k8', catId: 'kc2', name: 'synchronized 原理', enabled: true },
    { id: 'k9', catId: 'kc2', name: 'ThreadLocal', enabled: true },
    { id: 'k10', catId: 'kc2', name: 'CAS 与原子类', enabled: true },
    { id: 'k11', catId: 'kc3', name: '运行时内存区域', enabled: true },
    { id: 'k12', catId: 'kc3', name: '垃圾回收器', enabled: true },
    { id: 'k13', catId: 'kc3', name: '类加载机制', enabled: true },
    { id: 'k14', catId: 'kc3', name: 'JVM 调优入门', enabled: true },
    { id: 'k15', catId: 'kc4', name: '索引原理', enabled: true },
    { id: 'k16', catId: 'kc4', name: '事务与隔离级别', enabled: true },
    { id: 'k17', catId: 'kc4', name: 'SQL 优化', enabled: true },
    { id: 'k18', catId: 'kc4', name: '锁与死锁', enabled: true },
    { id: 'k19', catId: 'kc5', name: 'IOC 容器原理', enabled: true },
    { id: 'k20', catId: 'kc5', name: 'AOP 原理', enabled: true },
    { id: 'k21', catId: 'kc5', name: 'Bean 生命周期', enabled: true },
    { id: 'k22', catId: 'kc5', name: '声明式事务', enabled: true },
    { id: 'k23', catId: 'kc6', name: '缓存穿透与雪崩', enabled: true },
    { id: 'k24', catId: 'kc6', name: '持久化机制', enabled: true },
    { id: 'k25', catId: 'kc6', name: '数据结构与场景', enabled: true },
    { id: 'k26', catId: 'kc6', name: '分布式锁', enabled: true }
  ];

  /* ---------------- B 站课程库（含所属学科 / 来源 / 播放量，结论 113/118；链接均为真实公开教程） ---------------- */
  const courses = [
    { id: 'co1', title: 'Java 零基础入门到大牛（黑马程序员全套）', url: 'https://www.bilibili.com/video/BV1gb42177hm', duration: '180:00', intro: '从环境搭建到面向对象，覆盖 Java SE 核心语法与大量算法训练。', broken: false, enabled: true, hue: 212, subjectId: 'sub1', source: 'bilibili', views: 128000 },
    { id: 'co2', title: 'Java 集合框架底层源码剖析（黑马）', url: 'https://www.bilibili.com/video/BV1Ku4y1R75F', duration: '06:00', intro: 'ArrayList / HashMap / ConcurrentHashMap 底层源码逐层剖析。', broken: false, enabled: true, hue: 262, subjectId: 'sub1', source: 'bilibili', views: 46000 },
    { id: 'co9', title: 'Git 与团队协作基础（黑马全套）', url: 'https://www.bilibili.com/video/BV1MU4y1Y7h5', duration: '04:00', intro: '常用命令、分支策略与协作流程。', broken: false, enabled: true, hue: 156, subjectId: 'sub1', source: 'bilibili', views: 31000 },
    { id: 'co3', title: 'Java 并发编程全套精讲（JUC·黑马）', url: 'https://www.bilibili.com/video/BV1sZ4y1q7Dq', duration: '60:00', intro: '线程、锁、线程池与并发容器逐个击破。', broken: false, enabled: true, hue: 24, subjectId: 'sub1', source: 'bilibili', views: 89000 },
    { id: 'co4', title: 'JVM 入门到精通（尚硅谷宋红康全套）', url: 'https://www.bilibili.com/video/BV1PJ411n7xZ', duration: '90:00', intro: '内存区域、垃圾回收与常用调优手段。', broken: false, enabled: true, hue: 340, subjectId: 'sub1', source: 'bilibili', views: 67000 },
    { id: 'co5', title: 'MySQL 从入门到高级优化（黑马全套）', url: 'https://www.bilibili.com/video/BV1Kr4y1i7ru', duration: '48:00', intro: 'SQL 基础、事务、索引原理与执行计划分析。', broken: false, enabled: true, hue: 190, subjectId: 'sub1', source: 'bilibili', views: 74000 },
    { id: 'co6', title: 'Redis 入门到实战（含黑马点评项目）', url: 'https://www.bilibili.com/video/BV1cr4y1671t', duration: '45:00', intro: '常用数据结构、持久化、缓存三大问题与分布式锁实战。', broken: false, enabled: true, hue: 8, subjectId: 'sub1', source: 'bilibili', views: 52000 },
    { id: 'co7', title: 'SpringBoot3 + Vue3 企业级全栈实战（黑马全套）', url: 'https://www.bilibili.com/video/BV14z4y1N7pg', duration: '100:00', intro: 'IOC / AOP / 事务原理与 SpringBoot 企业级开发流程。', broken: false, enabled: true, hue: 96, subjectId: 'sub1', source: 'bilibili', views: 96000 },
    { id: 'co10', title: 'Java 项目实战《苍穹外卖》（SpringBoot+SSM）', url: 'https://www.bilibili.com/video/BV1TP411v7v6', duration: '38:00', intro: '从需求到上线的完整企业级项目开发流程。', broken: false, enabled: true, hue: 42, subjectId: 'sub1', source: 'bilibili', views: 28000 },
    { id: 'co8', title: '计算机网络微课堂（湖科大教书匠）', url: 'https://www.bilibili.com/video/BV1c4411d7jb', duration: '20:00', intro: 'TCP/IP、HTTP、HTTPS 考点梳理，动画讲解通俗易懂。', broken: false, enabled: true, hue: 286, subjectId: 'other', source: 'bilibili', views: null },
    /* —— AI 学科课程（结论 121 的 8 个 AI 方向；sub2–sub9）—— */
    { id: 'co11', title: 'Python 零基础全套教程（黑马·8 天入门到精通）', url: 'https://www.bilibili.com/video/BV1qW4y1a7fU', duration: '16:00', intro: 'Python 核心语法快速上手，AI 方向的共同编程底座。', broken: false, enabled: true, hue: 210, subjectId: 'sub2', source: 'bilibili', views: null },
    { id: 'co12', title: 'Python + AI 零基础全套（黑马）', url: 'https://www.bilibili.com/video/BV1sHU9BmEne', duration: '60:00', intro: 'Python 核心语法、AI 应用与项目开发全流程。', broken: false, enabled: true, hue: 150, subjectId: 'sub2', source: 'bilibili', views: null },
    { id: 'co13', title: 'LangChain 快速入门与实战（2026 版）', url: 'https://www.bilibili.com/video/BV1rv7A6oEeP', duration: '20:00', intro: 'LangChain 框架、Agent 智能体与 RAG 项目入门。', broken: false, enabled: true, hue: 260, subjectId: 'sub2', source: 'bilibili', views: null },
    { id: 'co14', title: '大模型 RAG 与 Agent 智能体项目实战（黑马）', url: 'https://www.bilibili.com/video/BV1yjz5BLEoY', duration: '12:00', intro: '从提示词工程到 LangChain 实战项目的完整路径。', broken: false, enabled: true, hue: 190, subjectId: 'sub2', source: 'bilibili', views: null },
    { id: 'co15', title: 'PyTorch 深度学习快速入门（小土堆）', url: 'https://www.bilibili.com/video/BV1hE411t7RN', duration: '08:00', intro: '零基础友好的深度学习框架入门，大模型方向的底座。', broken: false, enabled: true, hue: 280, subjectId: 'sub3', source: 'bilibili', views: null },
    { id: 'co16', title: 'Transformer 原理与大模型微调实战', url: 'https://www.bilibili.com/video/BV1p2z6BDEf9', duration: '10:00', intro: 'Transformer 原理、Huggingface / GPT / BERT 与微调实战。', broken: false, enabled: true, hue: 320, subjectId: 'sub3', source: 'bilibili', views: null },
    { id: 'co17', title: 'ROS 机器人操作系统快速入门', url: 'https://www.bilibili.com/video/BV1BP4y1o7pw', duration: '06:00', intro: 'ROS 诞生背景、通信机制与机器人开发实战。', broken: false, enabled: true, hue: 180, subjectId: 'sub4', source: 'bilibili', views: null },
    { id: 'co18', title: '具身智能入门：模仿学习 · 强化学习 · 仿真', url: 'https://www.bilibili.com/video/BV1T6QEB8EEo', duration: '05:00', intro: '模仿学习、最优控制与规划、策略梯度与机器人模拟。', broken: false, enabled: true, hue: 350, subjectId: 'sub4', source: 'bilibili', views: null },
    { id: 'co19', title: '强化学习入门到精通保姆级全套', url: 'https://www.bilibili.com/video/BV1v9gA6FEtA', duration: '20:00', intro: '从零基础到进阶的强化学习系统训练。', broken: false, enabled: true, hue: 30, subjectId: 'sub4', source: 'bilibili', views: null },
    { id: 'co20', title: 'C 语言零基础入门到精通（黑马全套）', url: 'https://www.bilibili.com/video/BV1Xa4y1k7LU', duration: '40:00', intro: '计算机二级、考研、嵌入式开发一体的 C 语言底座。', broken: false, enabled: true, hue: 220, subjectId: 'sub5', source: 'bilibili', views: null },
    { id: 'co21', title: 'STM32 入门教程（江协科技 2023 版）', url: 'https://www.bilibili.com/video/BV1th411z7sn', duration: '33:00', intro: '单片机外设逐个击破，嵌入式机器人开发的硬件基础。', broken: false, enabled: true, hue: 140, subjectId: 'sub5', source: 'bilibili', views: null },
    { id: 'co22', title: '软件测试零基础入门到精通（含 AI 测试提效·黑马）', url: 'https://www.bilibili.com/video/BV1Y4421Q7ej', duration: '12:00', intro: 'Web / App 手工测试到 AI 测试提效一套通关。', broken: false, enabled: true, hue: 190, subjectId: 'sub6', source: 'bilibili', views: null },
    { id: 'co23', title: 'Selenium 自动化测试实战（从入门到框架封装）', url: 'https://www.bilibili.com/video/BV1JFU5B8Ekp', duration: '03:00', intro: 'Web 自动化核心技能与框架封装实战。', broken: false, enabled: true, hue: 260, subjectId: 'sub6', source: 'bilibili', views: null },
    { id: 'co24', title: 'Pytest 自动化测试框架完整版实战', url: 'https://www.bilibili.com/video/BV1nHPGzhEEq', duration: '02:00', intro: 'pytest 基础与项目实战，自动化测试主框架。', broken: false, enabled: true, hue: 210, subjectId: 'sub6', source: 'bilibili', views: null },
    { id: 'co25', title: 'Pytest 接口自动化测试框架入门到精通', url: 'https://www.bilibili.com/video/BV1T7EXz4Ea4', duration: '02:00', intro: '接口自动化测试框架的进阶实战。', broken: false, enabled: true, hue: 170, subjectId: 'sub6', source: 'bilibili', views: null },
    { id: 'co26', title: 'Linux 云计算运维入门（RHEL8·黑马）', url: 'https://www.bilibili.com/video/BV1r4411A7Qk', duration: '30:00', intro: '操作系统、网络与云底座，运维方向的必修基础。', broken: false, enabled: true, hue: 210, subjectId: 'sub7', source: 'bilibili', views: null },
    { id: 'co27', title: 'AI + Linux 云计算运维全套（8 小时速通·黑马）', url: 'https://www.bilibili.com/video/BV1heK3znEeH', duration: '08:00', intro: '从 AI 运维基础知识到企业级实战项目。', broken: false, enabled: true, hue: 150, subjectId: 'sub7', source: 'bilibili', views: null },
    { id: 'co28', title: 'Stable Diffusion 零基础入门（SD WebUI 系列课）', url: 'https://www.bilibili.com/video/BV1VXYszZEvD', duration: '06:00', intro: '从安装、界面到文生图、图生图与插件拓展。', broken: false, enabled: true, hue: 320, subjectId: 'sub8', source: 'bilibili', views: null },
    { id: 'co29', title: 'ComfyUI 入门：AI 绘画工作流', url: 'https://www.bilibili.com/video/BV1D7421N7xN', duration: '04:00', intro: '节点式工作流搭建，AI 绘画进入工作流时代。', broken: false, enabled: true, hue: 280, subjectId: 'sub8', source: 'bilibili', views: null },
    { id: 'co30', title: 'liblibAI 绘画入门到实战全流程', url: 'https://www.bilibili.com/video/BV1Rhj1z2EdK', duration: '05:00', intro: '在线 Stable Diffusion 与 ComfyUI 的商业落地流程。', broken: false, enabled: true, hue: 350, subjectId: 'sub8', source: 'bilibili', views: null },
    { id: 'co31', title: '即梦 + 豆包 + 可灵：AI 视频制作技巧（2026）', url: 'https://www.bilibili.com/video/BV14Lcrz7Eke', duration: '03:00', intro: '剧本创作、人物生成、关键帧到成片的全流程。', broken: false, enabled: true, hue: 270, subjectId: 'sub9', source: 'bilibili', views: null },
    { id: 'co32', title: '从 0 到 1 打造电影级 AI 短片', url: 'https://www.bilibili.com/video/BV184ntzcE5R', duration: '04:00', intro: '剧本创作到电影级画面生成的完整教程。', broken: false, enabled: true, hue: 300, subjectId: 'sub9', source: 'bilibili', views: null },
    { id: 'co33', title: '即梦 + 豆包 + 剪映：AI 动漫短片制作', url: 'https://www.bilibili.com/video/BV1W226BTED9', duration: '02:00', intro: 'AI 动漫制作技巧与剪辑落地。', broken: false, enabled: true, hue: 240, subjectId: 'sub9', source: 'bilibili', views: null },
    { id: 'co34', title: 'vLLM 大模型推理与本地部署实战', url: 'https://www.bilibili.com/video/BV1pjwFzbE6i', duration: '02:00', intro: 'vLLM 环境搭建、推理加速与 Ollama 对比选型。', broken: false, enabled: true, hue: 200, subjectId: 'sub3', source: 'bilibili', views: null },
    { id: 'co35', title: '视觉 SLAM 十四讲（高翔）', url: 'https://www.bilibili.com/video/BV16t411g7FR', duration: '04:00', intro: '相机模型、特征点与位姿估计，机器人定位建图的经典课。', broken: false, enabled: true, hue: 220, subjectId: 'sub4', source: 'bilibili', views: null },
    { id: 'co36', title: 'FreeRTOS 实时操作系统入门（STM32 实战）', url: 'https://www.bilibili.com/video/BV1RedSBBEo6', duration: '08:00', intro: '任务调度、队列与信号量，在 STM32 上跑通 RTOS。', broken: false, enabled: true, hue: 100, subjectId: 'sub5', source: 'bilibili', views: null },
    { id: 'co37', title: 'Docker 快速入门到项目部署（黑马）', url: 'https://www.bilibili.com/video/BV1HP4118797', duration: '04:00', intro: 'MySQL/Nginx 容器化部署、自定义镜像与 DockerCompose。', broken: false, enabled: true, hue: 230, subjectId: 'sub7', source: 'bilibili', views: null },
    { id: 'co38', title: 'Midjourney 从入门到精通（含商业变现）', url: 'https://www.bilibili.com/video/BV1fcY5e5E5Y', duration: '06:00', intro: 'MJ 参数体系、插画/海报/广告商业应用与副业路径。', broken: false, enabled: true, hue: 310, subjectId: 'sub8', source: 'bilibili', views: null },
    { id: 'co39', title: '剪映专业版从入门到精通（40 集全）', url: 'https://www.bilibili.com/video/BV13B2cBuEdf', duration: '08:00', intro: '字幕特效、转场运镜与成片输出，剪辑落地必修。', broken: false, enabled: true, hue: 260, subjectId: 'sub9', source: 'bilibili', views: null }
  ];

  /* ---------------- 阶段（挂学科，练习与统计唯一作用域） ---------------- */
  const stages = [
    { id: 'st1', subId: 'sub1', name: '第一阶段 · Java 语言基础', order: 1, enabled: true },
    { id: 'st2', subId: 'sub1', name: '第二阶段 · 并发与 JVM 进阶', order: 2, enabled: true },
    { id: 'st3', subId: 'sub1', name: '第三阶段 · 数据库与框架实战', order: 3, enabled: true },
    { id: 'st201', subId: 'sub2', name: '第一阶段 · AI 应用开发基础', order: 1, enabled: true, planned: 8, planNote: '覆盖 Python 与 AI 调用基础，题目规划中' },
    { id: 'st202', subId: 'sub2', name: '第二阶段 · 大模型应用框架（LangChain）', order: 2, enabled: true, planned: 10, planNote: '覆盖 LangChain 链路编排与 RAG 入门' },
    { id: 'st203', subId: 'sub2', name: '第三阶段 · 智能体与 RAG 项目实战', order: 3, enabled: true, planned: 12, planNote: '覆盖 RAG 引用溯源与 Agent 工具调用' },
    { id: 'st301', subId: 'sub3', name: '第一阶段 · 深度学习基础（PyTorch）', order: 1, enabled: true, planned: 8, planNote: '覆盖 Tensor 与训练流程，题目规划中' },
    { id: 'st302', subId: 'sub3', name: '第二阶段 · 大模型原理与微调', order: 2, enabled: true, planned: 10, planNote: '覆盖 Transformer 与 LoRA 微调' },
    { id: 'st303', subId: 'sub3', name: '第三阶段 · 推理部署与项目实战', order: 3, enabled: true, planned: 10, planNote: '覆盖 vLLM 部署与效果评测' },
    { id: 'st401', subId: 'sub4', name: '第一阶段 · 机器人系统入门（ROS）', order: 1, enabled: true, planned: 8, planNote: '覆盖 ROS 通信与仿真，题目规划中' },
    { id: 'st402', subId: 'sub4', name: '第二阶段 · 具身智能与感知规划', order: 2, enabled: true, planned: 8, planNote: '覆盖模仿学习与运动规划' },
    { id: 'st403', subId: 'sub4', name: '第三阶段 · 强化学习与 SLAM 进阶', order: 3, enabled: true, planned: 8, planNote: '覆盖策略梯度与定位建图' },
    { id: 'st501', subId: 'sub5', name: '第一阶段 · 嵌入式编程基础（C）', order: 1, enabled: true, planned: 8, planNote: '覆盖指针与内存管理，题目规划中' },
    { id: 'st502', subId: 'sub5', name: '第二阶段 · 单片机与外设（STM32）', order: 2, enabled: true, planned: 10, planNote: '覆盖 GPIO、中断与通信外设' },
    { id: 'st503', subId: 'sub5', name: '第三阶段 · RTOS 与机器人控制', order: 3, enabled: true, planned: 8, planNote: '覆盖任务调度与运动控制' },
    { id: 'st601', subId: 'sub6', name: '第一阶段 · 测试基础与用例设计', order: 1, enabled: true, planned: 8, planNote: '覆盖等价类与边界值，题目规划中' },
    { id: 'st602', subId: 'sub6', name: '第二阶段 · 自动化测试实战', order: 2, enabled: true, planned: 10, planNote: '覆盖 Selenium 与 Pytest 框架' },
    { id: 'st603', subId: 'sub6', name: '第三阶段 · 接口与 AI 测试进阶', order: 3, enabled: true, planned: 8, planNote: '覆盖接口自动化与 AI 评测' },
    { id: 'st701', subId: 'sub7', name: '第一阶段 · 系统与网络基础（Linux）', order: 1, enabled: true, planned: 8, planNote: '覆盖常用命令与排障，题目规划中' },
    { id: 'st702', subId: 'sub7', name: '第二阶段 · AI 运维与云上部署', order: 2, enabled: true, planned: 8, planNote: '覆盖监控告警与发布流程' },
    { id: 'st703', subId: 'sub7', name: '第三阶段 · 容器化与自动化（Docker）', order: 3, enabled: true, planned: 8, planNote: '覆盖镜像编排与项目部署' },
    { id: 'st801', subId: 'sub8', name: '第一阶段 · AI 绘画基础（SD）', order: 1, enabled: true, planned: 8, planNote: '覆盖文生图与提示词，题目规划中' },
    { id: 'st802', subId: 'sub8', name: '第二阶段 · 工作流与精准控制（ComfyUI）', order: 2, enabled: true, planned: 8, planNote: '覆盖 ControlNet 与局部重绘' },
    { id: 'st803', subId: 'sub8', name: '第三阶段 · 商业出图与合规交付', order: 3, enabled: true, planned: 8, planNote: '覆盖审图规范与版权检查' },
    { id: 'st901', subId: 'sub9', name: '第一阶段 · AI 视频制作流程', order: 1, enabled: true, planned: 8, planNote: '覆盖关键帧与图生视频，题目规划中' },
    { id: 'st902', subId: 'sub9', name: '第二阶段 · 剧本分镜与角色一致性', order: 2, enabled: true, planned: 8, planNote: '覆盖钩子结构与参考图方案' },
    { id: 'st903', subId: 'sub9', name: '第三阶段 · 剪辑成片与发布运营', order: 3, enabled: true, planned: 8, planNote: '覆盖字幕特效与数据复盘' }
  ];

  /* ---------------- 学习路线（独立实体，结论 109） ---------------- */
  const routes = [
    { id: 'r1', name: 'Java 后端就业直通路线', subId: 'sub1', status: 1, icon: '🚀', edu: '不限', desc: '面向零基础到就业的完整学习路径：语言基础 → 数据库与缓存 → 项目实战。' },
    { id: 'r2', name: 'Java 面试冲刺路线', subId: 'sub1', status: 1, icon: '⚡', edu: '本科', desc: '面向已具备基础、准备校招面试的学员：并发、JVM 与框架高频考点。' },
    { id: 'r3', name: 'AI 应用与智能体开发就业路线', subId: 'sub2', status: 1, icon: '🤖', edu: '不限', desc: 'Python 基础 → 大模型应用框架（LangChain）→ RAG 与 Agent 项目实战。' },
    { id: 'r4', name: '大模型开发工程师路线', subId: 'sub3', status: 1, icon: '🧠', edu: '本科', desc: '深度学习基础（PyTorch）→ Transformer 与微调 → 大模型应用项目。' },
    { id: 'r5', name: '具身智能机器人开发路线', subId: 'sub4', status: 1, icon: '🦾', edu: '本科', desc: 'ROS 机器人系统入门 → 具身智能核心方法 → 强化学习进阶。' },
    { id: 'r6', name: '嵌入式机器人开发路线', subId: 'sub5', status: 1, icon: '🔌', edu: '不限', desc: 'C 语言 → STM32 单片机 → 机器人操作系统（ROS）。' },
    { id: 'r7', name: 'AI 测试工程师路线', subId: 'sub6', status: 1, icon: '🧪', edu: '不限', desc: '测试基础（含 AI 提效）→ Web 自动化 → 接口自动化进阶。' },
    { id: 'r8', name: 'AI 运维工程师路线', subId: 'sub7', status: 1, icon: '🛠️', edu: '不限', desc: 'Linux 系统基础 → AI 时代云上运维与企业实战。' },
    { id: 'r9', name: 'AI 视觉设计路线', subId: 'sub8', status: 1, icon: '🎨', edu: '不限', desc: 'AI 绘画入门（SD）→ ComfyUI 工作流 → 商业出图实战。' },
    { id: 'r10', name: 'AI 视频与短剧创作路线', subId: 'sub9', status: 1, icon: '🎬', edu: '不限', desc: 'AI 视频制作流程 → 剧本与分镜 → 剪辑与成片。' }
  ];
  const routeRefs = [
    { routeId: 'r1', courseId: 'co1', order: 1 },
    { routeId: 'r1', courseId: 'co2', order: 2 },
    { routeId: 'r1', courseId: 'co9', order: 3 },
    { routeId: 'r1', courseId: 'co5', order: 4 },
    { routeId: 'r1', courseId: 'co6', order: 5 },
    { routeId: 'r2', courseId: 'co3', order: 1 },
    { routeId: 'r2', courseId: 'co4', order: 2 },
    { routeId: 'r2', courseId: 'co7', order: 3 },
    { routeId: 'r3', courseId: 'co11', order: 1 },
    { routeId: 'r3', courseId: 'co12', order: 2 },
    { routeId: 'r3', courseId: 'co13', order: 3 },
    { routeId: 'r3', courseId: 'co14', order: 4 },
    { routeId: 'r4', courseId: 'co15', order: 1 },
    { routeId: 'r4', courseId: 'co16', order: 2 },
    { routeId: 'r4', courseId: 'co14', order: 3 },
    { routeId: 'r5', courseId: 'co17', order: 1 },
    { routeId: 'r5', courseId: 'co18', order: 2 },
    { routeId: 'r5', courseId: 'co19', order: 3 },
    { routeId: 'r6', courseId: 'co20', order: 1 },
    { routeId: 'r6', courseId: 'co21', order: 2 },
    { routeId: 'r6', courseId: 'co17', order: 3 },
    { routeId: 'r7', courseId: 'co22', order: 1 },
    { routeId: 'r7', courseId: 'co23', order: 2 },
    { routeId: 'r7', courseId: 'co24', order: 3 },
    { routeId: 'r7', courseId: 'co25', order: 4 },
    { routeId: 'r8', courseId: 'co26', order: 1 },
    { routeId: 'r8', courseId: 'co27', order: 2 },
    { routeId: 'r9', courseId: 'co28', order: 1 },
    { routeId: 'r9', courseId: 'co29', order: 2 },
    { routeId: 'r9', courseId: 'co30', order: 3 },
    { routeId: 'r10', courseId: 'co31', order: 1 },
    { routeId: 'r10', courseId: 'co32', order: 2 },
    { routeId: 'r10', courseId: 'co33', order: 3 },
    { routeId: 'r4', courseId: 'co34', order: 4 },
    { routeId: 'r5', courseId: 'co35', order: 4 },
    { routeId: 'r6', courseId: 'co36', order: 4 },
    { routeId: 'r8', courseId: 'co37', order: 3 },
    { routeId: 'r9', courseId: 'co38', order: 4 },
    { routeId: 'r10', courseId: 'co39', order: 4 }
  ];

  /* ---------------- 面试主题词表 topic（结论 111） ---------------- */
  const topics = [
    { id: 't1', name: 'Java 基础' }, { id: 't2', name: '并发编程' }, { id: 't3', name: 'JVM' },
    { id: 't4', name: '数据库' }, { id: 't5', name: 'Spring 框架' }, { id: 't6', name: 'Redis' },
    { id: 't7', name: '系统设计' }, { id: 't8', name: '项目与工程实践' }
  ];

  /* ---------------- 刷题题库（五状态 + 标签 + 知识点） ---------------- */
  const questions = [
    { id: 'q1', stageId: 'st1', type: 'single', diff: 2, kpIds: ['k1'], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'JDK 8 中，HashMap 在桶内链表长度达到多少且数组长度不小于 64 时，链表会转化为红黑树？',
      options: ['6', '8', '10', '12'], answer: 1,
      analysis: '链表长度达到 8 且数组长度 ≥ 64 时树化；数组不足 64 时优先扩容而不是树化。' },
    { id: 'q2', stageId: 'st1', type: 'judge', diff: 1, kpIds: ['k2'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'String 类被设计为不可变的，因此 String 对象一旦创建，其内容无法被修改。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'String 内部的 char 数组（JDK 9 后为 byte 数组）被 private final 修饰且不提供修改入口，因此不可变。' },
    { id: 'q3', stageId: 'st1', type: 'single', diff: 1, kpIds: ['k3'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 ArrayList 与 LinkedList，下列说法正确的是：',
      options: ['LinkedList 随机访问更快', 'ArrayList 中间插入平均更快', 'ArrayList 基于动态数组，随机访问 O(1)', '两者线程都安全'],
      answer: 2,
      analysis: 'ArrayList 基于动态数组，get(i) 为 O(1)；LinkedList 基于双向链表，随机访问是 O(n)，且两者都不是线程安全的。' },
    { id: 'q4', stageId: 'st1', type: 'multiple', diff: 2, kpIds: ['k1', 'k3'], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 HashMap（JDK 8），下列说法正确的有：（多选，完全匹配才正确）',
      options: ['默认负载因子为 0.75', '扩容后容量变为原来的 2 倍', 'key 允许为 null', '是线程安全的'],
      answer: [0, 1, 2],
      analysis: 'HashMap 默认负载因子 0.75，容量翻倍扩容，允许一个 null key；它不是线程安全的，并发场景应使用 ConcurrentHashMap。' },
    { id: 'q5', stageId: 'st1', type: 'short', diff: 2, kpIds: ['k5'], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述 == 与 equals() 的区别，并说明为什么重写 equals 时必须重写 hashCode。',
      refAnswer: '== 对基本类型比值、对引用类型比地址；equals 默认等同于 ==，重写后通常按业务字段比较内容。重写 equals 后必须重写 hashCode，保证两个 equals 相等的对象 hashCode 一致，否则放入 HashMap/HashSet 时会出现语义冲突（相等的对象落在不同的桶里）。',
      scorePoints: [
        { text: '== 比较引用地址（基本类型比值），equals 默认等同于 ==，重写后比较对象内容', keywords: ['地址', '引用', '内容'] },
        { text: '重写 equals 必须重写 hashCode，保证相等对象哈希值一致', keywords: ['hashCode', '哈希'] },
        { text: '能说明不重写 hashCode 在 HashMap/HashSet 中的后果（相等对象进不同桶）', keywords: ['HashMap', 'HashSet', '桶'] }
      ],
      analysis: '这是面试高频题，重点考察哈希约定：equals 相等则 hashCode 必须相等。' },
    { id: 'q6', stageId: 'st1', type: 'judge', diff: 1, kpIds: ['k5'], tags: [], state: 'offline', rejectReason: '', enabled: true,
      stem: 'JDK 8 之后，接口中可以包含带默认实现的 default 方法。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'JDK 8 引入了接口默认方法与静态方法，允许接口在不破坏实现类的情况下扩展能力。' },
    { id: 'q7', stageId: 'st1', type: 'single', diff: 1, kpIds: ['k4'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 Java 异常体系，下列说法错误的是：',
      options: ['Error 代表严重错误，通常不应捕获', 'RuntimeException 及其子类属于非受检异常', 'Error 应当被捕获并尽量恢复程序运行', '受检异常要求调用方显式处理或继续抛出'],
      answer: 2,
      analysis: 'Error（如 OutOfMemoryError、StackOverflowError）通常表示 JVM 层面的严重问题，程序一般无法恢复，不应捕获处理。' },
    { id: 'q8', stageId: 'st1', type: 'short', diff: 3, kpIds: ['k1'], tags: ['大厂'], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述 JDK 8 中 HashMap 的 put 流程。',
      refAnswer: '① 对 key 做 hash 扰动后定位桶下标；② 桶为空直接放入；③ 冲突时遍历链表/红黑树，key 相同则覆盖，否则尾插入链表，链表长度达 8 且数组长度 ≥ 64 时树化；④ 插入后判断 size 是否超过 阈值(容量×0.75)，超过则扩容为 2 倍并重新分布节点。',
      scorePoints: [
        { text: '计算 hash 并定位桶下标', keywords: ['hash', '定位', '下标'] },
        { text: '冲突时链表尾插，达到条件树化（8 且数组 ≥ 64）', keywords: ['链表', '树化', '尾插'] },
        { text: '插入后检查扩容阈值（容量 × 负载因子 0.75）', keywords: ['扩容', '0.75', '阈值'] }
      ],
      analysis: '按步骤作答并给出关键数字（8 / 64 / 0.75）即可拿满分。' },
    { id: 'q9', stageId: 'st2', type: 'single', diff: 1, kpIds: ['k6'], tags: [], state: 'rejected', rejectReason: '题干表述有歧义，「下列哪一项」未说明是构造参数还是行为参数，请补充说明后重新提交', enabled: true,
      stem: '下列哪一项不是 ThreadPoolExecutor 的构造参数？',
      options: ['corePoolSize', 'maximumPoolSize', 'taskTimeout', 'keepAliveTime'],
      answer: 2,
      analysis: '七个构造参数：corePoolSize、maximumPoolSize、keepAliveTime、unit、workQueue、threadFactory、handler。没有 taskTimeout。' },
    { id: 'q10', stageId: 'st2', type: 'judge', diff: 1, kpIds: ['k7'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'volatile 可以保证 count++ 这类复合操作的原子性。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'volatile 只保证可见性与禁止指令重排，count++ 是「读-改-写」三步复合操作，仍需 AtomicXxx 或加锁保证原子性。' },
    { id: 'q11', stageId: 'st2', type: 'multiple', diff: 2, kpIds: ['k8'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 synchronized，下列说法正确的有：（多选，完全匹配才正确）',
      options: ['它是可重入锁', '修饰静态方法时锁的是类对象', '锁升级路径包含偏向锁、轻量级锁、重量级锁', '任何场景下性能都比 Lock 差'],
      answer: [0, 1, 2],
      analysis: 'synchronized 可重入；静态方法锁 Class 对象；JDK 6 后引入锁升级优化；经过优化后与 Lock 性能差距已经很小，"一定更差"是错误说法。' },
    { id: 'q12', stageId: 'st2', type: 'short', diff: 2, kpIds: ['k6'], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '向线程池提交一个任务后，线程池内部的处理流程是怎样的？',
      refAnswer: '① 核心线程数未满时创建核心线程执行任务；② 核心线程已满则任务进入工作队列排队；③ 队列已满时创建非核心线程执行，直到达到 maximumPoolSize；④ 线程数达到最大且队列已满时，执行拒绝策略（AbortPolicy 默认抛异常，还有 CallerRuns、Discard、DiscardOldest）。',
      scorePoints: [
        { text: '核心线程未满则创建核心线程执行', keywords: ['核心线程'] },
        { text: '满了进工作队列', keywords: ['队列'] },
        { text: '队列满再创建非核心线程至 maximumPoolSize', keywords: ['maximumPoolSize', '非核心', '最大线程'] },
        { text: '都满则触发拒绝策略', keywords: ['拒绝策略', 'AbortPolicy'] }
      ],
      analysis: '记住「核心 → 队列 → 非核心 → 拒绝」的顺序即可。' },
    { id: 'q13', stageId: 'st2', type: 'single', diff: 1, kpIds: ['k11'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'JVM 运行时数据区中，下列哪个区域是线程私有的？',
      options: ['堆', '方法区 / 元空间', '虚拟机栈', '直接内存'],
      answer: 2,
      analysis: '虚拟机栈、本地方法栈、程序计数器是线程私有；堆与方法区（元空间）是线程共享。' },
    { id: 'q14', stageId: 'st2', type: 'judge', diff: 1, kpIds: ['k12'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'CMS 收集器在 JDK 14 中已经被正式移除。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'CMS 在 JDK 9 被标记废弃，JDK 14 正式移除；G1 自 JDK 9 起成为默认收集器。' },
    { id: 'q15', stageId: 'st2', type: 'short', diff: 3, kpIds: ['k11', 'k12'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '线上出现 OutOfMemoryError，请举出至少两类常见 OOM 场景，并说明你的排查思路。',
      refAnswer: '常见场景：① Java 堆空间不足（对象过多或内存泄漏），报 java heap space；② 元空间不足（动态类生成过多），报 Metaspace；③ 栈溢出 StackOverflowError（递归过深）。排查思路：先加 -XX:+HeapDumpOnOutOfMemoryError 拿到 dump，用 jmap / MAT 分析大对象与引用链，定位泄漏源头或调整 -Xmx。',
      scorePoints: [
        { text: '举出至少两类 OOM 场景（堆 / 元空间 / 栈）', keywords: ['堆', 'Metaspace', '元空间', 'StackOverflow'] },
        { text: '提到 dump（HeapDumpOnOutOfMemoryError 或 jmap）', keywords: ['dump', 'jmap', 'HeapDump'] },
        { text: '提到用 MAT 等工具分析引用链定位泄漏', keywords: ['MAT', '引用链', '泄漏'] }
      ],
      analysis: '场景 + 工具 + 动作三要素齐全即可拿高分。' },
    { id: 'q16', stageId: 'st2', type: 'multiple', diff: 2, kpIds: ['k12'], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '关于垃圾回收，下列说法正确的有：（多选，完全匹配才正确）',
      options: ['复制算法适合存活率低的区域（如新生代）', '标记-清除算法会产生内存碎片', '分代收集基于「对象存活时间」的经验假说', 'Serial 收集器以低延迟著称'],
      answer: [0, 1, 2],
      analysis: 'Serial 是单线程收集器，以简单稳定著称而非低延迟；低延迟是 ZGC、Shenandoah 的标签。' },
    { id: 'q17', stageId: 'st3', type: 'single', diff: 2, kpIds: ['k15'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'InnoDB 中，下列关于索引的说法错误的是：',
      options: ['主键索引的叶子节点存储整行数据', '二级索引的叶子节点存储主键值', '聚簇索引的叶子节点只存储主键值', '回表是指先查二级索引再回主键索引取整行'],
      answer: 2,
      analysis: '说反了：聚簇索引（主键索引）叶子节点存整行，二级索引叶子节点才存主键值，需要回表。' },
    { id: 'q18', stageId: 'st3', type: 'judge', diff: 1, kpIds: ['k16'], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'READ COMMITTED 隔离级别可以完全避免不可重复读。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'RC 能避免脏读，但同一事务内两次读取可能不一致（不可重复读）；REPEATABLE READ 才解决不可重复读。' },
    { id: 'q19', stageId: 'st3', type: 'short', diff: 2, kpIds: ['k15', 'k17'], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '什么是索引失效？请举出至少三种会导致索引失效的常见写法。',
      refAnswer: '索引失效指查询无法使用已建索引，退化为全表扫描。常见写法：① 对索引列使用函数或运算，如 DATE(create_time)；② 隐式类型转换，如 varchar 列用数字比较；③ 前导模糊匹配 LIKE \'%xx\'；④ 联合索引不满足最左前缀；⑤ OR 连接了非索引列。',
      scorePoints: [
        { text: '对索引列使用函数或运算', keywords: ['函数', '运算'] },
        { text: '隐式类型转换或前导模糊 LIKE', keywords: ['类型转换', 'LIKE', 'like'] },
        { text: '不满足最左前缀或 OR 连接非索引列', keywords: ['最左', 'OR', 'or'] }
      ],
      analysis: '答出 3 种即可，能提到执行计划验证（EXPLAIN）更好。' },
    { id: 'q20', stageId: 'st3', type: 'single', diff: 1, kpIds: ['k19'], tags: [], state: 'pending', rejectReason: '', enabled: true,
      stem: 'Spring 中 Bean 的默认作用域是：',
      options: ['prototype', 'singleton', 'request', 'session'],
      answer: 1,
      analysis: '默认 singleton，容器中每个 Bean 定义只有一个实例；prototype 每次获取都新建。' },
    { id: 'q21', stageId: 'st3', type: 'multiple', diff: 3, kpIds: ['k22'], tags: ['大厂'], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 Spring 声明式事务的传播行为，下列说法正确的有：（多选，完全匹配才正确）',
      options: ['REQUIRED 是默认行为，存在事务则加入', 'REQUIRES_NEW 总是新建事务并挂起当前事务', 'NEVER 表示存在事务则抛异常', 'NESTED 与 REQUIRES_NEW 完全等价'],
      answer: [0, 1, 2],
      analysis: 'NESTED 是在当前事务内建立保存点、可部分回滚；REQUIRES_NEW 是完全独立的事务，两者并不等价。' },
    { id: 'q22', stageId: 'st3', type: 'short', diff: 2, kpIds: ['k23'], tags: [], state: 'pending', rejectReason: '', enabled: true,
      stem: '简述 Redis 缓存穿透与缓存雪崩的区别，以及各自的应对方案。',
      refAnswer: '缓存穿透：查询根本不存在的数据，请求穿过缓存直接打到数据库。应对：对空结果做短 TTL 缓存、用布隆过滤器拦截、接口层参数校验。缓存雪崩：大量 key 同时失效或 Redis 宕机，请求集中打到数据库。应对：过期时间加随机值打散、多级缓存、Redis 高可用集群、限流降级。',
      scorePoints: [
        { text: '穿透 = 查询不存在的数据打到库，应对有空值缓存 / 布隆过滤器', keywords: ['不存在', '布隆', '空值'] },
        { text: '雪崩 = 大量 key 同时失效或 Redis 宕机', keywords: ['同时失效', '宕机', '雪崩'] },
        { text: '雪崩应对：过期时间打散 / 多级缓存 / 集群高可用', keywords: ['打散', '随机', '集群', '多级缓存'] }
      ],
      analysis: '两者对比作答，先定义再给方案，结构清晰即可。' },
{ id: 'q201', stageId: 'st201', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Python 中的列表（list）是可变对象，可以在创建后直接修改其中的元素。',
      options: ['正确', '错误'], answer: 0,
      analysis: '列表是可变类型，支持原地增删改；而字符串、元组等是不可变类型。' },
    { id: 'q202', stageId: 'st201', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '调用大模型对话 API 时，服务端通常不会自动记住上一轮对话内容，实现多轮对话需要客户端把历史消息一并传入请求。',
      options: ['正确', '错误'], answer: 0,
      analysis: '大模型 API 调用是无状态的，多轮对话需由应用层维护 messages 历史并在每次请求中携带。' },
    { id: 'q203', stageId: 'st201', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '执行 print("python"[1:3]) 的输出结果是什么？',
      options: ['py', 'yt', 'yth', 'pyt'], answer: 1,
      analysis: '切片 s[1:3] 取索引 1 到 2 的字符，即 y 和 t，结果为 yt，右边界不包含。' },
    { id: 'q204', stageId: 'st201', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '调用大模型 API 时，temperature 参数主要控制什么？',
      options: ['最大输出 token 数量', '生成结果的随机性，值越高输出越发散', '模型训练的轮数', 'API 的调用费用'], answer: 1,
      analysis: 'temperature 控制采样随机性：值越低输出越确定，值越高越发散多样；问答、抽取类任务通常调低。' },
    { id: 'q205', stageId: 'st201', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 Python 环境中安装第三方库（如 requests）最常用的命令是？',
      options: ['npm install requests', 'pip install requests', 'apt install requests', 'java -jar requests'], answer: 1,
      analysis: 'pip 是 Python 官方包管理工具，pip install 包名即可从 PyPI 安装第三方库。' },
    { id: 'q206', stageId: 'st201', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于 Python 中的不可变（immutable）类型？',
      options: ['int', 'str', 'tuple', 'list'], answer: [0, 1, 2],
      analysis: 'int、str、tuple 创建后不可修改；list 是可变类型，可以增删改元素。' },
    { id: 'q207', stageId: 'st201', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '什么是大模型幻觉（hallucination）？请举出至少一种缓解幻觉的工程手段。',
      refAnswer: '幻觉是指大模型生成了看似合理流畅但与事实不符的内容。常见缓解手段包括：使用 RAG 给模型提供真实参考资料并要求依据材料作答、在提示词中明确限制回答范围、对输出做事实校验与引用溯源等。',
      scorePoints: [
        { text: '能说明幻觉是生成与事实不符的内容', keywords: ['事实', '编造', '虚假', '不符'] },
        { text: '给出至少一种缓解手段', keywords: ['RAG', '知识库', '提示词', '校验', '溯源'] }
      ],
      analysis: '理解幻觉成因（生成式概率输出、知识截止）并掌握 RAG 等缓解手段是应用开发基本功。' },
    { id: 'q208', stageId: 'st201', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在企业智能客服系统中，你会如何设计"何时转人工"的策略？请给出至少两类触发转人工的信号。',
      refAnswer: '常见信号包括：用户明确要求人工（如说出"转人工"等意图词）；机器人连续多轮无法理解或识别到用户不满情绪；涉及退款、投诉、法律风险等高风险业务；同一问题重复多次未解决。转人工时应把对话历史、用户意图摘要一并传给人工坐席，避免用户重复描述。',
      scorePoints: [
        { text: '给出明确转人工触发信号（意图词/情绪/重复失败/高风险业务至少两类）', keywords: ['转人工', '情绪', '重复', '投诉', '高风险', '无法解决'] },
        { text: '提到交接时携带上下文，避免用户重复描述', keywords: ['上下文', '历史', '摘要', '重复描述'] }
      ],
      analysis: '转人工策略是智能客服落地的关键设计点，考察业务规则抽象与用户体验意识。' },
    { id: 'q209', stageId: 'st202', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'LangChain 中的 Retriever（检索器）用于根据查询从知识库中检索相关文档片段。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'Retriever 是 LangChain RAG 流程的核心组件，接收查询字符串并返回相关文档列表。' },
    { id: 'q210', stageId: 'st202', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '在 RAG 流程中，正确的顺序是先对文档做向量化入库，再用文本切分器（TextSplitter）把文档切开。',
      options: ['正确', '错误'], answer: 1,
      analysis: '顺序恰好相反：应先加载文档并切分成 chunk，再对每个 chunk 做向量化入库，最后检索。' },
    { id: 'q211', stageId: 'st202', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'LangChain 中 ChatPromptTemplate 的主要作用是什么？',
      options: ['连接向量数据库', '定义可复用的提示词模板并填充变量', '对模型输出结果做量化', '下载开源大模型权重'], answer: 1,
      analysis: 'ChatPromptTemplate 用于定义带变量的消息模板，运行时填入用户输入、上下文等生成最终提示词。' },
    { id: 'q212', stageId: 'st202', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '对文档做文本切分时，设置 chunk_overlap（块重叠）的主要目的是什么？',
      options: ['减少向量库存储空间', '避免语义信息在块边界被切断，保持上下文连续', '提高大模型的温度参数', '加快 pip 安装速度'], answer: 1,
      analysis: '相邻 chunk 之间保留一定重叠字符，可防止关键句子被切分到两个块中导致检索信息不完整。' },
    { id: 'q213', stageId: 'st202', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'LangChain 中 DocumentLoader 的职责是什么？',
      options: ['把 PDF、网页等不同来源的数据加载为统一的文档对象', '训练向量检索模型', '管理 GPU 显存分配', '对模型输出做 JSON 校验'], answer: 0,
      analysis: 'DocumentLoader 负责从 PDF、Markdown、网页等来源读取内容并转为统一的 Document（内容+元数据）对象。' },
    { id: 'q214', stageId: 'st202', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 LangChain 构建多轮对话应用时，Memory（如 ConversationBufferMemory）的作用是什么？',
      options: ['缓存模型权重文件', '保存历史对话内容，使链具备多轮上下文能力', '压缩训练数据集', '替代向量数据库存储文档'], answer: 1,
      analysis: 'Memory 组件负责记录和注入历史对话，让基于 Chain 的应用能够进行连贯的多轮交互。' },
    { id: 'q215', stageId: 'st202', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于 LangChain 框架中的核心组件？',
      options: ['提示词模板（PromptTemplate）', '输出解析器（OutputParser）', '检索器（Retriever）', '编译器（Compiler）'], answer: [0, 1, 2],
      analysis: 'LangChain 核心组件包括模型接口、提示词模板、输出解析器、链、Memory 与检索器等；编译器不属于该框架。' },
    { id: 'q216', stageId: 'st202', type: 'multiple', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '用 LangChain 搭建 RAG 问答应用时，下列哪些属于该流程中的关键环节？',
      options: ['文档加载与切分', '向量化并存入向量库', '按相似度检索相关片段并拼入提示词', '对全量知识文档不做处理直接塞进每次请求的上下文'], answer: [0, 1, 2],
      analysis: 'RAG 标准流程为加载切分、向量化入库、检索、增强提示、生成；把全量文档塞入上下文不可行且超出窗口限制。' },
    { id: 'q217', stageId: 'st202', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '与直接向大模型提问相比，RAG 方案有哪些优势？请至少说出两点。',
      refAnswer: 'RAG 的优势包括：能让模型基于企业私有或最新资料回答，缓解知识截止与幻觉问题；答案可附带出处便于溯源验证；知识更新只需更新文档库，无需重新训练或微调模型。',
      scorePoints: [
        { text: '提到缓解幻觉/引入私有或最新知识', keywords: ['幻觉', '私有', '最新', '知识更新'] },
        { text: '提到答案可溯源或无需重新训练', keywords: ['溯源', '出处', '引用', '无需训练', '不用微调'] }
      ],
      analysis: 'RAG 相比微调成本低、见效快、可溯源，是企业知识库问答的主流方案。' },
    { id: 'q218', stageId: 'st202', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请描述在 LangChain 中搭建一个最小可用的 RAG 问答链的主要步骤（从原始文档到最终回答）。',
      refAnswer: '主要步骤：1) 用 DocumentLoader 加载文档；2) 用 TextSplitter 切分成适当大小的 chunk；3) 用 Embedding 模型向量化并写入向量库；4) 用户提问时用 Retriever 检索相似片段；5) 通过 PromptTemplate 把问题和检索到的片段组装成提示词；6) 调用大模型生成回答并返回。可用 LCEL 管道符将检索、提示词、模型、输出解析器串成链。',
      scorePoints: [
        { text: '覆盖加载、切分、向量化入库、检索四个前置环节', keywords: ['加载', '切分', '向量', '入库', '检索'] },
        { text: '说明检索结果拼入提示词并调用模型生成', keywords: ['提示词', '拼', '生成', '调用'] },
        { text: '能提到用 Chain/LCEL 串联组件', keywords: ['Chain', 'LCEL', '管道', '串联'] }
      ],
      analysis: '考察对 RAG 全链路的工程化理解，能否把各组件正确组织成端到端流程。' },
    { id: 'q219', stageId: 'st203', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'ReAct 模式让智能体交替进行"思考（Reason）"与"行动（Act）"，即先推理决定下一步，再调用工具并观察结果。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'ReAct 是 Reason + Act 的循环范式，是当前 Agent 最常用的推理执行框架之一。' },
    { id: 'q220', stageId: 'st203', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '给 Agent 配置工具时数量越多越好，工具描述写多简略都不影响调用效果。',
      options: ['正确', '错误'], answer: 1,
      analysis: '工具过多且描述不清晰会显著降低模型选择正确工具的准确率，应保持工具职责单一、描述准确。' },
    { id: 'q221', stageId: 'st203', type: 'judge', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 RAG 流程中，用 rerank 重排序模型对向量召回的候选片段做精排，通常能提升进入上下文的片段质量。',
      options: ['正确', '错误'], answer: 0,
      analysis: '向量召回（粗排）速度快的精度有限，rerank 用更精细的模型对 top 候选重排，可显著改善最终答案质量。' },
    { id: 'q222', stageId: 'st203', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '大模型的 function calling（工具调用）能力指的是什么？',
      options: ['模型直接在服务器上替用户执行代码', '模型输出结构化的函数名与参数，由应用侧执行后把结果回传', '模型自动下载并安装第三方工具', '模型把训练数据导出为函数'], answer: 1,
      analysis: 'function calling 中模型只生成结构化调用意图（函数名+JSON 参数），真正执行在应用侧完成，结果再回传给模型。' },
    { id: 'q223', stageId: 'st203', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '企业知识库问答系统上线后，用户反馈机器人"答非所问"。按排查优先级，最先应该检查什么？',
      options: ['立刻更换参数更大的基座模型', '检查检索召回的文档片段是否与用户问题相关', '重新预训练模型', '把 temperature 调到最高'], answer: 1,
      analysis: 'RAG 答非所问大概率是检索环节问题：召回内容不相关、切分不当或 query 与文档表述差异大，应先看检索结果再考虑换模型。' },
    { id: 'q224', stageId: 'st203', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'RAG 中把 chunk_size（切块大小）设置得过大的主要副作用是什么？',
      options: ['检索永远失败', '单个块包含过多无关内容引入噪声，且易逼近上下文窗口上限', '模型参数量变大', '向量库自动清空'], answer: 1,
      analysis: '块过大会稀释关键信息、引入噪声并占用大量上下文；块过小又会信息碎片化，需权衡选择。' },
    { id: 'q225', stageId: 'st203', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于混合检索（Hybrid Search，如 BM25 关键词检索 + 向量语义检索），下列说法正确的是？',
      options: ['混合检索兼顾关键词精确匹配与语义相似，对专有名词、型号类查询更稳', '混合检索只能用向量检索实现', 'BM25 已经过时，任何场景都应完全弃用', '混合检索就是把两个模型的输出相加'], answer: 0,
      analysis: '向量检索擅长语义但弱于精确匹配，BM25 相反；两者融合（常配合 rerank）能互补提升召回质量。' },
    { id: 'q226', stageId: 'st203', type: 'multiple', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些是缓解大模型幻觉的有效工程手段？',
      options: ['用 RAG 提供真实参考资料并要求模型依据材料回答', '在提示词中限定回答范围，允许模型承认不知道', '对关键结论做引用溯源与人工抽检', '调高 temperature 让模型更自由发挥'], answer: [0, 1, 2],
      analysis: '提供依据、限制范围、允许说不知道、引用溯源都能抑制幻觉；调高温度反而会增加发散和编造概率。' },
    { id: 'q227', stageId: 'st203', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '为 Agent 设计工具（Tool）时，下列哪些属于良好实践？',
      options: ['每个工具职责单一，功能描述和参数说明清晰准确', '对删除数据等高危操作增加确认或限制', '把所有逻辑塞进一个万能工具以减少工具数量', '工具描述随意简写，反正模型会猜'], answer: [0, 1],
      analysis: '清晰的工具描述与单一职责能提高调用准确率，高危操作需确认兜底；万能工具和简略描述都会降低效果。' },
    { id: 'q228', stageId: 'st203', type: 'short', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述 Agent 工具调用（function calling）的基本流程。',
      refAnswer: '基本流程：1) 应用把可用工具的名称、功能与参数定义随请求发给模型；2) 模型根据用户意图输出结构化调用（工具名+参数 JSON）；3) 应用侧解析并实际执行该工具；4) 把执行结果回传给模型；5) 模型基于结果继续推理或生成最终回答。',
      scorePoints: [
        { text: '提到模型输出结构化的工具名与参数', keywords: ['结构化', '参数', 'JSON', '工具名'] },
        { text: '提到应用侧执行并将结果回传给模型', keywords: ['执行', '回传', '结果', '应用'] }
      ],
      analysis: '工具调用是 Agent 落地的核心机制，关键在于模型只"决策"，应用侧负责"执行"。' },
    { id: 'q229', stageId: 'st203', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '为企业知识库 RAG 问答系统设计一套上线前的评测方案，你会关注哪些维度和指标？',
      refAnswer: '可分环节评测：检索环节关注召回率/命中率（正确片段是否进入 top-k）；生成环节关注答案的事实准确率、与参考答案的一致性（如用 LLM 评测或人工评分）；业务维度关注拒答合理性（不该答时不编造）、引用正确率与时延。做法是先构建带标准答案的独立测试集，跑通后人工抽检+自动指标结合，再迭代优化检索与提示词。',
      scorePoints: [
        { text: '区分检索与生成两个环节分别评测', keywords: ['检索', '召回', '命中', '生成', '准确率'] },
        { text: '提到独立测试集与人工/自动结合的评测方式', keywords: ['测试集', '人工', '自动', '评测集'] },
        { text: '提到拒答、溯源或时延等业务指标', keywords: ['拒答', '引用', '溯源', '时延', '延迟'] }
      ],
      analysis: '考察把 RAG 拆成可量化环节的工程评测思维，避免只凭感觉判断好坏。' },
    { id: 'q230', stageId: 'st203', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '智能客服机器人转人工后，如何做到"平滑交接"让用户体验不打断？请从信息传递和流程设计两方面简述。',
      refAnswer: '信息传递方面：把完整对话历史、机器人已识别的用户意图与已做过的处理汇总成摘要，随转接一起给人工坐席，让用户无需重复描述。流程设计方面：转接应即时告知用户排队状态、保留会话上下文使人工接手后可继续同一会话；对排队超时给出兜底方案（留言、回电承诺），避免用户从零重来。',
      scorePoints: [
        { text: '提到传递对话历史与意图摘要', keywords: ['历史', '摘要', '意图', '上下文'] },
        { text: '提到状态告知、同一会话续接等流程设计', keywords: ['排队', '告知', '同一会话', '续接', '兜底'] }
      ],
      analysis: '转人工不是简单切断，考察端到端的用户体验设计意识。' },
{ id: 'q231', stageId: 'st301', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'PyTorch 的 Tensor 在 requires_grad=True 时会记录计算图，支持自动求导。',
      options: ['正确', '错误'], answer: 0,
      analysis: '开启 requires_grad 后，Tensor 上的运算会被记录成计算图，调用 backward() 即可自动计算梯度。' },
    { id: 'q232', stageId: 'st301', type: 'judge', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在推理阶段使用 torch.no_grad() 可以关闭梯度计算，节省显存并加快推理速度。',
      options: ['正确', '错误'], answer: 0,
      analysis: '推理不需要反向传播，用 no_grad（或 inference_mode）跳过计算图记录可显著降低显存占用。' },
    { id: 'q233', stageId: 'st301', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 PyTorch 中，要把一个 Tensor 的形状从 (2, 3) 改为 (6, 1)，最常用的方法是？',
      options: ['tensor.view(6, 1)', 'tensor.append(6)', 'tensor.grad()', 'tensor.backward()'], answer: 0,
      analysis: 'view/reshape 用于改变张量形状，要求总元素数不变；grad、backward 与形状变换无关。' },
    { id: 'q234', stageId: 'st301', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'PyTorch 中调用 loss.backward() 的作用是什么？',
      options: ['执行一轮参数更新', '沿计算图反向传播，计算各张量的梯度', '清空优化器状态', '保存模型检查点'], answer: 1,
      analysis: 'backward() 反向传播计算梯度，参数更新由 optimizer.step() 完成，两者职责不同。' },
    { id: 'q235', stageId: 'st301', type: 'single', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '训练循环中每个 batch 迭代前调用 optimizer.zero_grad() 的原因是？',
      options: ['清零学习率', '防止上一轮计算的梯度累加到本轮梯度上', '重置模型权重', '释放 CUDA 显存'], answer: 1,
      analysis: 'PyTorch 梯度默认累加，若不显式清零，本 batch 的梯度会混入上一批的梯度，导致参数更新错误。' },
    { id: 'q236', stageId: 'st301', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于神经网络中常用的激活函数？',
      options: ['ReLU', 'GELU', 'Sigmoid', 'AdamW'], answer: [0, 1, 2],
      analysis: 'ReLU、GELU、Sigmoid 是激活函数；AdamW 是优化器，Dropout 是正则化手段，均不属于激活函数。' },
    { id: 'q237', stageId: 'st301', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述 PyTorch 自动求导（autograd）机制的基本原理。',
      refAnswer: 'PyTorch 在 requires_grad=True 的张量参与运算时，会动态构建计算图并记录每一步操作。调用 loss.backward() 时沿计算图用链式法则反向传播，自动算出每个叶子张量的梯度并存入其 grad 属性。训练中配合 optimizer.step() 用梯度更新参数，更新前需 zero_grad() 清空旧梯度。',
      scorePoints: [
        { text: '提到计算图与链式法则', keywords: ['计算图', '链式法则', '动态图'] },
        { text: '提到 backward 计算梯度、grad 存储梯度', keywords: ['backward', '梯度', 'grad'] },
        { text: '能联系 zero_grad / step 说明训练流程', keywords: ['zero_grad', 'step', '更新'] }
      ],
      analysis: 'autograd 是 PyTorch 的核心机制，理解计算图才能正确写训练循环和排查梯度问题。' },
    { id: 'q238', stageId: 'st301', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '你训练一个模型时发现 loss 长时间不下降。请给出至少三个可能的排查方向。',
      refAnswer: '常见排查方向：1) 数据问题——数据未归一化、标签错乱、数据量太小或与任务不匹配；2) 模型与超参问题——学习率过大导致震荡或过小导致收敛慢、初始化不当、模型容量不足；3) 代码问题——梯度被意外清零或未回传、loss 计算用错、优化器未 step、标签与预测形状不匹配；4) 观察训练集上的 loss 是否也不降，以区分是欠拟合还是数据/代码缺陷。',
      scorePoints: [
        { text: '提到数据方面（归一化、标签、数据量）', keywords: ['数据', '归一化', '标签', '清洗'] },
        { text: '提到学习率等超参问题', keywords: ['学习率', '超参', '过大', '过小'] },
        { text: '提到代码层面（梯度、loss、形状）问题', keywords: ['梯度', 'zero_grad', '形状', '代码'] }
      ],
      analysis: '考察按数据-超参-代码的分层排查思路，这是深度学习调参的基本功。' },
    { id: 'q239', stageId: 'st302', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Transformer 中的 Self-Attention 机制让序列中的每个 token 都能与序列中其他 token 计算相关性权重，从而建模长距离依赖。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'Self-Attention 通过 Q、K 计算注意力权重并对 V 加权聚合，任意两个位置可直接交互，利于捕捉长距离依赖。' },
    { id: 'q240', stageId: 'st302', type: 'judge', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '位置编码（如 RoPE）的作用是让模型感知 token 的顺序信息，因为注意力计算本身对输入顺序不敏感。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'Self-Attention 对输入集合是置换等变的，不注入位置信息就无法区分词序，位置编码弥补了这一点。' },
    { id: 'q241', stageId: 'st302', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 Self-Attention 中，Query、Key、Value 的正确分工是？',
      options: ['Q 与 K 计算相似度得到权重，再对 V 加权求和', 'Q 直接作为输出结果', 'K 与 V 相乘后与 Q 相加', '三者各自独立输出后拼接'], answer: 0,
      analysis: '注意力分数由 Q 与 K 点积缩放后 softmax 得到，再用该权重对 V 做加权聚合，这是 Attention 的标准计算。' },
    { id: 'q242', stageId: 'st302', type: 'single', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'LoRA 微调的核心思想是什么？',
      options: ['对预训练模型所有参数继续完整训练', '冻结原模型权重，只训练注入的低秩增量矩阵', '把模型压缩成更小的学生模型', '用更长的上下文窗口重新预训练'], answer: 1,
      analysis: 'LoRA 在原权重旁注入低秩分解矩阵（A、B），只训练少量新增参数，大幅降低显存与训练成本。' },
    { id: 'q243', stageId: 'st302', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'QLoRA 相比 LoRA 的主要改进是什么？',
      options: ['把基座模型量化到 4bit 再训练 LoRA 适配器，进一步降低显存需求', '完全去掉 LoRA 适配器', '把训练数据量化到二进制', '改用全参数训练以提升效果'], answer: 0,
      analysis: 'QLoRA 在 LoRA 基础上将冻结的基座权重量化为 4bit 存储，训练时反量化计算，可在消费级显卡上微调大模型。' },
    { id: 'q244', stageId: 'st302', type: 'single', diff: 3, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '对开源大模型做垂直领域 SFT 后，发现其通用能力（数学、常识问答）明显下降。这种现象叫什么？下列哪种缓解方式最合理？',
      options: ['过拟合；删除全部训练数据重新训练', '灾难性遗忘；在训练数据中混入适量通用语料并降低学习率', '梯度爆炸；直接增大 batch size 即可解决', '量化误差；把模型换成 4bit 版本'], answer: 1,
      analysis: '仅用领域数据微调会覆盖通用能力，即灾难性遗忘；混入通用数据、减小学习率、控制训练轮数是常用缓解手段。' },
    { id: 'q245', stageId: 'st302', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 LoRA 微调，下列说法正确的有哪些？',
      options: ['LoRA 训练时基座模型权重保持冻结', 'lora_rank 越大表达能力越强，但可训练参数与显存也随之增加', 'LoRA 适配器可以合并回基座模型，推理时几乎不增加开销', 'LoRA 必须更新基座模型的全部参数才能生效'], answer: [0, 1, 2],
      analysis: 'LoRA 只训练低秩旁路矩阵，rank 控制容量与成本，训练后可合并权重推理；它不需要也不应该全量更新基座参数。' },
    { id: 'q246', stageId: 'st302', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '构建 SFT（指令微调）数据集时，下列做法哪些是正确的？',
      options: ['保证指令任务类型多样，覆盖真实使用场景', '答案内容准确且格式风格一致', '对数据进行清洗，去除低质、重复样本', '数据越多一定越好，无需清洗直接堆量'], answer: [0, 1, 2],
      analysis: 'SFT 数据质量重于数量：多样性、准确性、一致性和清洗缺一不可；盲目堆量反而引入噪声损害效果。' },
    { id: 'q247', stageId: 'st302', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '微调过程中如何判断模型出现过拟合？出现后有哪些应对措施？',
      refAnswer: '判断依据：训练集 loss 持续下降但验证集/测试集 loss 上升，生成结果开始复读训练数据、泛化变差。应对措施：早停（在验证集最优点停止训练）、降低学习率或训练轮数、扩充并多样化训练数据、加入权重衰减等正则手段、必要时减少可训练参数量（如降低 LoRA rank）。',
      scorePoints: [
        { text: '能描述训练/验证 loss 背离等过拟合现象', keywords: ['验证集', '训练集', '上升', '下降', '背离'] },
        { text: '给出早停、降学习率/轮数等至少两条对策', keywords: ['早停', '学习率', '轮数', '正则', '数据'] }
      ],
      analysis: '过拟合识别与处理是微调实操中最高频的问题之一。' },
    { id: 'q248', stageId: 'st302', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请对比全参数微调与 LoRA 微调，并说明各自适合的场景。',
      refAnswer: '全参数微调更新模型全部权重，表达能力最强，但显存和算力开销巨大、训练成本高，适合数据充足、任务与基座差异大且预算充足的情况。LoRA 冻结基座只训练低秩增量，可训练参数通常不到原模型的百分之几，单卡即可训练，适配器小、易于切换与合并，适合资源有限、任务适配性强、需要多任务多版本管理的场景。实践中多数下游任务用 LoRA 即可获得接近全参微调的效果。',
      scorePoints: [
        { text: '说明全参微调成本高、LoRA 显存参数开销小', keywords: ['全参', '显存', '成本', '低秩', '参数量'] },
        { text: '给出两者各自的适用场景', keywords: ['场景', '资源', '多任务', '合并', '预算'] },
        { text: '提到 LoRA 效果通常接近全参微调', keywords: ['接近', '相当', '效果'] }
      ],
      analysis: '考察根据资源与任务约束做技术选型的判断力。' },
    { id: 'q249', stageId: 'st303', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'KV Cache 通过缓存已生成 token 的 Key、Value 张量，避免自回归生成时对历史 token 重复计算，从而显著加速生成。',
      options: ['正确', '错误'], answer: 0,
      analysis: '生成每个新 token 时只需计算新 token 的 Q 与缓存的 K 做 Attention，KV Cache 是推理加速的基础手段。' },
    { id: 'q250', stageId: 'st303', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '模型量化必然导致输出质量严重下降，因此生产环境绝对不能部署量化模型。',
      options: ['正确', '错误'], answer: 1,
      analysis: '合理的量化（如 INT8、INT4）在多数任务上精度损失很小，却能大幅降低显存和成本，生产环境广泛使用。' },
    { id: 'q251', stageId: 'st303', type: 'single', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'vLLM 推理框架提升吞吐与显存利用率的核心技术是？',
      options: ['PagedAttention，对 KV Cache 做分页管理', '提高模型参数量', '把模型转成 ONNX 格式', '禁用 GPU 加速'], answer: 0,
      analysis: 'vLLM 的 PagedAttention 借鉴操作系统分页思想管理 KV Cache，减少显存碎片，支持高并发 continuous batching，大幅提升吞吐。' },
    { id: 'q252', stageId: 'st303', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '对大模型权重做 INT8/INT4 量化的本质是？',
      options: ['降低权重数值精度，用更少比特存储以减少显存与计算开销', '删除模型中不重要的层', '增加训练数据量', '把浮点运算转移到 CPU 上'], answer: 0,
      analysis: '量化是把 FP16/FP32 权重映射到低比特整数表示，换取显存占用和带宽/计算开销的下降。' },
    { id: 'q253', stageId: 'st303', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '模型与并发数等其他条件不变时，下列哪种情况会使推理服务中 KV Cache 的显存占用明显增大？',
      options: ['用户输入的上下文长度变长', '减少模型层数', '降低并发请求数', '缩短输出长度上限'], answer: 0,
      analysis: 'KV Cache 显存与序列长度、并发数、层数、hidden size 等成正比，上下文变长会直接线性推高占用。' },
    { id: 'q254', stageId: 'st303', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '微调完成后要评估模型效果，以下哪种做法最合理？',
      options: ['只看训练集 loss 是否降低', '用独立测试集评估，并结合自动指标与人工抽检', '自己随便问几句感觉不错就行', '只对比模型参数量大小'], answer: 1,
      analysis: '评估必须使用训练时未见过的数据，且自动指标与人工评估结合，才能反映真实泛化与业务效果。' },
    { id: 'q255', stageId: 'st303', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于大模型推理优化的常用手段？',
      options: ['KV Cache', '模型量化（INT8/INT4）', 'continuous batching 动态批处理', '推理时把 temperature 调大'], answer: [0, 1, 2],
      analysis: 'KV Cache、量化、continuous batching、投机解码等都是推理优化手段；temperature 只影响采样随机性，与性能无关。' },
    { id: 'q256', stageId: 'st303', type: 'multiple', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '为大模型应用选型推理部署方案时，应当重点考虑哪些因素？',
      options: ['业务的并发量与延迟要求', '可用的 GPU 显存与硬件预算', '量化后精度损失是否在业务可接受范围内', '模型参数量越大越好，与资源无关'], answer: [0, 1, 2],
      analysis: '部署选型要在并发/延迟、硬件预算、精度可接受度之间权衡，盲目追求最大参数量只会浪费资源。' },
    { id: 'q257', stageId: 'st303', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述模型量化的原理及其优缺点。',
      refAnswer: '量化是把模型权重（及激活）从 FP16/FP32 等高精度浮点映射到 INT8、INT4 等低比特表示，通常通过缩放因子做数值映射。优点：显著降低显存占用和显存带宽压力，推理更快、可在更低端硬件部署；缺点：会带来一定精度损失，极端量化可能损害复杂推理能力，且部分算子需要框架支持。',
      scorePoints: [
        { text: '说明量化的数值映射原理（低比特表示）', keywords: ['低比特', 'INT8', 'INT4', '精度', '映射', '缩放'] },
        { text: '提到优点：省显存、提速、可部署在低端硬件', keywords: ['显存', '速度', '吞吐', '成本'] },
        { text: '提到缺点：精度损失', keywords: ['精度', '损失', '下降'] }
      ],
      analysis: '量化是推理部署的必备知识点，需要辩证理解收益与代价。' },
    { id: 'q258', stageId: 'st303', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '线上基于 vLLM 的推理服务出现吞吐不足或显存 OOM，你会从哪些方面排查和优化？',
      refAnswer: '排查方面：监控 GPU 显存与利用率、请求并发与序列长度分布、是否出现长上下文请求挤占 KV Cache。优化方面：合理设置 max_model_len / gpu_memory_utilization 参数；开启并调优 continuous batching 限制并发批大小；对上下文过长的请求做截断或 RAG 压缩；使用量化模型降低权重显存；必要时扩容实例或做请求限流排队，避免瞬时流量打爆显存。',
      scorePoints: [
        { text: '提到监控显存/利用率与请求特征排查', keywords: ['监控', '显存', '利用率', '并发', '序列长度'] },
        { text: '提到参数调优（max_model_len、gpu_memory_utilization 等）', keywords: ['max_model_len', 'gpu_memory_utilization', '参数', 'batch'] },
        { text: '提到量化、限流或扩容等手段', keywords: ['量化', '限流', '扩容', '截断'] }
      ],
      analysis: '考察推理服务运维排障能力，能否把资源、参数、流量三个层面串起来分析。' },
{ id: 'q259', stageId: 'st401', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'ROS 中节点（Node）是执行计算的基本进程，节点之间主要通过话题（Topic）进行异步通信。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'ROS 把系统拆成多个节点进程，节点通过话题发布/订阅消息解耦通信，这是 ROS 的核心架构。' },
    { id: 'q260', stageId: 'st401', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'ROS 话题通信支持多个发布者与多个订阅者，同一话题可以同时被多个节点发布和订阅。',
      options: ['正确', '错误'], answer: 0,
      analysis: '话题是多对多的发布/订阅模型，典型如多个传感器节点发布数据、多个处理节点订阅同一话题。' },
    { id: 'q261', stageId: 'st401', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 ROS 命令行中，查看当前系统中所有活跃话题的命令是？',
      options: ['rosnode list', 'rostopic list', 'rosbag info', 'catkin_make'], answer: 1,
      analysis: 'rostopic list 列出所有话题，rosnode list 列出节点，rosbag info 查看录制包信息，catkin_make 编译工作空间。' },
    { id: 'q262', stageId: 'st401', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '轮式机器人长时间运行后，里程计（Odometry）显示的位置与真实位置偏差越来越大。造成这种现象的主要原因是？',
      options: ['里程计误差随时间累积（如车轮打滑、地面摩擦变化）', '电机转速过高', '话题消息类型不匹配', 'CPU 占用率过高'], answer: 0,
      analysis: '轮式里程计靠积分推算位姿，打滑、地面不平等误差会不断累积形成漂移，需要 IMU 融合或 AMCL 等定位手段修正。' },
    { id: 'q263', stageId: 'st401', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '想录制机器人一次试跑中所有传感器话题数据，事后再回放分析，应使用哪个工具？',
      options: ['rosbag record', 'rqt_graph', 'roscd', 'rviz'], answer: 0,
      analysis: 'rosbag record 可录制话题消息到文件，之后用 rosbag play 离线回放，是机器人调试与数据复现的标准做法。' },
    { id: 'q264', stageId: 'st401', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于 ROS 的常用命令行工具？',
      options: ['rosnode', 'rostopic', 'rosservice', 'gradle'], answer: [0, 1, 2],
      analysis: 'rosnode、rostopic、rosservice、rosbag、rosparam 等都是 ROS 自带工具；gradle 是 JVM 项目的构建工具，与 ROS 无关。' },
    { id: 'q265', stageId: 'st401', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '调试时发现订阅节点收不到某话题的消息，请给出你的排查思路（至少三步）。',
      refAnswer: '可按以下步骤排查：1) 用 rostopic list 确认话题存在，用 rostopic hz/echo 确认发布端确实在发布且频率正常；2) 用 rosnode info 或 rqt_graph 检查订阅节点是否正确连接到该话题，排查话题名拼写、命名空间不一致；3) 核对发布与订阅两端的消息类型是否一致；4) 检查是否有多机/分布式场景下的 ROS_MASTER_URI、网络隔离问题。',
      scorePoints: [
        { text: '先确认发布端在发（rostopic echo/hz）', keywords: ['rostopic', 'echo', 'hz', '发布'] },
        { text: '检查连接与话题名/命名空间', keywords: ['rqt_graph', 'rosnode', '命名空间', '话题名'] },
        { text: '核对消息类型一致', keywords: ['消息类型', '类型'] }
      ],
      analysis: '话题收不到是 ROS 最高频的排障场景，考察系统化排查而非盲目改代码。' },
    { id: 'q266', stageId: 'st401', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '机器人要去客户现场做演示。请设计一份演示前的现场排障检查清单（至少四项）。',
      refAnswer: '检查清单可包括：1) 硬件检查：电池电量、急停按钮可用、传感器（雷达/相机）安装牢固无遮挡；2) 软件检查：所有节点正常启动、话题数据流正常（用 rqt_graph/rostopic 确认）、定位与地图已就绪；3) 环境检查：现场地面与光照是否与调试环境差异大、网络是否稳定、有无干扰源；4) 兜底预案：准备录制好的回退视频或备份程序、保留日志便于事后分析、演示前完整空跑一遍流程。',
      scorePoints: [
        { text: '覆盖硬件与传感器检查', keywords: ['电池', '急停', '传感器', '安装'] },
        { text: '覆盖软件与数据流检查', keywords: ['节点', '话题', '定位', '地图', '日志'] },
        { text: '提到环境差异与兜底预案', keywords: ['环境', '网络', '备份', '预案', '空跑'] }
      ],
      analysis: '现场排障是机器人工程师的实战能力，考察风险预判与流程化思维。' },
    { id: 'q267', stageId: 'st402', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'SLAM 的目标是让机器人在未知环境中同时估计自身位姿并增量构建环境地图。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'SLAM 即同时定位与建图（Simultaneous Localization and Mapping），定位与建图相互依赖、同时求解。' },
    { id: 'q268', stageId: 'st402', type: 'judge', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'Sim2Real gap 指在仿真中训练好的策略迁移到真实机器人后性能明显下降的现象。',
      options: ['正确', '错误'], answer: 0,
      analysis: '仿真物理、传感、渲染与真实世界存在差异，导致真机表现低于仿真，这就是 Sim2Real gap。' },
    { id: 'q269', stageId: 'st402', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '激光雷达（LiDAR）在机器人感知中的主要作用是什么？',
      options: ['输出周围环境的距离点云，用于建图、定位与避障', '测量机器人内部电池电压', '播放语音提示', '控制电机转速'], answer: 0,
      analysis: '激光雷达通过测距输出点云，是 SLAM 建图定位和实时避障的核心传感器。' },
    { id: 'q270', stageId: 'st402', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '在仿真训练中采用域随机化（Domain Randomization）的主要目的是什么？',
      options: ['让仿真画面更美观', '让策略对真实世界的变化更鲁棒，缩小 Sim2Real 差距', '减少训练所需 GPU 数量', '固定随机种子以便复现'], answer: 1,
      analysis: '训练时随机化物理参数、材质、光照等，迫使策略学到对变化鲁棒的特征，迁移到真机后不易失效。' },
    { id: 'q271', stageId: 'st402', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '机器人自主导航中，全局路径规划与局部路径规划的分工是？',
      options: ['全局规划负责从起点到目标的整体路径，局部规划负责实时避障和动态调整', '两者完全相同，只是名字不同', '全局规划只控制电机，局部规划只控制相机', '局部规划负责建图，全局规划负责语音'], answer: 0,
      analysis: '导航栈分层设计：全局规划基于地图算长路径，局部规划根据实时传感器数据避开动态障碍并跟踪全局路径。' },
    { id: 'q272', stageId: 'st402', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于移动机器人上常见的传感器？',
      options: ['激光雷达', 'IMU 惯性测量单元', '深度相机', '独立显卡'], answer: [0, 1, 2],
      analysis: '激光雷达、IMU、深度相机、编码器等是典型机器人传感器；显卡是计算硬件，不属于感知传感器。' },
    { id: 'q273', stageId: 'st402', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '策略在仿真中成功率很高，部署到真机后成功率大幅下降。请分析至少两个可能原因并给出对应改进措施。',
      refAnswer: '可能原因与措施：1) 物理参数差异（摩擦、质量、延迟）：在仿真中做域随机化，让策略适应参数波动；2) 观测差异（传感器噪声、渲染差距）：在仿真中加入传感器噪声模型、使用真实数据校准；3) 控制延迟与执行误差：建模执行延迟、降低控制频率过拟合；4) 场景覆盖不足：丰富训练场景多样性，并在真机上做小步迭代验证，逐步放宽任务难度。',
      scorePoints: [
        { text: '指出物理/观测/延迟等差异来源', keywords: ['物理', '摩擦', '噪声', '延迟', '观测'] },
        { text: '给出域随机化、加噪声等对应改进', keywords: ['域随机化', '噪声', '校准', '迭代'] }
      ],
      analysis: '考察对 Sim2Real gap 成因的结构化分析与针对性解决能力。' },
    { id: 'q274', stageId: 'st402', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请设计一个"仿真训练到真机部署"的完整实验流程（Sim2Real 迁移），说明每一步的要点。',
      refAnswer: '流程要点：1) 仿真环境搭建：用 Gazebo/Isaac 等搭建与真机一致的模型，标定物理参数；2) 域随机化训练：对质量、摩擦、光照、传感器噪声等随机化，提升策略鲁棒性；3) 仿真验证：在未见过随机化组合的场景中测试成功率，达标后再迁移；4) 真机小规模验证：在受控环境低速运行，记录传感器与控制数据，对比仿真表现定位 gap；5) 迭代改进：针对真机失败案例补充仿真条件重新训练，逐步扩大真机任务难度与场景范围。',
      scorePoints: [
        { text: '包含仿真建模与域随机化训练', keywords: ['仿真', '建模', '随机化'] },
        { text: '包含仿真内验证后再上真机的过渡步骤', keywords: ['验证', '成功率', '迁移'] },
        { text: '包含真机验证与迭代改进闭环', keywords: ['真机', '对比', '迭代', '失败案例'] }
      ],
      analysis: '考察端到端工程流程设计能力，强调先仿真验证再真机渐进迭代的规范。' },
    { id: 'q275', stageId: 'st403', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '强化学习中，奖励（reward）用于评价智能体动作的好坏，智能体的学习目标是最大化长期累积回报。',
      options: ['正确', '错误'], answer: 0,
      analysis: '强化学习通过环境反馈的奖励信号优化策略，目标是最大化累积折扣回报而非单步奖励。' },
    { id: 'q276', stageId: 'st403', type: 'judge', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'reward hacking 指智能体利用奖励函数的设计漏洞获得高奖励，却没有真正完成预期任务。',
      options: ['正确', '错误'], answer: 0,
      analysis: '当奖励函数与真实目标不完全对齐时，智能体常会"钻空子"刷分，这是 RL 训练中的典型风险。' },
    { id: 'q277', stageId: 'st403', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '强化学习中，智能体在某一时刻对环境的感知描述（环境当前情况）称为？',
      options: ['状态（State）', '回合（Episode）', '策略（Policy）', '折扣因子'], answer: 0,
      analysis: '状态是环境当前情况的描述；策略是从状态到动作的映射；回合是一次完整交互过程；折扣因子决定未来回报权重。' },
    { id: 'q278', stageId: 'st403', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '训练清扫机器人时，如果把奖励简单定义为"累计移动距离"，最可能出现的 reward hacking 行为是？',
      options: ['机器人原地打转刷移动距离，而不是认真清扫', '机器人学会说英语', '机器人自动升级固件', '机器人电量消耗变慢'], answer: 0,
      analysis: '奖励与真实目标（清扫覆盖率）错位时，智能体会优化代理指标本身——原地移动即可刷分，这是典型的 reward hacking。' },
    { id: 'q279', stageId: 'st403', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下关于在真实机器人上直接用试错法训练强化学习策略的说法，正确的是？',
      options: ['真实试错训练存在硬件损耗与安全风险，通常先在仿真中训练再迁移', '真机试错训练成本为零，应首选', '仿真训练无法学到任何有用策略', '真机训练一定比仿真训练快一百万倍'], answer: 0,
      analysis: '真机试错慢、危险且损耗硬件，主流做法是仿真训练+Sim2Real 迁移，真机只做微调与验证。' },
    { id: 'q280', stageId: 'st403', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些做法有助于缓解 reward hacking 问题？',
      options: ['让奖励函数尽量贴合真实业务目标', '定期人工检查智能体的实际行为', '对刷分行为加入惩罚项或约束条件', '把所有奖励项系数调大十倍'], answer: [0, 1, 2],
      analysis: '奖励对齐、行为审查、约束惩罚都能缓解漏洞利用；盲目放大奖励系数只会让钻空子的收益同步放大。' },
    { id: 'q281', stageId: 'st403', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '轮式里程计漂移的成因是什么？有哪些缓解手段？',
      refAnswer: '成因：轮式里程计通过编码器积分推算位姿，车轮打滑、地面摩擦不均、轮径误差、机械间隙等都会引入误差并随时间累积，导致漂移。缓解手段：融合 IMU 等多传感器做滤波估计（如卡尔曼滤波/扩展卡尔曼滤波）；使用 AMCL 等基于地图的定位持续修正位姿；改进机械（增大轮子摩擦、定期标定轮径）；在关键位置设置锚点（二维码/特征）复位误差。',
      scorePoints: [
        { text: '指出积分误差累积与打滑等成因', keywords: ['积分', '累积', '打滑', '误差'] },
        { text: '提到多传感器融合或 AMCL 等定位修正', keywords: ['IMU', '融合', '卡尔曼', 'AMCL', '定位'] }
      ],
      analysis: '里程计漂移是移动机器人最经典的工程问题，考察成因分析与系统性解决思路。' },
    { id: 'q282', stageId: 'st403', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '用 SLAM 建图时发现地图出现重影、墙面错位。请分析可能的原因，并给出排查步骤。',
      refAnswer: '可能原因：1) 里程计漂移严重导致位姿估计错误，回环处无法对齐；2) 传感器数据异常（雷达安装松动、标定不准、遮挡或玻璃反射造成噪点）；3) 运动过快导致扫描畸变；4) 场景退化（长走廊等弱特征区域）。排查步骤：先检查传感器安装与标定，用 rviz 查看原始点云是否正常；降低机器人运动速度重新建图；检查里程计是否漂移（直行一段对比真实距离）；必要时改进定位融合或选择特征更丰富的路线重建。',
      scorePoints: [
        { text: '指出里程计漂移或标定/数据异常等原因', keywords: ['里程计', '漂移', '标定', '点云', '安装'] },
        { text: '给出先查传感器再降速重建等排查顺序', keywords: ['rviz', '点云', '降速', '重建', '检查'] },
        { text: '提到场景退化等进阶因素', keywords: ['特征', '走廊', '退化', '回环'] }
      ],
      analysis: '建图质量问题的排查是 SLAM 实战核心，考察从传感器到位姿链路的多层分析能力。' },
{ id: 'q283', stageId: 'st501', type: 'judge', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'C 语言中 volatile 关键字告诉编译器该变量可能被中断、硬件等外部因素修改，编译器不应对其做过度优化（如缓存到寄存器）。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'volatile 禁止编译器把共享变量缓存进寄存器或删除"冗余"读取，常用于中断共享标志、硬件寄存器映射。' },
    { id: 'q284', stageId: 'st501', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: 'C 语言中指针未初始化就解引用是安全的，最多读到 0 值，不会导致程序异常。',
      options: ['正确', '错误'], answer: 1,
      analysis: '未初始化的指针（野指针）指向随机地址，解引用可能读写非法内存导致崩溃或数据损坏，使用前必须初始化并判空。' },
    { id: 'q285', stageId: 'st501', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在 32 位平台上，执行 int a[5]; sizeof(a); 的结果是？',
      options: ['4', '5', '20', '40'], answer: 2,
      analysis: 'sizeof 对整个数组求大小，int 占 4 字节，5 个元素共 20 字节；注意数组作函数参数时会退化为指针。' },
    { id: 'q286', stageId: 'st501', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'C 语言中，函数内部定义的普通局部变量通常存放在哪个内存区域？',
      options: ['栈（stack）', '堆（heap）', '全局数据段', 'Flash 固件区'], answer: 0,
      analysis: '局部自动变量在栈上分配，函数返回时自动释放；malloc 分配的内存在堆上；全局变量在数据段。' },
    { id: 'q287', stageId: 'st501', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '主循环等待一个在中断服务函数中修改的标志变量时，如果不加 volatile，最可能出现的问题是？',
      options: ['编译器优化后主循环只读一次变量，陷入死循环永远感知不到变化', '中断无法触发', '变量会被自动清零', '程序编译报错无法通过'], answer: 0,
      analysis: '编译器可能把标志缓存到寄存器或判定循环条件恒真，导致主循环读不到中断中的修改，这是嵌入式经典易错点。' },
    { id: 'q288', stageId: 'st501', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 C 语言指针的使用，下列说法正确的有哪些？',
      options: ['解引用前应确保指针已初始化或判空', '指针的类型决定了指针运算的步长', 'malloc 分配的内存使用完后应 free 释放', '函数返回后仍可安全使用指向其局部变量的指针'], answer: [0, 1, 2],
      analysis: '指针类型决定加减运算的步长单位；堆内存需手动释放；返回局部变量地址会形成野指针（悬垂指针），是严重错误。' },
    { id: 'q289', stageId: 'st501', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请简述 C 语言中栈（stack）与堆（heap）的区别。',
      refAnswer: '栈由编译器自动分配释放，存放局部变量和函数调用信息，速度快、空间有限（嵌入式栈溢出常见），生命周期随函数结束而结束；堆由 malloc/free 手动管理，空间较大、生命周期由程序员控制，但分配速度较慢且容易产生内存泄漏和碎片。嵌入式开发中栈溢出和堆泄漏都是常见死机原因。',
      scorePoints: [
        { text: '指出栈自动分配、堆手动管理', keywords: ['自动', '手动', 'malloc', 'free'] },
        { text: '提到生命周期或速度/空间差异', keywords: ['生命周期', '速度', '空间', '碎片', '泄漏'] }
      ],
      analysis: '栈与堆的理解是内存问题排查的基础。' },
    { id: 'q290', stageId: 'st501', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '某嵌入式程序偶发性地出现一块数据被莫名改坏。请给出你的定位思路（至少三步）。',
      refAnswer: '定位思路：1) 确定改坏范围与规律：对比正常/异常数据，看是否固定偏移、固定模式，怀疑越界写或踩内存；2) 缩小嫌疑范围：检查嫌疑代码的数组越界、字符串未结束符、指针误用、DMA 长度配置错误；3) 使用工具观测：在数据写入处加断点或数据观察点（watchpoint）、开启栈溢出检测、用硬件调试器看调用栈；4) 版本二分：对比最近改动，回归测试复现，必要时插入哨兵值（magic number）验证是否被越界覆盖。',
      scorePoints: [
        { text: '先分析改坏规律怀疑越界/踩内存', keywords: ['越界', '踩内存', '规律', '偏移'] },
        { text: '提到 watchpoint、调试器等工具手段', keywords: ['watchpoint', '断点', '调试器', '观察点', '哨兵'] },
        { text: '提到检查数组/指针/DMA 等代码嫌疑', keywords: ['数组', '指针', 'DMA', '栈溢出'] }
      ],
      analysis: '内存踩踏是嵌入式最难缠的问题之一，考察方法论而非碰运气。' },
    { id: 'q291', stageId: 'st502', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'NVIC 是 STM32 中的嵌套向量中断控制器，负责管理中断的使能、优先级与分发。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'NVIC 管理所有 Cortex 内核中断源的使能、抢占优先级与子优先级，是中断系统的核心。' },
    { id: 'q292', stageId: 'st502', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: 'UART 是同步串行通信接口，通信时收发双方必须共享一根时钟线。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'UART 是异步通信，不使用时钟线，双方靠约定一致的波特率收发；I2C、SPI 才使用时钟线。' },
    { id: 'q293', stageId: 'st502', type: 'single', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '标准 UART 数据帧由哪些部分组成？',
      options: ['起始位 + 数据位 +（可选校验位）+ 停止位', '地址位 + 时钟位 + 数据位', '同步字 + 包长度 + CRC', '仅数据位'], answer: 0,
      analysis: 'UART 帧结构为：空闲高电平后拉低为起始位，接着数据位（低位先行）、可选奇偶校验位，最后停止位回到高电平。' },
    { id: 'q294', stageId: 'st502', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '串口调试时接收端打印出大量乱码，最常见的原因是？',
      options: ['收发双方波特率或校验位配置不一致', '数据内容本身加密', 'LED 灯闪烁干扰', '程序没有 main 函数'], answer: 0,
      analysis: '波特率不匹配时采样位错位，解码出乱码；此外时钟源配置错误、TX/RX 接反也是常见原因，但波特率不一致最典型。' },
    { id: 'q295', stageId: 'st502', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'I2C 总线使用哪两根信号线？',
      options: ['SDA（数据）和 SCL（时钟）', 'TX 和 RX', 'MOSI 和 MISO', 'VCC 和 GND'], answer: 0,
      analysis: 'I2C 用 SDA 数据线与 SCL 时钟线，两线均为开漏输出需上拉电阻；TX/RX 是 UART，MOSI/MISO 是 SPI。' },
    { id: 'q296', stageId: 'st502', type: 'single', diff: 3, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'I2C 通信中从机异常拉住 SDA 不释放导致总线卡死，常用的恢复方法是？',
      options: ['主机发送最多 9 个 SCL 时钟脉冲，让从机释放 SDA 后重新初始化总线', '直接断开 SDA 改用 UART 通信', '把 SCL 接地强制拉低', '无需处理，总线会自动恢复'], answer: 0,
      analysis: '从机在等待应答或数据时卡住会持续拉低 SDA，主机补发时钟脉冲使从机完成位移释放总线，是经典恢复手段。' },
    { id: 'q297', stageId: 'st502', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '电池供电的物联网设备需要长时间待机，你会从哪些方面进行低功耗设计？请给出至少三类手段。',
      refAnswer: '常用低功耗手段：1) 模式选择：空闲时进入 Sleep/Stop 等低功耗模式，用外部中断（如按键、RTC 定时）唤醒，必要时 Standby 深度休眠；2) 外设与时钟管理：按需开关外设时钟、降低主频、未用引脚配置为模拟输入防漏电；3) 电源与硬件设计：选用低静态电流 LDO/DCDC、断电控制不工作的传感器与通信模块（如不用时切断 GPS/4G）；4) 软件策略：批量收发数据、减少高频轮询改用事件驱动唤醒。',
      scorePoints: [
        { text: '提到低功耗模式与中断唤醒', keywords: ['Stop', 'Sleep', '休眠', '唤醒', '低功耗模式'] },
        { text: '提到时钟/外设管理（降频、关外设）', keywords: ['时钟', '降频', '外设', '关闭'] },
        { text: '提到硬件电源设计或软件策略优化', keywords: ['DCDC', 'LDO', '断电', '轮询', '事件驱动'] }
      ],
      analysis: '低功耗是电池设备的核心设计课题，需软硬件协同：模式选择、时钟门控与电源管理缺一不可。' },
    { id: 'q298', stageId: 'st502', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些部分可能出现在一个 UART 数据帧中？',
      options: ['起始位', '奇偶校验位', '停止位', '时钟位'], answer: [0, 1, 2],
      analysis: 'UART 帧由起始位、数据位、可选校验位、停止位组成；UART 是异步通信，帧中没有时钟位。' },
    { id: 'q299', stageId: 'st502', type: 'multiple', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'I2C 总线通信异常（无 ACK 或波形异常）时，以下哪些排查手段是正确的？',
      options: ['用逻辑分析仪/示波器抓取 SDA、SCL 波形分析时序', '检查总线上拉电阻是否存在且阻值合适', '核对外设的 7 位/8 位地址写法与器件手册一致', '确认 I2C 与 UART 波特率配置一致'], answer: [0, 1, 2],
      analysis: 'I2C 排查关注波形、上拉电阻和地址配置；I2C 不存在波特率概念（速率指 SCL 频率），且与 UART 无关。' },
    { id: 'q300', stageId: 'st502', type: 'short', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '看门狗（Watchdog）的作用是什么？使用时"喂狗"需要注意什么？',
      refAnswer: '作用：看门狗是一个递减计数器，超时未喂狗会触发系统复位，用于检测程序跑飞、死循环等异常并自动恢复运行，提高系统可靠性。喂狗注意事项：喂狗周期要留足余量，不能太频繁也不能超时；喂狗必须放在主流程逻辑正常执行的路径上，绝不能放在定时器中断里——否则主程序卡死时中断仍会喂狗，看门狗失效；要区分独立看门狗与窗口看门狗的适用场景。',
      scorePoints: [
        { text: '说明看门狗用于异常检测并触发复位', keywords: ['复位', '跑飞', '死循环', '恢复', '可靠性'] },
        { text: '指出喂狗不能放在中断、需在主流程正常路径', keywords: ['中断', '主循环', '卡死', '失效'] }
      ],
      analysis: '喂狗位置错误是看门狗失效的最高频原因，考察可靠性设计意识。' },
    { id: 'q301', stageId: 'st503', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'RTOS 与通用操作系统的核心区别在于实时性：RTOS 保证任务在确定的时间内得到响应和执行。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'RTOS 强调确定性的响应时间（硬实时/软实时），而通用 OS 追求平均吞吐，不保证最坏情况延迟。' },
    { id: 'q302', stageId: 'st503', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '在 FreeRTOS 中，多个优先级相同的任务之间完全无法调度，只有优先级不同的任务才能运行。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'FreeRTOS 在抢占式调度下允许同优先级任务按时间片轮转调度（time slicing），同优先级任务可以交替运行。' },
    { id: 'q303', stageId: 'st503', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'RTOS 中信号量（Semaphore）最典型的用途是什么？',
      options: ['用于任务间同步或资源互斥访问', '用于增大程序占用空间', '用于编译代码', '用于配置网络 IP 地址'], answer: 0,
      analysis: '二值信号量常用于任务与中断间同步，互斥量用于保护共享资源；它们解决的是同步与互斥问题。' },
    { id: 'q304', stageId: 'st503', type: 'single', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '在 FreeRTOS 的中断服务函数（ISR）中，正确调用 RTOS API 的方式是？',
      options: ['调用以 FromISR 结尾的专用版本接口', '和任务中一样直接调用普通 API', '在中断里调用所有带阻塞参数的 API 更安全', '中断里不能调用任何函数'], answer: 0,
      analysis: 'ISR 中必须使用 FromISR 版本接口（如 xQueueSendFromISR），普通版本可能引发阻塞和调度错误导致系统崩溃。' },
    { id: 'q305', stageId: 'st503', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '某 FreeRTOS 任务运行一段时间后系统随机死机。怀疑任务栈溢出，以下哪种手段最有助于定位？',
      options: ['用 uxTaskGetStackHighWaterMark 检查各任务栈剩余水位并开启栈溢出检测', '把所有任务优先级调到相同', '增加任务数量稀释问题', '关闭调度器后不再理会'], answer: 0,
      analysis: '栈溢出导致相邻内存被破坏出现随机死机；通过栈高水位统计和栈溢出钩子函数（vApplicationStackOverflowHook）可以定位溢出任务。' },
    { id: 'q306', stageId: 'st503', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '以下哪些属于 RTOS 提供的常见机制？',
      options: ['任务调度', '消息队列（Queue）', '信号量与互斥量', 'DNS 域名解析'], answer: [0, 1, 2],
      analysis: 'RTOS 核心机制包括任务与调度器、队列、信号量、互斥量、软件定时器、事件组等；DNS 是网络协议栈功能，不属于 RTOS 内核机制。' },
    { id: 'q307', stageId: 'st503', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '什么是优先级反转？RTOS 中通常用什么机制解决它？',
      refAnswer: '优先级反转指低优先级任务持有互斥资源，高优先级任务等待该资源而被阻塞，中优先级任务反而抢占低优先级任务运行，导致高优先级任务被间接延后。解决机制：使用互斥量（Mutex）的优先级继承——低优先级任务临时继承等待它的高优先级任务的优先级，尽快释放资源；此外还有优先级天花板协议，以及通过缩短临界区、避免长时间持有共享资源来预防。',
      scorePoints: [
        { text: '正确描述高/中/低优先级任务的阻塞关系', keywords: ['低优先级', '高优先级', '阻塞', '持有', '抢占'] },
        { text: '提到互斥量优先级继承或优先级天花板', keywords: ['优先级继承', '互斥量', 'Mutex', '天花板'] }
      ],
      analysis: '优先级反转是实时系统经典问题，历史上的火星探路者事故即源于此。' },
    { id: 'q308', stageId: 'st503', type: 'short', diff: 3, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '某机器人控制板卡在量产阶段偶发死机，客户现场无法连接调试器。请简述你的分析与定位方案。',
      refAnswer: '方案：1) 现场取证：通过看门狗复位记录、复位来源寄存器判断是复位还是死机，读取保存的日志与最后一次运行状态（黑匣子：把关键状态定期写入 Flash/EEPROM）；2) 增加远程/串口日志与栈回溯：死机时触发 HardFault 处理函数，把 PC、LR、栈内容保存下来便于还原出错位置；3) 统计规律：分析死机是否与特定操作、温度、供电、通信负载相关，对比故障批次；4) 实验室复现：按现场条件做压力/温度/电源波动测试，结合调试器与栈溢出检测定位根因，修复后灰度验证。',
      scorePoints: [
        { text: '提到复位来源、黑匣子日志等现场取证手段', keywords: ['看门狗', '复位', '日志', '黑匣子', 'HardFault'] },
        { text: '提到保存栈回溯/寄存器用于还原现场', keywords: ['栈', '寄存器', 'PC', '回溯', '保存'] },
        { text: '提到规律统计与实验室复现验证', keywords: ['复现', '压力', '温度', '供电', '统计'] }
      ],
      analysis: '量产死机无法在线调试，考察远程取证、黑匣子设计与实验室复现的完整排障体系。' },
{ id: 'q401', stageId: 'st601', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '测试金字塔的核心思想是：单元测试数量最多、执行最快、最稳定，UI 层端到端测试数量应最少。',
      options: ['正确', '错误'], answer: 0,
      analysis: '测试金字塔自下而上为单元测试、接口测试、UI 测试，越往上越慢越贵越不稳定，因此底层用例数量应最多，顶层最少。' },
    { id: 'q402', stageId: 'st601', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '使用等价类划分法设计用例时，只需要覆盖有效等价类，无效等价类可以忽略。',
      options: ['正确', '错误'], answer: 1,
      analysis: '无效等价类往往暴露程序对异常输入处理的缺陷，必须与有效等价类一起覆盖，否则覆盖率不完整。' },
    { id: 'q403', stageId: 'st601', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '对取值范围为 1~100 的整数输入做边界值分析，最典型的一组取值是？',
      options: ['0、1、100、101', '1、50、100', '1、100', '2、50、99'], answer: 0,
      analysis: '边界值围绕边界及其相邻取值设计：0（略小于下界）、1（下界）、100（上界）、101（略大于上界）；50、99 等内部取值不是边界点。' },
    { id: 'q404', stageId: 'st601', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于冒烟测试，下列说法正确的是？',
      options: ['对新版本主流程做快速验证，决定该版本是否值得继续深入测试', '需要覆盖所有功能分支，是耗时最长的测试', '只在项目上线后执行一次', '就是随机乱点系统找崩溃'], answer: 0,
      analysis: '冒烟测试是版本准入测试，验证主流程可用性；B 错在范围，C 错在时机，D 描述的是随机测试不是冒烟。' },
    { id: 'q405', stageId: 'st601', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于缺陷的严重程度（Severity）与优先级（Priority），下列说法正确的是？',
      options: ['严重程度高的缺陷，优先级一定高', '优先级由业务影响与修复安排综合决定，可能与严重程度不一致', '两者含义完全相同，可以混用', '优先级由测试人员随意填写，与业务无关'], answer: 1,
      analysis: '严重程度衡量缺陷对系统的技术影响，优先级衡量修复的紧急程度；一个技术影响小但阻塞主流程收入的缺陷可能严重程度低而优先级高，两者不必一致。' },
    { id: 'q406', stageId: 'st601', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于常用测试用例设计方法的有？',
      options: ['等价类划分', '边界值分析', '场景法', '凭感觉随机乱点'], answer: [0, 1, 2],
      analysis: '等价类、边界值、场景法（以及判定表、正交试验等）是系统化的用例设计方法；随机乱点没有设计依据，无法保证覆盖率。' },
    { id: 'q407', stageId: 'st601', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '一个输入框要求填写 1~100 的整数，请简述你会设计哪些测试点。',
      refAnswer: '有效等价类：1~100 之间的整数（如 50）；无效等价类：小于 1（如 0、-1）、大于 100（如 101）、非整数（如 1.5）、非数字（如 abc）、空输入；再补充边界值：1、100 及其相邻值 0、101，验证系统在边界附近的处理是否正确。',
      scorePoints: [
        { text: '覆盖有效等价类（1~100 内的整数）', keywords: ['有效等价类', '1~100', '正常'] },
        { text: '覆盖无效等价类（越界、非整数、非数字、空值）', keywords: ['无效', '越界', '非数字', '空'] },
        { text: '补充边界值（1、100、0、101 等边界及相邻值）', keywords: ['边界值', '1', '100', '0', '101'] }
      ],
      analysis: '能按有效等价类、无效等价类、边界值三层组织测试点即可得分。' },
    { id: 'q408', stageId: 'st601', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '简述测试金字塔的分层结构及其对自动化测试建设的指导意义。',
      refAnswer: '测试金字塔自下而上分为单元测试、接口测试和 UI 端到端测试：底层单元测试数量最多、运行最快最稳定，中间接口测试次之，顶层 UI 测试数量最少。它指导团队把自动化投入集中在低层：接口与单元测试承担主要回归量，UI 自动化只覆盖核心主流程，从而兼顾覆盖率、速度与维护成本。',
      scorePoints: [
        { text: '说出三层结构（单元/接口/UI）及数量自下而上递减', keywords: ['单元', '接口', 'UI', '金字塔', '最多'] },
        { text: '说明越上层越慢、成本越高、越不稳定', keywords: ['慢', '成本', '稳定', '维护'] },
        { text: '给出投入建议（重心放低层，UI 只覆盖主流程）', keywords: ['接口', '重心', '主流程', '精简'] }
      ],
      analysis: '要点：分层结构、数量比例、投入重心三层缺一不可。' },
    { id: 'q409', stageId: 'st602', type: 'judge', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: 'Selenium 显式等待（WebDriverWait）是在超时时间内轮询等待条件成立，比固定 time.sleep 更稳定高效。',
      options: ['正确', '错误'], answer: 0,
      analysis: '显式等待按条件轮询，元素就绪立即继续；sleep 固定时长远慢，且容易出现等不够或白等的情况。' },
    { id: 'q410', stageId: 'st602', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Pytest 中只要定义了 fixture，所有测试用例都会自动执行它。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'fixture 需要测试函数通过参数名引用、usefixtures 装饰器或 autouse=True 才会生效，默认不会自动执行。' },
    { id: 'q411', stageId: 'st602', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于 Selenium 显式等待正确用法的是？',
      options: ['time.sleep(5) 后直接查找元素', 'WebDriverWait(driver, 10).until(EC.visibility_of_element_located((By.ID, "kw")))', '设置 implicitly_wait 后不做任何判断直接操作', '用 except 捕获异常后无限重试'], answer: 1,
      analysis: '显式等待用 WebDriverWait 配合 EC 条件，条件满足立即返回、超时报错；sleep 是固定等待，隐式等待是全局兜底，无限重试容易死循环。' },
    { id: 'q412', stageId: 'st602', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '脚本点击按钮时抛出 ElementClickInterceptedException，最可能的原因是？',
      options: ['元素被遮罩层等其他元素遮挡，点击被拦截', '浏览器内存不足', '元素的颜色是红色', '网络延迟过高'], answer: 0,
      analysis: '该异常表示点击目标被其他元素拦截，常见于加载中的遮罩、悬浮层；处理方式是等待遮挡元素消失或改用 JS 点击。' },
    { id: 'q413', stageId: 'st602', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Pytest 中测试函数想使用名为 login 的 fixture，正确的做法是？',
      options: ['把 login 写进测试函数的参数列表', '在函数体内 import login', '用 global 声明 login', '让测试类继承 login'], answer: 0,
      analysis: 'Pytest 通过参数名注入 fixture，函数形参写 login 即可获得其返回值；fixture 是函数不是模块，无需 import 也无法继承。' },
    { id: 'q414', stageId: 'st602', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'UI 自动化中 PO（Page Object）模式的主要目的是？',
      options: ['将页面元素与操作封装为对象，页面变化时只需修改一处', '让脚本运行速度翻倍', '完全取代接口测试', '减少测试用例数量'], answer: 0,
      analysis: 'PO 模式把元素定位和页面操作封装成类，页面结构变化时只改对应页面对象，用例不用动，核心收益是可维护性。' },
    { id: 'q415', stageId: 'st602', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于 Selenium 显式等待可使用的等待条件（expected_conditions）的有？',
      options: ['visibility_of_element_located（元素可见）', 'element_to_be_clickable（元素可点击）', 'title_contains（标题包含某文本）', 'implicitly_wait（这是 EC 提供的条件）'], answer: [0, 1, 2],
      analysis: '前三项都是 EC 模块提供的真实等待条件；implicitly_wait 是 driver 的方法，不属于 EC 条件。' },
    { id: 'q416', stageId: 'st602', type: 'multiple', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '搭建可持续维护的自动化测试体系，下列做法合理的有？',
      options: ['分层设计：接口测试承担主要回归，UI 自动化覆盖核心主流程', '用例失败时自动截图并记录日志，便于定位问题', '接入 CI，在代码提交或发版前自动触发回归', '用 UI 自动化完全替代所有手工测试'], answer: [0, 1, 2],
      analysis: '分层、失败信息留存、CI 自动触发是体系建设的常规实践；UI 自动化成本高、覆盖有限，不可能也不应完全替代手工测试。' },
    { id: 'q417', stageId: 'st602', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '简述 Pytest fixture 的作用，并说明 yield 前后代码分别做什么，举一个使用场景。',
      refAnswer: 'fixture 用于封装用例的前置准备与后置清理，测试函数通过参数名引用实现复用。yield 之前的代码是 setup（如启动浏览器、登录、连接数据库），yield 之后的代码是 teardown（如关闭浏览器、释放连接）。例如定义 login fixture 完成登录并返回登录态，多个用例复用，避免重复编写登录逻辑。',
      scorePoints: [
        { text: '说明 fixture 用于前置/后置的封装与复用', keywords: ['前置', '后置', '复用', '封装'] },
        { text: 'yield 前是 setup、yield 后是 teardown', keywords: ['yield', 'setup', 'teardown', '清理'] },
        { text: '给出具体场景（登录态/数据库连接/浏览器初始化等）', keywords: ['登录', '数据库', '浏览器'] }
      ],
      analysis: '抓住 setup、teardown、复用三个关键词即可得分。' },
    { id: 'q418', stageId: 'st602', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '对比 time.sleep、隐式等待与显式等待的区别，并说明实践中应如何选型。',
      refAnswer: 'time.sleep 固定睡眠指定时长，无论元素是否就绪，慢且不稳定；隐式等待是全局设置，查找元素时按超时时间轮询，但无法针对特定条件；显式等待针对具体元素和条件（可见、可点击等）轮询等待，最精准。实践中优先使用显式等待处理动态元素，隐式等待可作全局兜底，避免使用 sleep。',
      scorePoints: [
        { text: '说清三者机制差异（固定时长/全局轮询/条件轮询）', keywords: ['固定', '全局', '条件', '轮询'] },
        { text: '指出 sleep 的缺点（慢、不稳定）', keywords: ['慢', '不稳定', '浪费'] },
        { text: '给出选型结论（优先显式等待，避免 sleep）', keywords: ['显式等待', '优先', '避免 sleep'] }
      ],
      analysis: '能对比三者机制并给出优先显式等待的结论即可。' },
    { id: 'q419', stageId: 'st603', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '大模型的幻觉是指模型输出看似合理但与事实不符的内容，可以通过事实类评测集来度量幻觉率。',
      options: ['正确', '错误'], answer: 0,
      analysis: '幻觉即编造事实，构建含标准答案的事实核对类评测集，统计出现事实错误的回答占比即可得到幻觉率。' },
    { id: 'q420', stageId: 'st603', type: 'judge', diff: 2, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: 'AI 新功能离线评测达标后，可以直接对 100% 用户全量开放，无需小流量灰度观察。',
      options: ['正确', '错误'], answer: 1,
      analysis: '离线评测无法覆盖全部真实场景与用户分布，必须先小流量灰度观察线上质量指标和用户反馈，再逐步放量。' },
    { id: 'q421', stageId: 'st603', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '对 200 条评测问题进行评测，其中 20 条回答出现事实性错误（幻觉），该功能的幻觉率是？',
      options: ['10%', '20%', '90%', '2%'], answer: 0,
      analysis: '幻觉率等于出现幻觉的回答数除以总回答数，20/200 = 10%；其余选项是常见计算口径错误。' },
    { id: 'q422', stageId: 'st603', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '构建 AI 功能评测集时，下列做法最合理的是？',
      options: ['只挑几条一定能通过的好案例', '覆盖典型场景、边界情况与历史 badcase，并随版本迭代持续更新', '评测集建好后永不更新', '只收集客观选择题，不包含开放问答'], answer: 1,
      analysis: '评测集的价值在于代表真实分布并暴露弱点，需覆盖典型与边界场景、沉淀 badcase，并随模型与业务变化持续更新。' },
    { id: 'q423', stageId: 'st603', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '接口自动化测试中，最核心的断言内容是？',
      options: ['只断言 HTTP 状态码为 200', '断言状态码并校验响应中的关键业务字段与数据正确性', '只检查页面渲染效果', '只统计响应时间不看内容'], answer: 1,
      analysis: '状态码 200 不代表业务成功，必须结合响应体中的业务码与关键字段一起断言；页面渲染属于 UI 测试范畴。' },
    { id: 'q424', stageId: 'st603', type: 'multiple', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于 AI 功能上线前合理的评测与发布手段的有？',
      options: ['构建覆盖典型场景与 badcase 的评测集', '设定幻觉率等指标阈值，达标后再放量', '小流量灰度并观察线上指标与用户反馈', '跳过评测直接全量上线，靠用户反馈发现问题'], answer: [0, 1, 2],
      analysis: '评测集、指标阈值、灰度观察是 AI 功能上线的标准三步；跳过评测全量上线会把风险直接转嫁给全部用户。' },
    { id: 'q425', stageId: 'st603', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请为一个智能问答机器人上线前设计简要的评测方案。',
      refAnswer: '先构建评测集：覆盖典型业务问题、边界与诱导问题以及历史 badcase，并制定标准答案或评分标准；再设定指标：幻觉率、回答相关度、拒答合理性等，达到阈值才允许上线；上线采用小流量灰度，观察线上质量与用户反馈，发现的 badcase 回流到评测集持续迭代。',
      scorePoints: [
        { text: '评测集构建（典型+边界+badcase，持续更新）', keywords: ['评测集', 'badcase', '场景', '更新'] },
        { text: '明确指标与阈值（幻觉率、相关度等）', keywords: ['幻觉率', '指标', '阈值', '相关度'] },
        { text: '灰度发布与 badcase 回流迭代', keywords: ['灰度', '回流', '迭代', '小流量'] }
      ],
      analysis: '方案闭环：评测集到指标到灰度到回流。' },
    { id: 'q426', stageId: 'st603', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '版本发布前，冒烟测试与回归测试应如何配合使用？请简述策略。',
      refAnswer: '先跑冒烟测试快速验证登录、下单等主流程是否可用，可用则继续；再执行回归测试覆盖本次变更涉及的模块和核心历史功能，优先自动化执行接口用例、UI 用例覆盖关键路径；冒烟不通过则直接打回版本，避免浪费回归资源。',
      scorePoints: [
        { text: '冒烟先行，验证主流程决定是否继续', keywords: ['冒烟', '主流程', '先行'] },
        { text: '回归覆盖受影响模块与核心功能', keywords: ['回归', '受影响', '核心'] },
        { text: '自动化分层执行，冒烟不过即打回', keywords: ['自动化', '接口', '打回', '分层'] }
      ],
      analysis: '要点：冒烟把关、回归兜底、自动化提效。' },
    { id: 'q427', stageId: 'st701', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'top -Hp <pid> 可以查看指定进程内各线程的 CPU 占用情况。',
      options: ['正确', '错误'], answer: 0,
      analysis: '-H 显示线程模式，-p 指定进程号，两者组合即可看到进程内每个线程的 CPU 占用，是定位高 CPU 线程的标准做法。' },
    { id: 'q428', stageId: 'st701', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '进程处于 D 状态表示不可中断睡眠，通常在等待 IO 完成，此时 kill -9 通常无法立即终止它。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'D 状态的进程阻塞在不可中断的系统调用（多为磁盘或 NFS IO）上，内核不会响应 kill 信号，只有 IO 返回或系统恢复后才能结束。' },
    { id: 'q429', stageId: 'st701', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '发现某 Java 进程 CPU 占用过高，下一步定位具体线程的命令是？',
      options: ['top -Hp <pid> 查看该进程内线程级 CPU', 'df -h 查看磁盘', 'free -m 查看内存', 'netstat -an 查看端口'], answer: 0,
      analysis: 'top -Hp 直接展示进程内各线程的 CPU 占用，找到高 CPU 线程号后可转十六进制在 jstack 中对应；其余命令与 CPU 定位无关。' },
    { id: 'q430', stageId: 'st701', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '收到磁盘空间不足的告警，首先应执行的命令是？',
      options: ['df -h 查看各分区使用率', 'ps aux 查看进程', 'uptime 查看负载', 'history 查看历史命令'], answer: 0,
      analysis: 'df -h 能快速看到哪个分区满了，是磁盘排查的第一步；找到满的分区后再用 du 逐层定位大目录大文件。' },
    { id: 'q431', stageId: 'st701', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'top 输出中 %wa 数值持续很高，说明系统？',
      options: ['CPU 计算非常繁忙', '大量 CPU 时间在等待磁盘/IO 完成', '内存严重不足', '网络出现丢包'], answer: 1,
      analysis: '%wa（iowait）是 CPU 等待 IO 的时间占比，过高说明 IO 是瓶颈，应排查磁盘性能与大量读写的进程。' },
    { id: 'q432', stageId: 'st701', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '排查进程 CPU 占用过高的常用命令有哪些？',
      options: ['top -Hp <pid> 按线程查看', 'pidstat -t 1 按线程统计', 'ps -mp <pid> -o THREAD 查看线程信息', 'df -h 查看磁盘空间'], answer: [0, 1, 2],
      analysis: '三个线程级查看命令都可用于 CPU 定位；df -h 是磁盘空间命令，与 CPU 排查无关。' },
    { id: 'q433', stageId: 'st701', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '服务器负载很高且 top 中 %wa 持续偏高，请简述排查与处理思路。',
      refAnswer: '先确认 IO 瓶颈：看 top 的 %wa，并用 iostat -x 观察磁盘利用率与 await；再用 iotop 或 pidstat -d 定位读写量大的进程；结合业务判断是日志狂写、慢盘还是大量小文件 IO，处理上可优化写入、清理轮转日志、更换高性能盘或限流，处理后持续观察指标恢复情况。',
      scorePoints: [
        { text: '确认 IO 瓶颈（%wa、iostat -x 观察 await）', keywords: ['iostat', '%wa', 'await', 'IO'] },
        { text: '定位 IO 来源（iotop、pidstat -d 找进程）', keywords: ['iotop', 'pidstat', '进程'] },
        { text: '给出处理与预防（优化写入/清理/换盘/监控）', keywords: ['清理', '日志', '扩容', '优化', '监控'] }
      ],
      analysis: '核心：看 available、辨 cache、盯 swap 增长。' },
    { id: 'q435', stageId: 'st702', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '安全基线通常包括按需最小化开放端口、禁用 root 密码远程登录、及时更新补丁等措施。',
      options: ['正确', '错误'], answer: 0,
      analysis: '最小化暴露面、收紧登录方式、及时修补漏洞是安全基线的典型内容，此外还应保留日志审计与告警。' },
    { id: 'q436', stageId: 'st702', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '只要备份任务每天成功执行，就等于业务可以快速恢复，不需要做恢复演练。',
      options: ['正确', '错误'], answer: 1,
      analysis: '备份成功不代表可恢复：备份文件损坏、脚本缺陷、流程不熟都会导致恢复失败或超时，必须定期演练验证 RTO/RPO。' },
    { id: 'q437', stageId: 'st702', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 RTO 与 RPO，下列说法正确的是？',
      options: ['RTO 指可容忍的最大数据丢失量', 'RTO 指从故障发生到业务恢复的最长可接受时间', 'RPO 指恢复操作的人力成本', '两者都与备份策略无关'], answer: 1,
      analysis: 'RTO 是恢复时间目标（多久恢复），RPO 是恢复点目标（能容忍丢多少数据），两者共同决定备份频率与恢复方案设计。' },
    { id: 'q438', stageId: 'st702', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '典型 CI/CD 流水线的正确顺序是？',
      options: ['提交代码 → 自动构建 → 自动测试 → 部署发布', '部署 → 构建 → 测试 → 提交', '测试 → 提交 → 部署 → 构建', '构建 → 提交 → 部署 → 测试'], answer: 0,
      analysis: 'CI/CD 以代码提交为起点，自动构建产物，再跑自动化测试把关，通过后才进入部署发布，越靠前的环节失败成本越低。' },
    { id: 'q439', stageId: 'st702', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '运维常说的监控三层体系通常指哪三层？',
      options: ['主机/系统层、应用与中间件层、业务层', '网线层、网卡层、网络层', '日志层、图形层、报表层', '开发层、测试层、运维层'], answer: 0,
      analysis: '自下而上：主机资源（CPU/内存/磁盘/网络）、应用与中间件（JVM、连接池、响应时间）、业务指标（订单量、成功率），逐层关联才能快速定位故障。' },
    { id: 'q440', stageId: 'st702', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于服务器安全基线实践的有？',
      options: ['按需最小化开放端口与服务', '使用密钥登录并禁止 root 密码直接登录', '定期更新系统与应用补丁', '为方便排障长期关闭所有日志审计'], answer: [0, 1, 2],
      analysis: '收敛暴露面、强化认证、及时补丁是基线核心；关闭日志审计会让安全事件无法追溯，与基线要求背道而驰。' },
    { id: 'q441', stageId: 'st702', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '为什么备份完成后还必须做恢复演练？请结合 RTO/RPO 说明。',
      refAnswer: '备份文件能否用、恢复要多久，只有演练才能验证。通过演练可以测出实际恢复耗时是否满足 RTO（恢复时间目标）、数据损失是否在 RPO（可容忍丢失窗口）之内；还能暴露备份脚本缺陷、流程不熟、文档缺失等问题，并在真实故障前完善预案、明确分工。',
      scorePoints: [
        { text: '演练是验证备份可用性的唯一手段', keywords: ['演练', '可用', '验证', '能否恢复'] },
        { text: '结合 RTO（恢复时间）与 RPO（数据丢失量）衡量效果', keywords: ['RTO', 'RPO', '时间', '丢失'] },
        { text: '暴露流程/脚本问题并完善预案', keywords: ['预案', '流程', '脚本', '分工'] }
      ],
      analysis: '核心：备份不等于可恢复，演练是唯一验证手段。' },
    { id: 'q442', stageId: 'st702', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '线上服务器提示磁盘使用率 100%，请简述处理步骤与预防措施。',
      refAnswer: '先用 df -h 定位满的分区，再用 du 逐层找出大目录大文件（常见为大日志）；能清理的日志与临时文件先清理或压缩，必要时扩容或迁移服务；同时查清增长根因（日志未轮转、程序异常写盘）。预防上配置磁盘使用率告警阈值、配置日志轮转与大小限制。',
      scorePoints: [
        { text: 'df 定位分区、du 定位大文件目录', keywords: ['df', 'du', '大文件', '日志'] },
        { text: '清理/压缩/扩容等处置手段', keywords: ['清理', '扩容', '压缩', '轮转'] },
        { text: '查根因并预防（告警阈值、日志轮转）', keywords: ['告警', '轮转', '根因', '阈值'] }
      ],
      analysis: '套路：定位、清理、查因、防再发。' },
    { id: 'q443', stageId: 'st703', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '容器是镜像的运行实例，容器内产生的写入默认保存在容器可写层，删除容器后这些数据会丢失。',
      options: ['正确', '错误'], answer: 0,
      analysis: '镜像只读，容器在其上叠加可写层；容器删除时可写层一并销毁，需要持久化的数据必须使用数据卷。' },
    { id: 'q444', stageId: 'st703', type: 'judge', diff: 1, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '删除容器后，挂载的数据卷（volume）中的数据也会随之删除。',
      options: ['正确', '错误'], answer: 1,
      analysis: '数据卷独立于容器生命周期，容器删除后数据卷及其数据默认仍保留（需显式指定才删除），这正是数据持久化的意义。' },
    { id: 'q445', stageId: 'st703', type: 'single', diff: 1, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: 'docker run -p 8080:80 的含义是？',
      options: ['容器 8080 端口映射到宿主机 80 端口', '宿主机 8080 端口映射到容器 80 端口', '只开放容器 8080 端口', '由 Docker 随机分配端口'], answer: 1,
      analysis: '-p 后面是宿主端口:容器端口，访问宿主机 8080 会转发到容器 80；顺序写反会导致访问不通。' },
    { id: 'q446', stageId: 'st703', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Dockerfile 中用于指定容器启动时默认执行命令的指令是？',
      options: ['FROM', 'RUN', 'CMD', 'COPY'], answer: 2,
      analysis: 'FROM 指定基础镜像，RUN 在构建期执行命令，COPY 拷贝文件，CMD 定义容器启动默认命令（可被 docker run 参数覆盖）。' },
    { id: 'q447', stageId: 'st703', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '使用 Docker Compose 在后台启动整套编排服务的命令是？',
      options: ['docker compose up -d', 'docker compose ps', 'docker compose down', 'docker compose logs -f'], answer: 0,
      analysis: 'up -d 在后台创建并启动 YAML 中定义的全部服务；ps 查看状态，down 停止并移除，logs 查看日志。' },
    { id: 'q448', stageId: 'st703', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于 Docker 数据卷（volume）挂载，下列说法正确的有？',
      options: ['-v 宿主路径:容器路径 可将宿主目录挂载进容器', '数据卷常用于持久化数据库文件等状态数据', '删除容器后数据卷中的数据通常仍然保留', '挂载数据卷会显著增大镜像体积'], answer: [0, 1, 2],
      analysis: '数据卷把数据存放在宿主或命名卷中，独立于镜像与容器生命周期，不会增大镜像；D 项混淆了可写层与数据卷。' },
    { id: 'q449', stageId: 'st703', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '为 Web 应用编写 Dockerfile，请说明关键步骤与减小镜像体积的做法。',
      refAnswer: '选择合适的基础镜像（如体积更小的 slim/alpine 版本），用 RUN 安装依赖，COPY 拷贝代码并配置 .dockerignore 排除无用文件，EXPOSE 声明端口，用 CMD 指定启动命令；减小体积可合并多条 RUN 减少层数、清理安装缓存、使用多阶段构建只保留运行产物。',
      scorePoints: [
        { text: '关键指令齐全（FROM/RUN/COPY/CMD/EXPOSE）', keywords: ['FROM', 'RUN', 'COPY', 'CMD', 'EXPOSE'] },
        { text: '减小体积手段（合并 RUN、清理缓存、slim 镜像、多阶段构建）', keywords: ['合并', '缓存', 'slim', '多阶段', '体积'] },
        { text: '提到 .dockerignore 排除无用文件', keywords: ['.dockerignore', '排除', 'ignore'] }
      ],
      analysis: '构建流程完整，再加体积优化任意两点即可。' },
    { id: 'q450', stageId: 'st703', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '相比逐条执行 docker run，使用 Docker Compose 有哪些优势？',
      refAnswer: 'Compose 用一份 YAML 声明式描述多个服务及其端口、挂载、环境变量和依赖关系，一条 docker compose up 即可启动整套环境，down 一键清理；服务间通过自定义网络互相访问，配置随文件进版本库，保证多环境一致、便于团队协作与复现。',
      scorePoints: [
        { text: '一份 YAML 声明式管理多服务与依赖', keywords: ['YAML', '声明', '依赖', '服务'] },
        { text: '一条命令批量启动/停止（up/down）', keywords: ['up', 'down', '一键', '批量'] },
        { text: '配置入库保证环境一致、便于复现协作', keywords: ['一致', '版本', '复现', '协作'] }
      ],
      analysis: '要点：声明式、一键编排、环境一致。' },
    { id: 'q451', stageId: 'st801', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'Stable Diffusion 生成图像的本质是从随机噪声出发，在提示词引导下逐步去噪得到图像的过程。',
      options: ['正确', '错误'], answer: 0,
      analysis: '扩散模型正向过程把图像加噪，生成时反向去噪：从随机噪声起步，按提示词条件逐步还原出清晰图像。' },
    { id: 'q452', stageId: 'st801', type: 'judge', diff: 1, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: 'CFG（提示词引导系数）设置得越高，画面就越完全服从提示词，因此越高越好。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'CFG 过高会导致色彩过饱和、画面僵硬失真，并非越高越好，一般在中低区间取值效果更自然。' },
    { id: 'q453', stageId: 'st801', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '采样步数（Steps）对出图的影响是？',
      options: ['步数越多画质必然无限提升', '步数过低去噪不充分画面粗糙，过高则耗时增加而收益递减', '步数只影响图片分辨率', '步数与画质、耗时都无关'], answer: 1,
      analysis: '步数是去噪迭代次数：太少画面未收敛，太多只是浪费时间、收益递减，常用区间在 20~40 左右。' },
    { id: 'q454', stageId: 'st801', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '想在 SD 中复现上一张满意的图，最关键的操作是？',
      options: ['只改提示词，其他随机', '固定相同种子（Seed），并保持模型、采样器、步数、CFG 等参数一致', '每次都使用随机种子', '清理浏览器缓存后重试'], answer: 1,
      analysis: '种子决定初始噪声，模型、采样器、步数、CFG 决定去噪路径，全部一致才能复现；任一变化结果都会不同。' },
    { id: 'q455', stageId: 'st801', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '负面提示词（Negative Prompt）的主要作用是？',
      options: ['正向增强画面细节表现力', '引导模型规避不想要的元素或质量缺陷（如多余肢体、模糊）', '提高图片分辨率上限', '加快生成速度'], answer: 1,
      analysis: '负面提示词描述不希望出现的内容，去噪时被抑制，常用于排除低画质、畸形、水印等问题；不改变分辨率与速度。' },
    { id: 'q456', stageId: 'st801', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于直接影响 SD 出图结果的关键参数的有？',
      options: ['提示词（正向与负面）', '采样器与步数', 'CFG 引导系数', '浏览器窗口的缩放比例'], answer: [0, 1, 2],
      analysis: '提示词、采样器/步数、CFG、种子、模型与出图尺寸都参与生成过程；浏览器缩放只影响查看效果，不参与生成。' },
    { id: 'q457', stageId: 'st801', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请说明写好一组出图提示词的要点（含正面与负面提示词）。',
      refAnswer: '正面提示词按主体+场景动作+风格媒介+画质词的结构组织，描述具体明确，重要词放前面并可用权重语法强调；负面提示词排除不想要的元素与缺陷，如低画质、畸形手、多余肢体、模糊、水印；写完通过小步迭代（换种子或微调词）验证效果，避免堆砌无关词。',
      scorePoints: [
        { text: '结构化描述（主体+场景+风格+画质）', keywords: ['主体', '风格', '画质', '场景', '结构'] },
        { text: '负面提示词排除缺陷元素', keywords: ['负面', '排除', '畸形', '水印', '模糊'] },
        { text: '小步迭代验证而非一次堆词', keywords: ['迭代', '微调', '验证'] }
      ],
      analysis: '正面结构化、负面排缺陷、小步迭代。' },
    { id: 'q458', stageId: 'st801', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '解释 CFG 的含义，并说明设置过高、过低分别会出现什么问题。',
      refAnswer: 'CFG 控制生成时对提示词的服从强度：过低时模型自由发挥，画面与提示词关联弱、容易跑题；过高时过度贴合文本，色彩过饱和、对比失衡、画面僵硬出现瑕疵。一般取中间值（如 5~8），并在具体模型上小范围试验确定。',
      scorePoints: [
        { text: '说清 CFG 是提示词引导/服从强度', keywords: ['引导', '强度', '服从', '提示词'] },
        { text: '过低的后果（不跟提示词、跑题）', keywords: ['低', '跑题', '不跟随', '自由'] },
        { text: '过高的后果（过饱和、僵硬）及常用范围', keywords: ['高', '饱和', '僵硬', '范围'] }
      ],
      analysis: '定义加上高低两个方向的后果即可。' },
    { id: 'q459', stageId: 'st802', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'ControlNet 可以通过线稿、姿态、深度图等条件，对生成图像的结构与版式进行精确控制。',
      options: ['正确', '错误'], answer: 0,
      analysis: 'ControlNet 把参考图的结构信息（边缘、姿态、深度等）作为条件注入生成过程，实现构图与版式的精准控制。' },
    { id: 'q460', stageId: 'st802', type: 'judge', diff: 1, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '局部重绘（inpaint）只能重绘整张图，无法只处理画面中的指定区域。',
      options: ['正确', '错误'], answer: 1,
      analysis: 'inpaint 通过蒙版限定重绘范围，可以只修指定区域（如人脸、手部），其余像素保持不变。' },
    { id: 'q461', stageId: 'st802', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '想让生成图严格遵循给定的海报排版线稿，最合适的 ControlNet 模型类型是？',
      options: ['canny/lineart（边缘与线稿）', 'depth（深度图）', 'tile（细节放大）', '不使用 ControlNet，仅靠提示词描述'], answer: 0,
      analysis: '线稿类模型按边缘轮廓控制构图与版式，最适合海报排版复刻；深度控制空间结构，tile 用于放大补细节，纯提示词无法保证版式精确。' },
    { id: 'q462', stageId: 'st802', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '使用角色 LoRA 时，正确的做法是？',
      options: ['加载后无需任何触发词即可稳定出角色', '按 LoRA 说明书写触发词，并合理设置权重（如 0.6~0.9）', '权重必须拉满到 2 才有效', '同时加载十几个同类 LoRA 互相覆盖'], answer: 1,
      analysis: '多数角色/风格 LoRA 需要触发词激活特征；权重过高易导致画面崩坏，同类 LoRA 大量叠加会互相干扰。' },
    { id: 'q463', stageId: 'st802', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'ADetailer 在出图工作流中的典型用途是？',
      options: ['自动检测人脸等区域并定向重绘修复细节', '给图片添加文字水印', '导出视频文件', '管理模型文件的下载'], answer: 0,
      analysis: 'ADetailer 自动检测人脸/手部等指定区域，再对检测区域做局部重绘，常用于修复小脸崩坏、细节模糊。' },
    { id: 'q464', stageId: 'st802', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '与传统 WebUI 表单式操作相比，ComfyUI 工作流的优势包括？',
      options: ['节点式可视化编排，生成流程一目了然', '工作流可保存与复用，便于团队沉淀与交付', '便于灵活插拔 ControlNet、放大修复等模块', '节点数量越多，出图质量一定越高'], answer: [0, 1, 2],
      analysis: '可视化、可保存复用、模块可插拔是 ComfyUI 的核心优势；出图质量取决于模型与参数，与节点数量无必然关系。' },
    { id: 'q465', stageId: 'st802', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请说明用 ControlNet 保证系列海报版式一致的做法。',
      refAnswer: '先准备版式参考（线稿/边缘图，可由设计稿提取），在 ComfyUI 中接入对应的 canny/lineart ControlNet 节点并加载模型，设置合适权重（过高束缚创意、过低控制不足）；配合统一的提示词与风格 LoRA 保证风格一致，出图后用局部重绘修正文字区与细节，最后固化为可复用的工作流。',
      scorePoints: [
        { text: '准备参考图并选择对应 ControlNet（线稿/边缘类）', keywords: ['线稿', 'canny', 'lineart', '参考', 'ControlNet'] },
        { text: '调节 ControlNet 权重平衡控制与创意', keywords: ['权重', '强度', '平衡'] },
        { text: '配合提示词/LoRA 并固化工作流复用', keywords: ['提示词', 'LoRA', '工作流', '复用'] }
      ],
      analysis: '参考图、模型选择、权重调节、工作流固化四步齐全。' },
    { id: 'q466', stageId: 'st802', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '出图不满意需要抽卡时，如何科学地管理种子与迭代？',
      refAnswer: '固定模型、提示词、采样器、步数、CFG 等参数，只变化种子批量生成若干张进行比较；选中满意结果后记录其种子与全套参数用于复现；在好图基础上用局部重绘修瑕疵、微调提示词小步迭代，而不是每次全部推倒重来，提升效率与可控性。',
      scorePoints: [
        { text: '控制变量：固定其他参数只变种子', keywords: ['固定', '变量', '种子', '批量'] },
        { text: '记录好图的种子与参数便于复现', keywords: ['记录', '复现', '参数'] },
        { text: '在好图基础上局部重绘/微调迭代', keywords: ['局部重绘', 'inpaint', '微调', '迭代'] }
      ],
      analysis: '核心：控制变量、记录复现、小步迭代。' },
    { id: 'q467', stageId: 'st803', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '商业交付前应检查生成内容的版权与授权范围，避免使用名人肖像或受版权保护的形象。',
      options: ['正确', '错误'], answer: 0,
      analysis: '名人肖像与受版权保护的 IP 形象用于商业用途有侵权风险，交付前必须做合规检查并留存授权凭证。' },
    { id: 'q468', stageId: 'st803', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'AI 生成的图片默认可以随意商用，不需要确认模型与平台的授权条款。',
      options: ['正确', '错误'], answer: 1,
      analysis: '不同模型与平台的商用授权条款不同，部分禁止商用或附有限制条件，商用前必须确认授权范围并留存记录。' },
    { id: 'q469', stageId: 'st803', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '客户要求 50 张电商配图保持统一风格，最高效的做法是？',
      options: ['每张随机换风格逐张手调', '训练或选用风格 LoRA，固定工作流与参数批量生成', '全部改用手机实拍', '每张都更换基础大模型'], answer: 1,
      analysis: '风格 LoRA 加固定工作流、种子与参数可批量产出一致风格，效率与一致性都远高于逐张手调或反复换模型。' },
    { id: 'q470', stageId: 'st803', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '出图人物手部畸形，最高效的修复方式是？',
      options: ['整图反复重跑碰运气', '用局部重绘（inpaint）或 ADetailer 定向修复手部', '放弃 AI 全部手绘', '降低图片分辨率掩盖问题'], answer: 1,
      analysis: '手部问题用蒙版限定范围局部重绘或 ADetailer 自动检测修复，保留其余部分，效率最高且不破坏整体构图。' },
    { id: 'q471', stageId: 'st803', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '商业项目中为每张成图记录种子、模型与提示词，主要目的是？',
      options: ['让文件体积更大', '便于后续复现、修改与版本管理', '没有实际意义', '防止客户下载图片'], answer: 1,
      analysis: '记录生成参数才能在客户提出修改时快速复现并微调，也是项目溯源与版本管理的基础。' },
    { id: 'q472', stageId: 'st803', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '商业出图的版权合规检查应包括哪些要点？',
      options: ['避免生成名人肖像或受版权保护的形象用于商用', '确认所用模型与平台的商用授权范围', '保留提示词、种子等生成记录以便溯源', '直接搬用他人成图稍作修改后交付'], answer: [0, 1, 2],
      analysis: '合规检查覆盖内容侧（肖像/IP）、工具侧（模型授权）与过程侧（生成记录溯源）；搬运他人成图属于侵权行为。' },
    { id: 'q473', stageId: 'st803', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请描述一套商业出图的标准流程（从需求到交付）。',
      refAnswer: '先与客户确认需求：用途、尺寸、风格参考与合规边界，制作小样确认方向；定稿后固定工作流（模型/LoRA/参数/种子）批量出图，并用局部重绘统一修瑕；最后做版权合规检查（授权范围、肖像与素材来源）、整理参数记录归档，按规格导出交付。',
      scorePoints: [
        { text: '需求确认与风格小样先行', keywords: ['需求', '小样', '确认', '风格'] },
        { text: '定稿后固化工作流批量出图', keywords: ['固定', '工作流', '批量', '种子'] },
        { text: '合规检查与参数归档交付', keywords: ['合规', '授权', '归档', '交付'] }
      ],
      analysis: '思路：一致性手段、定向修复、参数微调。' },
    { id: 'q475', stageId: 'st901', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '图生视频是以静态图片作为首帧（或首尾帧）来引导视频生成，通常比纯文生视频更可控。',
      options: ['正确', '错误'], answer: 0,
      analysis: '图生视频直接继承图片的画面信息，起点确定，构图与角色可控；纯文生视频从文本生成，随机性更大。' },
    { id: 'q476', stageId: 'st901', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '即梦、可灵等视频生成平台的时长、效果与功能完全一致，选型时不需要对比。',
      options: ['正确', '错误'], answer: 1,
      analysis: '各平台在生成效果、单条时长、一致性能力、首尾帧支持与定价上差异明显，应按项目需求对比选型。' },
    { id: 'q477', stageId: 'st901', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '需要让主角外观与角色设定图保持一致，更合适的生成方式是？',
      options: ['纯文生视频反复抽卡碰运气', '以设定图作为首帧或参考图进行图生视频', '不用 AI 工具', '只提高分辨率设置'], answer: 1,
      analysis: '图生视频直接继承首帧画面信息，角色外观天然一致；纯文生每次随机生成，一致性差且抽卡成本高。' },
    { id: 'q478', stageId: 'st901', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: 'AI 视频创作中说的抽卡是指？',
      options: ['多次生成并从中挑选满意的结果', '购买显卡等硬件', '导出成片', '平台的会员抽奖'], answer: 0,
      analysis: 'AI 生成有随机性，同一参数多次生成如同抽卡，从中挑选满意镜头；控制变量与记录参数可降低抽卡成本。' },
    { id: 'q479', stageId: 'st901', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在即梦、可灵等平台之间选型时，下列哪项不是需要重点考虑的因素？',
      options: ['生成效果与题材风格的匹配度', '单条时长、生成速度与成本', '是否支持首尾帧、参考图等功能', '平台创始人的个人喜好'], answer: 3,
      analysis: '选型围绕效果匹配、时长成本、一致性能力与功能支持展开；创始人喜好与生成质量无关。' },
    { id: 'q480', stageId: 'st901', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列属于 AI 视频制作基本流程环节的有？',
      options: ['剧本与分镜设计', '生成关键帧图片并图生视频', '剪辑、配音配乐与字幕成片', '不做检查把所有片段直接发布'], answer: [0, 1, 2],
      analysis: '标准流程是剧本分镜、关键帧与图生视频、剪辑成片三段；未检查就发布会产生大量废镜头与低质内容。' },
    { id: 'q481', stageId: 'st901', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请描述制作一条 15 秒产品宣传短片的 AI 制作流程。',
      refAnswer: '先写脚本与分镜：明确卖点与开场钩子，把 15 秒拆成 3~5 个镜头；再用文生图/图生图制作每个镜头的关键帧，用图生视频（必要时首尾帧）生成动态片段并抽卡挑选；最后在剪映中按分镜粗剪、卡点配乐、加字幕与配音，导出并检查卖点呈现与画面质量。',
      scorePoints: [
        { text: '脚本分镜与开场钩子设计', keywords: ['脚本', '分镜', '钩子', '卖点'] },
        { text: '关键帧+图生视频生成各镜头', keywords: ['关键帧', '图生视频', '抽卡', '镜头'] },
        { text: '剪辑成片（节奏/音乐/字幕）', keywords: ['剪映', '剪辑', '字幕', '配乐'] }
      ],
      analysis: '流程闭环：分镜、生成、成片。' },
    { id: 'q482', stageId: 'st901', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '首尾帧（关键帧）控制在视频生成中有什么作用？',
      refAnswer: '首帧确定镜头起始画面、尾帧确定结束画面，模型在两帧之间插值过渡，因此镜头运动方向与画面演变更可控；相比纯文生视频的随机生成，能显著提高镜头间衔接与角色场景的一致性，减少抽卡次数、提高成片效率。',
      scorePoints: [
        { text: '首帧/尾帧分别锁定起止画面', keywords: ['首帧', '尾帧', '起始', '结束'] },
        { text: '两帧间过渡更可控、衔接自然', keywords: ['过渡', '衔接', '可控', '插值'] },
        { text: '减少随机性、降低抽卡成本', keywords: ['抽卡', '随机', '效率', '一致性'] }
      ],
      analysis: '作用：锁起止、控过渡、省抽卡。' },
    { id: 'q483', stageId: 'st902', type: 'judge', diff: 1, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '短视频前 3 秒的钩子设计对完播率影响很大，应优先打磨开头。',
      options: ['正确', '错误'], answer: 0,
      analysis: '平台推荐机制下，开头 3 秒决定大部分用户去留，流失数据也集中在此，钩子是影响完播率的第一要素。' },
    { id: 'q484', stageId: 'st902', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '只要提示词写得足够好，多镜头短剧完全不需要参考图或 LoRA，角色也能天然 100% 一致。',
      options: ['正确', '错误'], answer: 1,
      analysis: '文生视频/图每次生成具有随机性，跨镜头角色一致性必须借助参考图、角色 LoRA、首尾帧等手段约束，提示词无法保证 100% 一致。' },
    { id: 'q485', stageId: 'st902', type: 'single', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '要保证多镜头中角色形象一致，最有效的组合是？',
      options: ['每个镜头重新用文字描述角色', '角色设定图做参考图或角色 LoRA，配合首尾帧与固定种子', '每个镜头随机更换模型', '完全靠抽卡碰运气'], answer: 1,
      analysis: '参考图/LoRA 锁定外观特征，首尾帧与固定种子降低随机漂移，这是目前保证角色一致性的主流组合。' },
    { id: 'q486', stageId: 'st902', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '分镜脚本中通常不需要包含的要素是？',
      options: ['镜号与景别', '画面内容与运镜方式', '台词与时长', '剪辑软件安装包的大小'], answer: 3,
      analysis: '分镜表的核心要素是镜号、景别、画面内容、运镜、台词与时长；软件安装包大小与创作内容无关。' },
    { id: 'q487', stageId: 'st902', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '下列哪种开场最符合强钩子设计？',
      options: ['用 10 秒介绍公司发展历史', '开头 3 秒抛出悬念、冲突或直接给出观众利益点', '从片尾字幕倒着播放', '先放 5 秒纯黑屏'], answer: 1,
      analysis: '强钩子的本质是 3 秒内制造悬念、冲突或利益点，让用户有理由继续看；铺垫过长或空白开场都会造成流失。' },
    { id: 'q488', stageId: 'st902', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '剧本分镜阶段应该产出的内容有哪些？',
      options: ['分镜表（镜号、景别、时长、台词）', '角色设定图作为后续一致性参考', '关键帧参考图用于图生视频', '成片发布后的完播率报表'], answer: [0, 1, 2],
      analysis: '分镜表、角色设定图、关键帧参考图都是前期产出；完播率报表属于发布后的运营数据，不是分镜阶段产物。' },
    { id: 'q489', stageId: 'st902', type: 'short', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请为短剧《外卖小哥逆袭学 AI》设计一个前 3 秒钩子，并说明理由。',
      refAnswer: '示例：开头直接给冲突画面与台词——送了三年外卖，我用 AI 一个月涨薪翻倍，配合雨天送餐与敲键盘面试的画面快切。理由：3 秒内抛出身份反差与利益点，制造悬念，吸引目标观众往下看，为完播率打底。',
      scorePoints: [
        { text: '给出具体钩子（冲突/悬念/利益点任一）', keywords: ['冲突', '悬念', '利益', '反差', '3 秒'] },
        { text: '钩子与主题强相关不跑偏', keywords: ['外卖', 'AI', '主题', '相关'] },
        { text: '说明钩子对完播率/吸引力的作用', keywords: ['完播', '留存', '吸引力', '往下看'] }
      ],
      analysis: '评价标准：具体、相关、说得出为什么能留住人。' },
    { id: 'q490', stageId: 'st902', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请描述为短剧搭建角色一致性生成方案的完整思路。',
      refAnswer: '先制作角色设定图（正面/侧面、表情与服装固定），作为统一参考基准；生成时用参考图或角色 LoRA 注入外观特征，配合固定种子与首尾帧控制镜头衔接；逐镜检查脸型、发型、服装是否漂移，不一致的镜头用重绘或重新抽卡修复，并把有效参数沉淀成该角色的固定模板。',
      scorePoints: [
        { text: '先定角色设定图作为基准', keywords: ['设定图', '参考', '基准', '三视图'] },
        { text: '生成时用参考图/LoRA+种子+首尾帧约束', keywords: ['LoRA', '参考图', '种子', '首尾帧'] },
        { text: '逐镜校验并修复漂移、沉淀模板', keywords: ['校验', '重绘', '抽卡', '模板'] }
      ],
      analysis: '基准、约束、校验、沉淀四步齐全。' },
    { id: 'q491', stageId: 'st903', type: 'judge', diff: 1, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '剪映可以对 AI 生成的视频片段进行剪辑、调色、配音与字幕等后期加工。',
      options: ['正确', '错误'], answer: 0,
      analysis: '剪映提供剪辑、转场、调色、文字、配音、配乐等能力，是 AI 视频后期成片的常用工具。' },
    { id: 'q492', stageId: 'st903', type: 'judge', diff: 1, kpIds: [], tags: ['易错'], state: 'published', rejectReason: '', enabled: true,
      stem: '视频完播率低一定是因为时长太长，与开头钩子和节奏无关。',
      options: ['正确', '错误'], answer: 1,
      analysis: '完播率受钩子吸引力、节奏、信息密度等多因素影响，3 秒流失严重时通常优先优化开头与节奏，而非单纯删时长。' },
    { id: 'q493', stageId: 'st903', type: 'single', diff: 2, kpIds: [], tags: ['高频'], state: 'published', rejectReason: '', enabled: true,
      stem: '数据显示观众在视频开头 3 秒内大量流失，最应优先优化的是？',
      options: ['片尾字幕的字体样式', '开头钩子与画面冲击力、节奏', '视频的分辨率参数', '背景音乐的文件格式'], answer: 1,
      analysis: '开头流失说明钩子没有留住人，应优先强化前 3 秒的冲突、悬念或利益点与画面冲击力，其余项与开头流失关系不大。' },
    { id: 'q494', stageId: 'st903', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在推荐流中直接决定用户是否点击进入的核心优化点是？',
      options: ['正片的剪辑节奏', '封面图与标题的吸引力', '渲染帧率设置', '导出的封装格式'], answer: 1,
      analysis: '封面与标题决定点击率（是否点进来），剪辑节奏影响的是进来之后的完播率，渲染参数与点击决策无关。' },
    { id: 'q495', stageId: 'st903', type: 'single', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '关于运营中的 A-B 测试，正确做法是？',
      options: ['同时发两个完全不同主题的视频比较', '对同一内容做两个版本（如不同封面或开头），小流量对比数据后再放量', '每天随机更换风格看运气', '看一次数据就立刻下结论'], answer: 1,
      analysis: 'A-B 测试要求控制变量：只改封面或开头等单一因素、分流量对比，样本足够后再决策；两个不同主题无法归因。' },
    { id: 'q496', stageId: 'st903', type: 'multiple', diff: 2, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '发布运营阶段常见的动作有哪些？',
      options: ['分析完播率、点击率等数据定位问题', '用 A-B 测试对比不同封面或开头', '根据评论区反馈迭代选题与内容', '发布后删除所有数据不看'], answer: [0, 1, 2],
      analysis: '数据诊断、A-B 测试、评论反馈迭代是运营闭环的常规动作；无视数据无法形成迭代。' },
    { id: 'q497', stageId: 'st903', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '在剪映中把 AI 生成的片段加工成成片，请说明主要步骤。',
      refAnswer: '先按分镜顺序整理素材并粗剪，删除废帧、保证叙事连贯；再调整节奏卡点，添加转场、字幕、配音与配乐，突出开头钩子；然后统一调色使 AI 片段色调一致，检查口型与字幕错别字；最后选择合适分辨率与帧率导出，并制作封面与标题。',
      scorePoints: [
        { text: '按分镜整理粗剪、保证连贯', keywords: ['粗剪', '分镜', '顺序', '连贯'] },
        { text: '节奏/转场/字幕/配乐配音', keywords: ['节奏', '字幕', '配乐', '转场', '配音'] },
        { text: '调色统一并导出、做封面标题', keywords: ['调色', '导出', '封面', '标题'] }
      ],
      analysis: '粗剪、精修（节奏/声音/字幕）、调色导出、封面四步。' },
    { id: 'q498', stageId: 'st903', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '请设计一个短视频发布后的数据诊断与迭代方案。',
      refAnswer: '先看核心指标：点击率反映封面标题，完播率及其流失时间点反映钩子与节奏，互动率反映内容共鸣；再定位问题做针对性优化，如 3 秒流失改开头、中段流失压缩节奏；然后用 A-B 测试验证（同内容不同封面/开头分流量对比），把验证有效的经验沉淀成模板应用到后续视频。',
      scorePoints: [
        { text: '明确核心指标与诊断含义（完播/点击/互动）', keywords: ['完播率', '点击率', '互动', '流失'] },
        { text: '针对性优化（钩子/节奏/封面标题）', keywords: ['钩子', '节奏', '封面', '标题', '优化'] },
        { text: 'A-B 测试验证并沉淀经验', keywords: ['A-B', 'A/B', '对比', '沉淀', '模板'] }
      ],
      analysis: '诊断、归因、优化、A-B 验证的闭环。' },
    { id: 'q474', stageId: 'st803', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '客户反馈生成的角色脸部不像设定图，请给出迭代解决思路。',
      refAnswer: '检查角色一致性手段是否到位：优先使用角色 LoRA 或人脸参考图增强特征，配合固定种子减少随机性；对已生成的图用局部重绘或 ADetailer 定向修脸，逐步逼近设定；若整体都不像，可调整 LoRA 权重、补充触发词或重做角色设定图后再批量生成。',
      scorePoints: [
        { text: '用角色 LoRA/参考图强化角色特征', keywords: ['LoRA', '参考图', '特征', '一致性'] },
        { text: '局部重绘/ADetailer 定向修脸', keywords: ['局部重绘', 'inpaint', 'ADetailer', '修脸'] },
        { text: '固定种子并调权重/触发词微调', keywords: ['种子', '权重', '触发词', '微调'] }
      ],
      analysis: '思路：一致性手段、定向修复、参数微调。' },
    { id: 'q434', stageId: 'st701', type: 'short', diff: 3, kpIds: [], tags: [], state: 'published', rejectReason: '', enabled: true,
      stem: '简述用 free -h 分析内存状况的要点，以及何时需要关注 swap。',
      refAnswer: 'free -h 中重点关注 available（真正可供新进程使用的内存），buff/cache 是系统缓存、可回收，不算被吃掉；used 持续接近总量且 available 很低说明内存紧张。当 swap 的 used 不断增长，说明物理内存不足、系统在换页，会明显拖慢性能，需要排查内存泄漏或扩容。',
      scorePoints: [
        { text: '关注 available 而非只看 free', keywords: ['available', 'free -h'] },
        { text: '理解 buff/cache 是可回收缓存', keywords: ['buff', 'cache', '缓存', '回收'] },
        { text: 'swap 持续增长说明物理内存不足', keywords: ['swap', '不足', '换页', '泄漏'] }
      ],
      analysis: '核心：看 available、辨 cache、盯 swap 增长。' },
  ];

  /* ---------------- 维度字典 / 面试模板 / 面试题库（含 topic，结论 111） ---------------- */
  const dimensions = [
    { id: 'd1', name: '基础与原理', enabled: true },
    { id: 'd2', name: '工程实践与编码', enabled: true },
    { id: 'd3', name: '系统设计与架构', enabled: true },
    { id: 'd4', name: '项目深度与真实贡献', enabled: true },
    { id: 'd5', name: '排查与调试', enabled: true },
    { id: 'd6', name: '表达与沟通', enabled: true }
  ];
  const templates = [
    { id: 'tpl1', name: 'Java 后端校招面试', subId: 'sub1', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl2', name: 'AI 应用与智能体开发面试', subId: 'sub2', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl3', name: 'AI 大模型开发面试', subId: 'sub3', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl4', name: 'AI 具身智能机器人开发面试', subId: 'sub4', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl5', name: 'AI 嵌入式_机器人开发面试', subId: 'sub5', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl6', name: 'AI 测试面试', subId: 'sub6', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl7', name: 'AI 运维面试', subId: 'sub7', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl8', name: 'AI 视觉设计面试', subId: 'sub8', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } },
    { id: 'tpl9', name: 'AI 视频与短剧创作面试', subId: 'sub9', enabled: true, weights: { d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, d6: 1 } }
  ];
  const interviewQuestions = [
    { id: 'iv1', subId: 'sub1', dimId: 'd1', diff: 1, kpIds: ['k5'], topicId: 't1', tags: [], enabled: true, source: 'manual', stem: '请解释面向对象的三大特性，并各举一个你实际使用过的场景。', refAnswer: '封装：隐藏内部细节，只暴露必要接口，如把订单状态流转封装在领域对象里；继承：复用父类能力，如 BasePage 沉淀公共页面逻辑；多态：同一接口不同实现，如支付渠道接口下有微信、支付宝两种实现。', keys: ['封装', '继承', '多态', '场景'] },
    { id: 'iv2', subId: 'sub1', dimId: 'd1', diff: 2, kpIds: ['k1', 'k3'], topicId: 't1', tags: ['高频'], enabled: true, source: 'manual', stem: 'HashMap 和 ConcurrentHashMap 的区别是什么？ConcurrentHashMap 在 JDK 8 中如何保证线程安全？', refAnswer: 'HashMap 非线程安全，并发下扩容或 put 可能丢数据；ConcurrentHashMap 线程安全。JDK 8 放弃分段锁，采用 CAS + synchronized 锁单个桶头节点，读操作无锁，扩容支持多线程协助迁移。', keys: ['线程安全', 'CAS', 'synchronized', '分段锁', '桶'] },
    { id: 'iv11', subId: 'sub1', dimId: 'd1', diff: 3, kpIds: ['k11'], topicId: 't3', tags: [], enabled: true, source: 'manual', stem: '谈谈 JVM 运行时内存区域与 Java 内存模型（JMM）的区别。', refAnswer: '运行时内存区域是 JVM 的物理划分（堆、栈、方法区、程序计数器等）；JMM 是并发层面的抽象规范，定义主内存与工作内存的可见性、有序性约束，volatile 与 synchronized 的语义都由 JMM 定义。一个偏「内存怎么划分」，一个偏「多线程怎么看到彼此的写入」。', keys: ['物理', '抽象', '可见性', '主内存', '工作内存', 'volatile'] },
    { id: 'iv3', subId: 'sub1', dimId: 'd2', diff: 2, kpIds: ['k4'], topicId: 't8', tags: [], enabled: true, source: 'manual', stem: '你在项目中是如何统一处理异常的？说一下你的全局异常处理方案。', refAnswer: '自定义业务异常类（含错误码）+ @RestControllerAdvice 全局捕获；业务层只抛业务异常，未知异常统一兜底为 500 并打日志告警；响应体统一 code/message/data 结构，错误码表集中维护，避免魔法数字散落各处。', keys: ['ControllerAdvice', '统一', '错误码', '日志', '业务异常'] },
    { id: 'iv12', subId: 'sub1', dimId: 'd2', diff: 1, kpIds: ['k17'], topicId: 't4', tags: [], enabled: true, source: 'md', stem: '日常写 SQL 你会注意哪些规范？为什么大表禁止 select *？', refAnswer: '只查需要的列，避免 select *：① 减少网络与内存开销；② 可能导致无法走覆盖索引而回表；③ 表结构变更时容易引发隐式问题。另外注意：避免在索引列上用函数、大分页用游标方式、写清 where 条件并确认索引。', keys: ['覆盖索引', '回表', '网络', '字段', '分页'] },
    { id: 'iv4', subId: 'sub1', dimId: 'd3', diff: 3, kpIds: ['k23'], topicId: 't7', tags: [], enabled: true, source: 'manual', stem: '让你设计一个短链接服务（如把长 URL 变成短码），你会怎么设计接口与存储？', refAnswer: '接口：POST /shorten 创建短链、GET /s/{code} 302 跳转。存储：短码由发号器（自增或号段）生成后 base62 编码，DB 存映射并建唯一索引，前面加 Redis 缓存热点映射；跳转接口 QPS 高，用缓存 + 布隆过滤器防穿透；再考虑过期策略与访问统计的异步落库。', keys: ['302', '发号器', 'base62', '缓存', '唯一索引', '布隆'] },
    { id: 'iv5', subId: 'sub1', dimId: 'd3', diff: 2, kpIds: ['k17'], topicId: 't7', tags: [], enabled: true, source: 'manual', stem: '一个接口响应很慢，你会从哪些方向去排查和优化？', refAnswer: '先定位慢在哪一层：链路追踪或日志看耗时分布；数据库看慢 SQL 与执行计划、是否缺索引；缓存看命中率与穿透；下游看 RPC 超时；应用看 GC 与线程池排队。优化按收益排序：加索引/改 SQL、加缓存、异步化、水平扩容。', keys: ['慢 SQL', '索引', '缓存', '命中率', 'GC', '线程池', '链路'] },
    { id: 'iv6', subId: 'sub1', dimId: 'd4', diff: 2, kpIds: ['k22'], topicId: 't8', tags: [], enabled: true, source: 'manual', stem: '介绍一个你最有参与感的项目：你负责的部分、遇到的最大困难，以及你是怎么解决的。', refAnswer: '考察真实参与度：能用 STAR 结构说清背景、自己负责的模块、量化的结果；困难要具体（如某次线上事务不一致问题），解决方案要有排查过程与验证手段，而不是背概念。', keys: ['负责', '困难', '解决', '结果', '量化'], followups: ['这个模块当时的流量或数据量大概是什么水平？', '如果让你现在重构它，你会优先改哪一块？为什么？'] },
    { id: 'iv7', subId: 'sub1', dimId: 'd5', diff: 2, kpIds: ['k6', 'k8'], topicId: 't2', tags: [], enabled: true, source: 'manual', stem: '线上服务 CPU 突然飙升到 100%，你的排查步骤是什么？', refAnswer: '① top 找到占用高的进程与线程（top -Hp）；② 把线程号转 16 进制；③ jstack dump 后定位到具体线程栈，看是业务死循环、正则回溯还是 GC 线程频繁回收；④ 若是 GC 问题再结合 jstat 看回收频率与内存水位。', keys: ['top', 'jstack', '线程', 'GC', '死循环', '16 进制'] },
    { id: 'iv8', subId: 'sub1', dimId: 'd5', diff: 3, kpIds: ['k12', 'k14'], topicId: 't3', tags: [], enabled: true, source: 'md', stem: '如果一次 Full GC 频繁，你会关注哪些指标、怎么定位？', refAnswer: '关注：Full GC 频率与耗时、老年代占用增长速率、晋升速度、Metaspace 水位。手段：jstat -gcutil 看趋势，jmap dump 后用 MAT 看老年代大对象与引用链，判断是内存泄漏、缓存无界、还是堆太小；再决定修复代码或调整堆参数。', keys: ['jstat', '老年代', '晋升', 'MAT', '泄漏', '频率'] },
    { id: 'iv9', subId: 'sub1', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '如果同事对同一个技术方案和你意见不一致，你会怎么处理？请举一个例子。', refAnswer: '先对齐目标与约束再争论方案：把两案的优劣列成对比（性能、成本、可维护性），用数据或小实验说话；必要时请第三方评审，决策后即使保留意见也全力执行。考察的是开放心态与就事论事。', keys: ['对齐', '目标', '对比', '数据', '执行'] },
    { id: 'iv10', subId: 'sub1', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'md', stem: '请用一分钟向完全不懂技术的人解释什么是接口（API）。', refAnswer: '好的解释要有类比：接口像餐厅的点菜窗口——顾客不用知道后厨怎么做，只要按菜单点单，窗口按时把菜端出来；菜单规定了能点什么（参数）和会上什么（返回结果）。重点考察换位表达能力，不能堆术语。', keys: ['类比', '菜单', '不用知道', '返回', '点单'] },
    /* —— AI应用与智能体开发（sub2，6 维度 × 2 题） —— */
    { id: 'iv101', subId: 'sub2', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请解释什么是大语言模型（LLM），它和传统聊天机器人有什么区别？', refAnswer: 'LLM 是在海量文本上预训练的 Transformer 生成模型，按上下文逐 token 生成回答；与传统规则/检索机器人相比，具备通用语言理解与生成、上下文学习与推理能力，但也存在幻觉与知识截止问题。', keys: ['预训练', 'Transformer', '上下文', '生成', '幻觉'] },
    { id: 'iv102', subId: 'sub2', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '请解释提示词工程中的少样本提示（Few-shot）与思维链（CoT），并说明各自的适用场景。', refAnswer: 'Few-shot 在提示词中给出若干输入输出示例，让模型模仿格式与口径，适合格式化抽取与风格控制；CoT 引导模型分步推理后再给结论，适合数学、逻辑与多步分析任务；两者可以组合使用。', keys: ['少样本', '示例', '思维链', '分步', '推理'] },
    { id: 'iv103', subId: 'sub2', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '用 LangChain 构建一个 RAG 问答应用的完整链路是怎样的？说说每一步的作用。', refAnswer: '文档加载与切分 → 向量化入库（Embedding + 向量库）→ 相似度检索 Top-K → 组装 Prompt（系统指令 + 检索上下文 + 用户问题）→ LLM 生成 → 引用溯源；切分粒度决定召回质量，检索上下文要控制长度。', keys: ['切分', 'Embedding', '向量库', '检索', 'Prompt', '溯源'] },
    { id: 'iv104', subId: 'sub2', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '你平时如何调试一个输出不稳定的 AI 应用？说说你的手段。', refAnswer: '固定温度与系统提示词复现问题；用结构化日志记录 Prompt 与输出；加输出格式校验与失败重试；对关键环节建评测集做回归验证。', keys: ['温度', '日志', '校验', '重试', '评测'] },
    { id: 'iv105', subId: 'sub2', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '设计一个企业知识库问答系统，要求答案带引用来源，你会怎么做？', refAnswer: '文档管道（解析/清洗/切分/向量化）+ 混合检索（关键词 + 向量）+ 重排序；生成时要求模型只基于检索内容作答并输出引用编号；按文档权限过滤；建立评测集与坏例回流机制持续迭代。', keys: ['切分', '混合检索', '重排', '引用', '权限', '评测'] },
    { id: 'iv106', subId: 'sub2', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '设计一个智能客服机器人，如何决定什么时候转人工？', refAnswer: '置信度低或意图识别兜底时转；用户明确要求人工、情绪激烈时立即转；连续两轮未解决问题转；投诉/退款等高风险业务直接转；转人工时携带对话上下文摘要，避免用户重复描述。', keys: ['置信度', '意图', '情绪', '转人工', '上下文'] },
    { id: 'iv107', subId: 'sub2', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍一个你做过的 AI 应用项目：你的角色、最大的难点和怎么解决的。', refAnswer: '考察真实参与度：能按 STAR 结构说清背景、自己负责的模块、量化效果（准确率/耗时/成本）；难点要具体（幻觉、延迟、成本），解决动作要有验证手段而不是「调了调提示词」。', keys: ['负责', '难点', '解决', '量化', '效果'] },
    { id: 'iv108', subId: 'sub2', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '你在 AI 项目里踩过最深的坑是什么（幻觉/成本/延迟等）？当时怎么复盘的？', refAnswer: '期望点名一类具体问题并给出体系化解法：幻觉用引用约束 + 事实校验；成本用缓存 + 小模型路由；延迟用流式输出 + 并行检索；复盘要有前后数据对比与防复发措施。', keys: ['幻觉', '成本', '延迟', '缓存', '复盘'] },
    { id: 'iv109', subId: 'sub2', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '上线后用户反馈 AI 回答经常跑题，你的排查步骤是什么？', refAnswer: '先聚类坏例找模式，根因通常分三类：检索没召回对内容、提示词约束不足、模型随机性；检查检索命中率与上下文相关性；审查系统提示词与温度；修复后用评测集回归并灰度上线。', keys: ['坏例', '聚类', '检索', '提示词', '灰度'] },
    { id: 'iv110', subId: 'sub2', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是模型幻觉？有哪些常见的缓解手段？', refAnswer: '幻觉指模型生成看似合理但事实错误的内容。缓解手段：用 RAG 提供事实依据、要求输出引用来源、降低温度、输出格式约束与事实校验、关键场景保留人工审核。', keys: ['事实', 'RAG', '引用', '温度', '校验'] },
    { id: 'iv111', subId: 'sub2', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '如果产品经理要求一个你评估为「当前模型做不到」的功能，你会怎么沟通？', refAnswer: '先拆解需求背后的真实目标；用演示与数据说明当前能力边界；给出可落地的替代方案与分期路径；对齐预期后书面确认，避免反复。', keys: ['目标', '边界', '演示', '替代', '预期'] },
    { id: 'iv112', subId: 'sub2', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请用一分钟向完全不懂技术的客户解释什么是 AI 智能体（Agent）。', refAnswer: '类比：智能体像一个能自己动手的数字助理——不只回答问题，还能自己查资料、调用工具、分步骤把任务做完；比如你说「帮我订机票」，它会自己去查航班、比价、下单。重点考察类比能力与去术语化表达。', keys: ['类比', '工具', '任务', '分步', '自主'] },
    /* —— AI大模型开发（sub3） —— */
    { id: 'iv113', subId: 'sub3', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '请解释 Transformer 的自注意力机制（Self-Attention）。', refAnswer: '每个词生成 Q/K/V 三个向量，用 Q·K 相似度对 V 加权聚合，实现全局依赖建模；多头并行捕捉不同子空间的特征；相比 RNN 可以完全并行训练，这是大模型能规模化的基础。', keys: ['Q', 'K', 'V', '注意力', '多头', '并行'] },
    { id: 'iv114', subId: 'sub3', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '预训练、继续预训练（CPT）与指令微调（SFT）的区别是什么？', refAnswer: '预训练在海量无标注语料上做下一词预测，建立通用能力；继续预训练在领域语料上接着训，注入领域知识；SFT 用指令-回答对教模型遵循指令，常配 LoRA 等参数高效方法，数据量小得多。', keys: ['预训练', '领域', '指令', 'SFT', 'LoRA'] },
    { id: 'iv115', subId: 'sub3', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '什么是 LoRA 微调？相比全量微调的优劣是什么？', refAnswer: '冻结原模型权重，只训练旁路的低秩矩阵来承载增量，可训练参数降到千分之一量级；优点是显存省、可插拔、易回滚；缺点是能力上限略低于全量微调，适合任务适配而非大规模知识注入。', keys: ['低秩', '冻结', '显存', '插拔', '任务'] },
    { id: 'iv116', subId: 'sub3', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '你会用什么工具和流程做一次模型微调实验？', refAnswer: '数据清洗与统一为指令对格式 → 划分评测集 → 选基座与参数高效方法（LoRA/QLoRA）→ 小规模试跑看 loss 与生成样例 → 调超参完整训练 → 评测集对比基座与上一版。', keys: ['数据', '评测集', 'LoRA', '超参', '对比'] },
    { id: 'iv117', subId: 'sub3', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '你要设计一个支持多模型、高并发的模型推理服务，说说整体架构。', refAnswer: '网关层做路由、鉴权与限流；推理层按模型池部署，用 vLLM 等引擎做 continuous batching 与 PagedAttention 提吞吐；缓存层复用相同请求；监控 QPS/时延/GPU 利用率并按负载扩缩容；大小模型分级路由控制成本。', keys: ['网关', 'batching', 'vLLM', '缓存', '扩缩容', '路由'] },
    { id: 'iv118', subId: 'sub3', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '如何评估一个大模型微调后的效果？说说你的评测方案。', refAnswer: '自动评测（评测集准确率/LLM 打分）与人工抽检双轨；对齐业务指标而非只看 benchmark；与基座和上一版本做回归对比防止能力倒退；上线前 A/B 小流量验证。', keys: ['评测集', 'LLM 打分', '人工', '回归', 'A/B'] },
    { id: 'iv119', subId: 'sub3', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你参与过的一次模型训练/微调项目：目标、你的职责、结果。', refAnswer: '考察真实度：数据规模与来源要说得清；遇到的具体问题（过拟合、灾难性遗忘、数据泄漏）要有细节；解决动作与量化对比（评测分提升多少、坏例率下降多少）。', keys: ['数据', '问题', '解决', '量化', '对比'] },
    { id: 'iv120', subId: 'sub3', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '微调后模型在通用任务上明显变差了，可能是什么原因？怎么处理？', refAnswer: '典型的灾难性遗忘：SFT 数据分布太窄或学习率过高。处理：混入通用语料回放、降低学习率与 epoch、减小 LoRA 秩、用评测集分别监控通用与领域能力，定位是「学偏了」还是「学没了」。', keys: ['遗忘', '数据分布', '学习率', '回放', '评测'] },
    { id: 'iv121', subId: 'sub3', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '推理服务出现显存溢出（OOM），你的排查思路是什么？', refAnswer: '看并发与 batch 是否超过配置上限；检查 KV Cache 占用与最大序列长度设置；考虑量化（INT8/INT4）或降低 max batch；用显存分析工具定位泄漏；长上下文场景做拆分或滑动窗口。', keys: ['并发', 'KV', '量化', 'batch', '上下文'] },
    { id: 'iv122', subId: 'sub3', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '训练时 loss 一直不下降，你会检查哪些方面？', refAnswer: '先查数据（格式错、重复、脏数据、标签错位）；再看学习率与 warmup 配置；确认梯度正常流动（溢出/clip 设置）；观察 loss 是否在正常波动区间；最后评估任务是否超出当前模型容量。', keys: ['数据', '学习率', '梯度', 'warmup', '格式'] },
    { id: 'iv123', subId: 'sub3', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请向非技术的管理层解释「微调」和「提示词优化」该怎么选。', refAnswer: '用类比与成本视角：提示词优化像「用好员工的使用手册」，快而便宜，适合通用模型已具备的能力；微调像「送员工去培训班」，深而贵，适合固定领域与固定格式；建议先试提示词，不够再微调，用评测数据支撑决策。', keys: ['成本', '类比', '数据', '分期', '适合'] },
    { id: 'iv124', subId: 'sub3', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '团队对「要不要上量化」意见不一致，你怎么推进决策？', refAnswer: '列两案对比表（精度损失实测、吞吐收益、部署成本差异）；用评测集实测量化后的分数跌幅；小流量灰度验证线上表现；拿数据开会决策，结论与依据记录归档。', keys: ['对比', '实测', '灰度', '数据', '决策'] },
    /* —— AI具身智能机器人开发（sub4） —— */
    { id: 'iv125', subId: 'sub4', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请解释 ROS 中节点（Node）与话题（Topic）的通信机制。', refAnswer: '节点是独立的进程单元，通过话题以发布/订阅模式异步通信，消息有类型定义；由 Master/Discovery 完成名称解析与连接建立；适合传感器流与状态分发，强实时场景可用服务（Service）或动作（Action）。', keys: ['节点', '发布', '订阅', '消息', '异步'] },
    { id: 'iv126', subId: 'sub4', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '机器人的轮式里程计为什么会漂移？如何缓解？', refAnswer: '里程计是对运动做积分，打滑、轮径误差、地面不平等误差随时间累积。缓解：融合 IMU 与激光/视觉 SLAM 做多传感器融合（如扩展卡尔曼滤波），定期回环检测校正累积误差。', keys: ['积分', '打滑', 'IMU', '融合', '回环'] },
    { id: 'iv127', subId: 'sub4', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '在 ROS 中如何调试一个运动不平稳的移动机器人？说说流程。', refAnswer: '录 rosbag 离线复现；对比 cmd_vel 指令与实际里程的跟随误差；检查控制频率与 PID 参数、TF 时间戳与外参标定；先在仿真里复现调参，验证后再上真机灰度。', keys: ['rosbag', 'cmd_vel', 'PID', 'TF', '仿真'] },
    { id: 'iv128', subId: 'sub4', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '常见的机器人传感器有哪些？各解决什么问题？', refAnswer: '激光雷达用于定位建图与避障；摄像头负责视觉感知；IMU 提供姿态与惯性信息；编码器测轮速做里程计；深度相机做三维感知；超声波负责近距离避障补盲。', keys: ['激光雷达', 'IMU', '编码器', '深度', '避障'] },
    { id: 'iv129', subId: 'sub4', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '设计一个仓库自主搬运机器人系统，说说模块划分与关键难点。', refAnswer: '模块：感知（SLAM 定位建图）、规划（全局 A* + 局部避障）、控制（底盘轨迹跟踪）、调度（多机任务分配与交通管制）、运维（充电与异常恢复）；难点在动态避障、多机冲突、定位丢失后的恢复策略。', keys: ['SLAM', '全局规划', '局部避障', '多机', '恢复'] },
    { id: 'iv130', subId: 'sub4', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是 Sim2Real 差距？如何缩小仿真到真机的落差？', refAnswer: '仿真的物理与传感模型和真实世界不一致，导致仿真里训练好的策略上真机失效。缓解：域随机化（摩擦/质量/光照随机化）、真机数据校正仿真参数、先小幅度部署再逐步放开执行幅度。', keys: ['物理', '域随机化', '校正', '渐进', '传感'] },
    { id: 'iv131', subId: 'sub4', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你做过的机器人/具身智能项目：你负责的模块与最大困难。', refAnswer: '期望具体：说清负责感知、规划还是系统集成；困难要有细节（定位丢失、标定误差、通信延迟）；结果要有量化指标（定位精度、任务成功率、平均无故障时间）。', keys: ['负责', '模块', '困难', '标定', '量化'] },
    { id: 'iv132', subId: 'sub4', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '机器人部署现场定位频繁丢失，你怎么系统性解决？', refAnswer: '先排查环境退化场景（长走廊、玻璃幕墙、大空旷区）；补充反射板或视觉特征；加入 IMU/轮速融合兜底；建立重定位策略与失败上报机制；复核现场建图质量并重新建图。', keys: ['退化', '反射板', '融合', '重定位', '建图'] },
    { id: 'iv133', subId: 'sub4', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '机器人在现场突然原地打转，你的排查步骤是什么？', refAnswer: '先安全停车保现场；看日志区分定位跳变、规划震荡还是控制参数问题；用 rosbag 复现；按感知输入 → 规划输出 → 控制执行分层隔离；修复后先仿真回归再现场小范围验证。', keys: ['停车', '日志', '定位', '震荡', '复现'] },
    { id: 'iv134', subId: 'sub4', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '强化学习中 reward 设计不好会有什么表现？', refAnswer: '典型表现是 reward hacking：智能体找到钻空子的高分路径而不是完成目标任务；还可能学不到行为或震荡不收敛。解决：reward 与任务目标对齐、加入约束惩罚、分阶段 reward 塑形。', keys: ['钻空子', '对齐', '惩罚', '塑形', '收敛'] },
    { id: 'iv135', subId: 'sub4', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '跨团队联调时算法组说硬件没问题、硬件组说算法有问题，你怎么推进？', refAnswer: '用数据划定边界：录同一时段的传感器数据与控制输出，分环节复现验证；事先定共同验收指标；建立联调日志与问题归属规则，让证据代替口头争论。', keys: ['数据', '边界', '指标', '联调', '归属'] },
    { id: 'iv136', subId: 'sub4', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请用通俗语言解释什么是「具身智能」，它和普通 AI 有什么不同？', refAnswer: '具身智能 = 智能体拥有身体，通过与物理环境交互来学习和完成任务，是「感知-决策-行动」的闭环，比如机器人在真实世界里自主搬运；普通 AI 只有大脑没有身体，不直接作用于物理世界；难点在实时性、安全性和数据获取成本。', keys: ['身体', '交互', '闭环', '实时', '安全'] },
    /* —— AI嵌入式_机器人开发（sub5） —— */
    { id: 'iv137', subId: 'sub5', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: 'C 语言中 volatile 关键字的作用是什么？嵌入式开发里哪些场景会用到？', refAnswer: '告诉编译器该变量可能被外部（中断、DMA、其他执行流）意外修改，禁止把它优化进寄存器缓存，每次都从内存读取；典型场景：中断与主循环共享的标志位、外设寄存器映射地址。', keys: ['编译器', '优化', '中断', '寄存器', '共享'] },
    { id: 'iv138', subId: 'sub5', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '单片机上电后程序跑飞的常见原因有哪些？', refAnswer: '栈溢出、中断向量表或时钟未正确初始化、看门狗未喂、野指针写内存、供电不稳导致复位、Flash 等待周期配置错误；排查时用仿真器看 PC 指针与栈回溯。', keys: ['栈溢出', '中断向量', '看门狗', '野指针', '时钟'] },
    { id: 'iv139', subId: 'sub5', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'STM32 的中断优先级是如何工作的？说说 NVIC 与抢占/子优先级。', refAnswer: 'Cortex-M 的 NVIC 支持抢占优先级与子优先级，数值越小优先级越高；高抢占级可以打断低抢占级的中断服务，子优先级只决定同时挂起时的响应顺序；中断服务函数要尽量短，耗时操作放到主循环或队列处理。', keys: ['NVIC', '抢占', '子优先级', '打断', '中断服务'] },
    { id: 'iv140', subId: 'sub5', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是 UART 通信？说说它的帧格式。', refAnswer: '异步串行通信，帧结构 = 起始位 + 数据位（5–9 位）+ 可选校验位 + 停止位；双方约定波特率，没有时钟线；常见配置 115200-8-N-1；与 SPI/I2C 的核心区别是无需时钟同步线。', keys: ['异步', '起始位', '波特率', '停止位', '校验'] },
    { id: 'iv141', subId: 'sub5', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '设计一个电池供电的物联网传感器节点，你会如何做低功耗设计？', refAnswer: '分级睡眠（Stop/Standby）+ 事件唤醒；传感器分时上电、按需降采样率；无线模块用 DMA 收集数据批量上传以缩短射频时间；动态调频调压；最后实测各状态电流，画出功耗预算表并留余量。', keys: ['睡眠', '唤醒', '降采样', '批量', '功耗预算'] },
    { id: 'iv142', subId: 'sub5', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是 RTOS？相比裸机前后台架构的优势和代价是什么？', refAnswer: 'RTOS 提供任务调度、优先级抢占、队列/信号量等机制，复杂逻辑拆成任务更清晰、实时性可控；代价是 RAM/ROM 开销、上下文切换损耗，以及优先级反转等新问题需要处理。', keys: ['任务', '调度', '优先级', '队列', '反转'] },
    { id: 'iv143', subId: 'sub5', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍一个你做过的嵌入式项目：硬件平台、你负责的部分与难点。', refAnswer: '期望具体：平台要说清（STM32/ESP32 等）；负责的模块（驱动、通信协议、低功耗）；难点要有细节与时序/电磁干扰等真实感，并给出排查过程。', keys: ['平台', '驱动', '通信', '时序', '干扰'] },
    { id: 'iv144', subId: 'sub5', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'I2C 总线上挂了多个器件偶尔通信失败，你怎么排查？', refAnswer: '用逻辑分析仪抓波形看 ACK/NACK 出现的时机；检查上拉阻值与总线电容、速率是否过高；排查地址冲突与器件时钟拉伸行为；软件加超时与总线恢复（发 9 个时钟脉冲）机制，并对通信加重试。', keys: ['逻辑分析仪', '上拉', '地址', '时钟拉伸', '重试'] },
    { id: 'iv145', subId: 'sub5', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '产品批量生产后发现偶发死机，实验室无法复现，你怎么推进？', refAnswer: '加固现场观测：利用看门狗复位时把寄存器现场保存到 Flash 或备份域；记录复位源寄存器；固件灰度分批与日志回传；按批次/温度/供电维度找规律；必要时加外部看门狗与电压监测。', keys: ['复位源', '现场', '日志', '灰度', '规律'] },
    { id: 'iv146', subId: 'sub5', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是看门狗？为什么嵌入式产品几乎都要开？', refAnswer: '独立运行的计数器，程序定期喂狗，超时未喂则复位系统；用于防止程序跑飞或死循环导致设备失联；无人值守与工业设备必备；注意初始化后要尽快喂狗，调试阶段可暂时关闭。', keys: ['计数器', '喂狗', '复位', '跑飞', '无人值守'] },
    { id: 'iv147', subId: 'sub5', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '嵌入式联调时硬件说「软件有问题」、软件说「硬件有问题」，你怎么定位？', refAnswer: '用示波器/逻辑分析仪直接看物理信号，把问题切成「信号对不对 → 驱动对不对 → 应用对不对」三层；写最小复现程序逐层排除；最后双方一起看波形定责，用证据代替口头争论。', keys: ['示波器', '分层', '最小复现', '波形', '定责'] },
    { id: 'iv148', subId: 'sub5', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请向非技术的客户解释：为什么这个嵌入式功能要开发两周而不是两天？', refAnswer: '用「冰山」类比：界面上看只是一个按钮，但水下是可靠性工作——异常处理、与硬件的时序配合、长时间运行不出错的测试验证；嵌入式软件的隐性成本在稳定性，而不是把功能跑通。', keys: ['可靠性', '异常', '时序', '测试', '成本'] },
    /* —— AI测试（sub6） —— */
    { id: 'iv149', subId: 'sub6', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是软件测试的「金字塔」模型？各层有什么特点？', refAnswer: '单元测试（多、快、稳）→ 接口测试（居中）→ UI 测试（少、慢、脆）；越往下成本越低、失败定位越准；倒金字塔（全靠 UI 自动化）是常见反模式，维护成本高且脆弱。', keys: ['单元', '接口', 'UI', '成本', '定位'] },
    { id: 'iv150', subId: 'sub6', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '你如何为一个新功能设计测试用例？说说方法。', refAnswer: '需求分析提取测试点 → 等价类划分 + 边界值分析 → 场景法/状态迁移覆盖业务流 → 补充异常与安全场景 → 用例评审后按优先级执行；每条用例必须可复现、有明确预期结果。', keys: ['测试点', '等价类', '边界值', '场景', '优先级'] },
    { id: 'iv151', subId: 'sub6', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'Selenium 元素定位失败，常见原因与排查步骤是什么？', refAnswer: '常见原因：等待不足（改显式等待）、iframe/新窗口未切换、元素动态属性（换稳定定位器）、遮罩遮挡（滚动或 JS 点击）、页面未加载完；先手动确认元素存在，再对照脚本逐一排除。', keys: ['等待', 'iframe', '动态属性', '遮挡', '显式'] },
    { id: 'iv152', subId: 'sub6', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是 Pytest 的 fixture？它解决了什么问题？', refAnswer: '测试前置/后置的依赖注入机制，用 @pytest.fixture 定义、conftest.py 跨文件共享；解决用例间 setup 代码重复、依赖管理（yield 做清理）、作用域控制（function/module/session）。', keys: ['前置', '注入', 'conftest', 'yield', '作用域'] },
    { id: 'iv153', subId: 'sub6', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '你要为一个项目从 0 搭建自动化测试体系，说说整体方案。', refAnswer: '分层策略（接口为主、UI 为辅）→ 技术选型（Pytest + Requests + Allure）→ CI 集成与失败通知 → 用例分层评审与维护规范 → 覆盖率与线上逃逸率度量；先跑通最小闭环，再逐步扩量。', keys: ['分层', '选型', 'CI', '维护', '度量'] },
    { id: 'iv154', subId: 'sub6', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '如何测试一个大模型/AI 功能（如智能客服）的质量？', refAnswer: '传统断言不适用：要建评测集与评分标准；人工抽检 + LLM 辅助评分双轨；关注幻觉率、拒答率、意图命中率；上线走灰度，坏例回流进评测集；每次版本更新做回归对比。', keys: ['评测集', '评分', '幻觉', '灰度', '回流'] },
    { id: 'iv155', subId: 'sub6', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你负责过的测试项目：范围、你建立的流程、产出。', refAnswer: '期望具体：负责的功能域与用例规模；发现的典型 bug 要有深度（如并发下重复提交、时序问题）；流程改进（用例评审、冒烟自动化）与量化结果（逃逸率下降多少）。', keys: ['范围', '流程', 'bug', '深度', '量化'] },
    { id: 'iv156', subId: 'sub6', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '版本日测试时间被压缩一半，你怎么办？', refAnswer: '按风险分级裁剪：核心路径必测、P0 冒烟用自动化顶上、非核心降级到下版本；与产品/开发书面确认风险；测试左移让开发自测承担一部分；事后复盘把裁掉的用例补成自动化。', keys: ['风险', '冒烟', '沟通', '左移', '复盘'] },
    { id: 'iv157', subId: 'sub6', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '线上出了测试阶段没发现的 bug，你怎么复盘？', refAnswer: '先复现并定性（环境、数据、并发、时序哪类问题）；回溯为什么用例没覆盖；补用例与自动化；区分「漏测」与「客观无法测」；推动流程改进而非追责个人，复盘产出落到用例库。', keys: ['复现', '覆盖', '补用例', '环境', '流程'] },
    { id: 'iv158', subId: 'sub6', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '冒烟测试是什么？和回归测试有什么区别？', refAnswer: '冒烟测试验证新版本的基本可测性，主流程快速通过即可进入详细测试；回归测试是改动后确认已有功能未被破坏，范围更大且适合自动化；冒烟在前、用例少、频率高。', keys: ['主流程', '可测性', '回归', '范围', '自动化'] },
    { id: 'iv159', subId: 'sub6', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '开发说「这个 bug 影响很小不用修」，你怎么回应？', refAnswer: '用数据说话：发生概率 × 影响面、用户投诉风险、修复成本三方权衡；必要时引用需求文档或合同条款；若确实达成共识可以降级优先级并留档跟踪，而不是口头放过。', keys: ['概率', '影响', '成本', '条款', '跟踪'] },
    { id: 'iv160', subId: 'sub6', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请向不懂技术的业务方解释：为什么 100% 自动化测试不可能？', refAnswer: '类比：自动化像固定路线的巡检机器人，擅长重复、固定的检查；但新功能形态多变、界面频繁改版、有些判断依赖人的直觉与体验，脚本维护成本会超过收益；合理做法是人机结合、分层分工。', keys: ['巡检', '多变', '维护', '直觉', '配比'] },
    /* —— AI运维（sub7） —— */
    { id: 'iv161', subId: 'sub7', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'Linux 中如何查看占用 CPU 最高的进程并进一步定位到线程？', refAnswer: 'top 找到高 CPU 进程，top -Hp <pid> 查看其内部线程；用 strace 看线程系统调用、pidstat 看历史趋势；Java 应用再按线程号转 16 进制对 jstack 定位。', keys: ['top', '-Hp', '线程', 'strace', 'pidstat'] },
    { id: 'iv162', subId: 'sub7', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '一台服务器负载很高但 CPU 使用率不高，可能是什么原因？', refAnswer: '负载统计包含不可中断睡眠（D 状态）进程：磁盘/NFS IO 等待、锁等待、内存交换都会推高负载。用 iostat/iotop 看 IO、vmstat 看 b 列与 si/so、ps 找 D 状态进程定位。', keys: ['D 状态', 'IO 等待', 'iostat', '交换', '锁'] },
    { id: 'iv163', subId: 'sub7', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '日常如何保障 Linux 服务器的安全基线？', refAnswer: '最小化开放端口与防火墙白名单；SSH 改密钥登录、禁 root 直登；定期补丁与漏洞扫描；fail2ban 防暴力破解；最小权限账号 + sudo 审计；关键目录权限巡检。', keys: ['端口', 'SSH', '补丁', '最小权限', '审计'] },
    { id: 'iv164', subId: 'sub7', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是 CI/CD？说说一次完整的发布流程。', refAnswer: '提交代码触发流水线：构建 → 自动化测试 → 镜像打包 → 灰度部署 → 健康检查 → 全量发布；回滚预案前置准备；目标是小步快跑、发布过程可重复、出问题可快速回退。', keys: ['流水线', '构建', '测试', '灰度', '回滚'] },
    { id: 'iv165', subId: 'sub7', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '设计一个日活百万应用的监控告警体系，说说你的方案。', refAnswer: '三层覆盖：基础设施（主机/容器）、中间件（DB/缓存/队列）、业务指标（QPS/成功率/耗时）；指标-日志-链路三位一体；告警分级分渠道并附 runbook；用聚合与静默防告警风暴；以 SLO 驱动告警阈值而非随手堆阈值。', keys: ['三层', '指标', '链路', '分级', 'runbook'] },
    { id: 'iv166', subId: 'sub7', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '如何设计一套数据库备份与恢复演练方案？', refAnswer: '全量 + 增量/binlog 的组合策略，异地多副本存放；定期恢复演练——不演练的备份等于没备份；明确 RTO/RPO 目标并验证可达；演练结果输出报告，恢复步骤剧本化。', keys: ['全量', '增量', '异地', '演练', 'RTO'] },
    { id: 'iv167', subId: 'sub7', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你处理过的一次最棘手的线上故障：现象、定位、恢复、复盘。', refAnswer: '期望 STAR 完整：有明确时间线（发现→定位→恢复耗时）；工具链清晰（监控/日志/链路追踪）；根因分析到位而不是「重启就好了」；复盘产出防复发措施并跟踪落地。', keys: ['时间线', '定位', '恢复', '根因', '防复发'] },
    { id: 'iv168', subId: 'sub7', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '大促前容量规划怎么做？', refAnswer: '压测推算峰值 QPS 与各层资源水位；梳理链路强弱依赖并准备降级预案；扩容与回收计划；缓存预热；限流兜底值与预案演练；值班安排与作战手册。', keys: ['压测', '水位', '降级', '限流', '演练'] },
    { id: 'iv169', subId: 'sub7', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '服务突然大面积超时，你的排查顺序是什么？', refAnswer: '监控分层定位（网关 → 服务 → DB/缓存）；先看最近变更（发布、配置、证书过期）；再看资源（CPU、连接数、线程池）；必要时先快速回滚或降级止血，恢复后再深挖根因。', keys: ['分层', '变更', '资源', '回滚', '止血'] },
    { id: 'iv170', subId: 'sub7', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '磁盘满了你会怎么处理？', refAnswer: 'df 定位满的分区，du 找大目录；常见原因：日志无轮转、core dump、临时文件堆积；清理前先确认文件可删、服务是否需要停写；根治靠 logrotate 轮转与容量告警阈值。', keys: ['df', 'du', '日志', '轮转', '告警'] },
    { id: 'iv171', subId: 'sub7', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '业务方要求「永不停机」，你怎么沟通这个需求？', refAnswer: '解释可用性等级的成本阶梯（99.9% 到 99.99% 的代价是非线性增长的）；按核心/非核心路径分级承诺 SLA；给出冗余、多活等方案的预算清单；把「永不」转化为可度量的可用性目标与违约条款。', keys: ['可用性', '成本', 'SLA', '分级', '度量'] },
    { id: 'iv172', subId: 'sub7', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请向新入职的同学讲解「为什么要做变更管理」，你会怎么讲？', refAnswer: '先给数据：行业统计多数线上故障由变更引发；再讲清变更管理不是审批官僚，而是四件套——灰度发布、变更窗口、回滚预案、双人复核；最后用一个真实变更事故案例加深印象。', keys: ['变更', '灰度', '回滚', '复核', '案例'] },
    /* —— AI视觉设计（sub8） —— */
    { id: 'iv173', subId: 'sub8', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请解释 Stable Diffusion 文生图的基本原理：提示词是怎么变成图片的？', refAnswer: '文本编码器（CLIP）把提示词编码为条件向量；扩散模型在潜空间从随机噪声逐步去噪；最后 VAE 解码成图；采样步数与 CFG 引导强度控制质量与对提示词的服从程度。', keys: ['CLIP', '扩散', '去噪', '潜空间', 'CFG'] },
    { id: 'iv174', subId: 'sub8', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: '什么是 LoRA 模型？在 AI 绘画里怎么用？', refAnswer: '叠加在底模上的低秩微调权重，用于定制风格/人物/概念；用触发词激活，权重一般 0.6–0.9 调节强度；多个 LoRA 可以叠加但会互相干扰；在 ComfyUI 里作为独立节点加载。', keys: ['低秩', '风格', '触发词', '权重', '叠加'] },
    { id: 'iv175', subId: 'sub8', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '用 SD 出商业海报时，如何保证文字准确与构图可控？', refAnswer: '长文字不要依赖模型生成，用局部重绘或后期排版叠加；构图用 ControlNet（canny/depth/布局草稿）锁定版式；配合分区提示词与 inpaint 精修关键区域。', keys: ['局部重绘', 'ControlNet', '版式', '分区', '精修'] },
    { id: 'iv176', subId: 'sub8', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是采样步数（Steps）与采样器？步数越多越好吗？', refAnswer: '步数是去噪迭代次数，20–30 步通常已经收敛，过多收益递减且耗时成倍增加；不同采样器（DPM++、Euler 等）在速度与细节风格上有差异；搭配 CFG 3–7 调节提示词服从度。', keys: ['去噪', '收敛', '采样器', 'CFG', '耗时'] },
    { id: 'iv177', subId: 'sub8', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '为电商客户设计一套「AI 商品图生产线」，说说流程与质量控制。', refAnswer: '素材标准化（抠图/打光）→ ControlNet 保持商品形态一致的背景生成 → 批量出图 → 按审图规范质检（形变/文字/版权）→ 人工终审交付；沉淀 prompt 模板库与失败样本库持续迭代。', keys: ['标准化', '一致性', '批量', '审图', '模板库'] },
    { id: 'iv178', subId: 'sub8', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '客户要求「每次生成的图都要一模一样」，技术上怎么实现与沟通？', refAnswer: '固定种子 + 完全相同参数可以复现；但提示词一改必然变化——用种子管理 + 图生图保构图 + 版本记录；同时管理预期：向客户讲清「可复现」与「可定制」天然存在取舍。', keys: ['种子', '复现', '图生图', '版本', '预期'] },
    { id: 'iv179', subId: 'sub8', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你用 AI 完成的一个设计项目：需求、你的工作流、客户反馈。', refAnswer: '期望具体：需求类型（海报/IP 形象/电商图）；工具链（SD/ComfyUI + PS 后期）；迭代过程（几轮返工、如何收敛到终稿）；量化效果（同质量出图效率提升多少）。', keys: ['需求', '工作流', '迭代', '收敛', '效率'] },
    { id: 'iv180', subId: 'sub8', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'AI 生成的图涉及版权与合规风险，商业交付前你要做哪些检查？', refAnswer: '底模与 LoRA 的许可协议是否允许商用；生成图与训练数据相似度自查（人物肖像、商标、明星脸）；生成平台的商用条款；客户行业的合规要求；合同中明确权责与瑕疵处理。', keys: ['许可', '肖像', '商标', '条款', '合同'] },
    { id: 'iv181', subId: 'sub8', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '出图出现人物肢体畸变、多余手指，你的处理流程是什么？', refAnswer: '先调提示词负面清单与采样参数；用 ADetailer 或局部重绘做手脸修复；结构性问题用 ControlNet 骨骼约束姿态；仍不行换底模或降低分辨率分块生成再拼接。', keys: ['负面', 'ADetailer', '局部重绘', '骨骼', '底模'] },
    { id: 'iv182', subId: 'sub8', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是负面提示词（Negative Prompt）？举几个常用项。', refAnswer: '引导模型避开的内容方向，与正面提示词共同控制生成分布，也可加权重；常用项：低质量、模糊、肢体畸变、多余手指、水印、乱码文字。', keys: ['避开', '低质量', '畸变', '水印', '权重'] },
    { id: 'iv183', subId: 'sub8', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '客户说「AI 出的图没有设计感」，你怎么回应与改进？', refAnswer: '先让客户具体化「没设计感」指什么（构图/配色/细节/气质），拿参考稿对比定位差距；说明 AI 是效率工具、设计决策在人；用 ControlNet 按设计稿重出，把主观感受拆成可执行项逐一解决。', keys: ['具体化', '参考', '构图', '决策', '执行'] },
    { id: 'iv184', subId: 'sub8', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '团队里设计师担心被 AI 取代，你怎么引导正向使用？', refAnswer: '把 AI 定位为产能放大器：重复执行交给 AI，创意与审美判断留给人；建立内部工作流、prompt 库与培训机制；用效率数据（同质量出图提速 N 倍）让团队看到增益而非威胁。', keys: ['工具', '产能', '判断', '培训', '数据'] },
    /* —— AI视频与短剧创作（sub9） —— */
    { id: 'iv185', subId: 'sub9', dimId: 'd1', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: 'AI 视频生成的完整工作流是什么？', refAnswer: '剧本与分镜 → 关键帧图生成（文生图/图生图，锁定角色形象）→ 图生视频（即梦/可灵等首尾帧驱动）→ 剪辑合成（配音/BGM/字幕）→ 审核发布；核心难点是角色一致性与镜头衔接。', keys: ['剧本', '分镜', '关键帧', '图生视频', '一致性'] },
    { id: 'iv186', subId: 'sub9', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: ['高频'], enabled: true, source: 'manual', stem: 'AI 视频里「角色一致性」为什么难？有哪些解决办法？', refAnswer: '扩散模型逐帧独立生成，跨镜头容易变脸换装。办法：角色参考图（多图参考）或为角色训练 LoRA；固定种子与提示词模板；首尾帧接力生成；生成后用换脸工具校正。', keys: ['参考图', 'LoRA', '种子', '首尾帧', '换脸'] },
    { id: 'iv187', subId: 'sub9', dimId: 'd2', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '写短剧分镜脚本要注意什么？请给一个 60 秒短剧的分镜框架。', refAnswer: '前 3 秒钩子 → 冲突铺垫 → 反转 → 结尾留钩子引导追更；每个镜头写清景别、画面描述、台词、时长；台词口语化短句；60 秒大约 8–12 个镜头。', keys: ['钩子', '冲突', '反转', '景别', '时长'] },
    { id: 'iv188', subId: 'sub9', dimId: 'd2', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '常见的 AI 视频生成平台有哪些？各适合什么场景？', refAnswer: '即梦：中文生态、动漫风格友好；可灵：写实风格与运动控制强；Runway：专业编辑能力；还有海螺、Vidu 等；选型看风格匹配度、时长上限、运动幅度、价格与易用性。', keys: ['即梦', '可灵', '风格', '时长', '选型'] },
    { id: 'iv189', subId: 'sub9', dimId: 'd3', diff: 3, kpIds: [], topicId: null, tags: ['大厂'], enabled: true, source: 'manual', stem: '设计一条日更 AI 短剧的生产流水线，如何兼顾质量与成本？', refAnswer: '模板化剧本结构与素材库（角色设定/场景/音效复用）；生成任务批量排队与失败重试；分级质检（AI 初筛 + 人工终审）；成本靠素材复用与订阅档位优化；完播率等数据回流反哺选题。', keys: ['模板', '素材库', '批量', '质检', '完播率'] },
    { id: 'iv190', subId: 'sub9', dimId: 'd3', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '生成的视频画面抖动、主体变形，怎么优化？', refAnswer: '调小运动幅度参数、控制首尾帧差异；提示词明确「固定镜头」；图生视频比文生视频更稳；关键镜头多次抽卡选优；后期用稳定化插件修补。', keys: ['运动幅度', '首尾帧', '固定镜头', '抽卡', '后期'] },
    { id: 'iv191', subId: 'sub9', dimId: 'd4', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '介绍你制作过的一个 AI 视频作品：选题、流程、数据表现。', refAnswer: '期望具体：平台与选题逻辑；制作周期与流程；翻车点要有细节（如角色跳脸、镜头断裂）；数据表现（播放/完播率/涨粉）与复盘动作。', keys: ['选题', '周期', '翻车', '数据', '复盘'] },
    { id: 'iv192', subId: 'sub9', dimId: 'd4', diff: 3, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '你的 AI 短剧连续几条流量都很差，你怎么系统性诊断？', refAnswer: '数据分层诊断：完播率差是开头钩子或节奏问题；点击率差是封面标题问题；互动差是内容共鸣问题；对标同类账号逐帧拆解；对开头三秒做 A/B 测试；选题库按数据表现持续迭代。', keys: ['完播率', '点击', '封面', 'A/B', '对标'] },
    { id: 'iv193', subId: 'sub9', dimId: 'd5', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '导出的视频在手机上颜色和电脑上不一样，怎么排查？', refAnswer: '典型色彩空间不一致：Rec.709 与 P3、HDR/SDR 标记差异、播放器渲染不同；统一剪辑工程的色彩设置，导出时显式指定色彩空间，多设备抽检确认。', keys: ['色彩空间', 'HDR', '渲染', '导出', '抽检'] },
    { id: 'iv194', subId: 'sub9', dimId: 'd5', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '什么是「抽卡」？为什么 AI 视频制作里经常要用？', refAnswer: '同一参数多次生成、从随机结果中挑选可用镜头的行为；因为生成有随机性、单次成功率有限；工程化做法是固定种子缩小变化范围、批量排队控制抽卡成本。', keys: ['随机', '挑选', '成功率', '种子', '成本'] },
    { id: 'iv195', subId: 'sub9', dimId: 'd6', diff: 1, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '客户要求视频「爆款保证」，你怎么沟通？', refAnswer: '不承诺结果、承诺过程与迭代：给出过往数据区间；明确选题测试机制与迭代轮次；把「爆款」拆成可控指标（完播率、互动率）逐个优化；风险与责任边界写进合同。', keys: ['承诺', '数据', '迭代', '指标', '边界'] },
    { id: 'iv196', subId: 'sub9', dimId: 'd6', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '请向不懂 AI 的长辈解释：AI 做的视频和真人拍的视频有什么不一样？', refAnswer: '类比：AI 像「会画画的编剧」，按文字描述把画面画出来再连成视频，不需要摄像机和演员；真人拍摄有真实的光影与表演细节；AI 胜在成本低速度快，目前细节稳定性和真实感还在追赶。', keys: ['文字', '生成', '成本', '真实感', '追赶'] },
  ];

  const aiGenBank = {
    d1: ['【AI 补生成】请谈谈 String、StringBuilder、StringBuffer 的区别与选型。'],
    d2: ['【AI 补生成】说说你的代码评审习惯，团队是如何保证代码质量的？'],
    d3: ['【AI 补生成】如何设计一个支持高并发的点赞功能？'],
    d4: ['【AI 补生成】你负责的模块上线后出过什么故障？当时是怎么复盘的？'],
    d5: ['【AI 补生成】如何定位一次内存泄漏？说说你的完整过程。'],
    d6: ['【AI 补生成】面试官的提问没有听懂时你会怎么办？谈谈你的沟通策略。']
  };
  const DIM_KP = { d1: 'k1', d2: 'k6', d3: 'k23', d4: 'k22', d5: 'k15', d6: null };

  /* ---------------- 学员侧种子数据 ---------------- */
  const student = {
    id: 's1', nickname: '小悦', phone: '13800008000', email: 'xiaoyue@example.com', gender: '保密',
    avatar: null, rememberedSub: 'sub1', guideDone: false, status: 1, createdAt: ts(9, 10, 23), lastLogin: ts(0, 8, 30),
    bindings: {}
  };
  /* 「已学」按路线-课程引用计（结论 109） */
  const learned = [
    { studentId: 's1', routeId: 'r1', courseId: 'co1', at: ts(5, 20, 12) },
    { studentId: 's1', routeId: 'r1', courseId: 'co2', at: ts(4, 21, 3) },
    { studentId: 's1', routeId: 'r2', courseId: 'co3', at: ts(2, 19, 40) }
  ];
  const jumpLog = [
    { studentId: 's1', routeId: 'r1', courseId: 'co1', t: ts(0, 8, 41), nth: 2 },
    { studentId: 's1', routeId: 'r1', courseId: 'co1', t: ts(0, 7, 55), nth: 1 },
    { studentId: 's1', routeId: 'r2', courseId: 'co3', t: ts(1, 21, 10), nth: 1 },
    { studentId: 's1', routeId: 'r1', courseId: 'co2', t: ts(3, 14, 2), nth: 3 },
    { studentId: 's1', routeId: 'r1', courseId: 'co2', t: ts(3, 13, 40), nth: 2 },
    { studentId: 's1', routeId: 'r1', courseId: 'co2', t: ts(3, 13, 12), nth: 1 },
    { studentId: 's1', routeId: 'r1', courseId: 'co9', t: ts(5, 20, 30), nth: 1 }
  ];
  const practiceRecords = [
    { qid: 'q2', correct: true, dur: 9, at: ts(6, 15, 2) },
    { qid: 'q6', correct: false, dur: 14, at: ts(6, 15, 26) },
    { qid: 'q1', correct: true, dur: 22, at: ts(6, 15, 51) },
    { qid: 'q3', correct: false, dur: 18, at: ts(5, 20, 8) },
    { qid: 'q2', correct: true, dur: 7, at: ts(5, 20, 31) },
    { qid: 'q7', correct: true, dur: 25, at: ts(5, 20, 58) },
    { qid: 'q13', correct: true, dur: 12, at: ts(4, 12, 3) },
    { qid: 'q10', correct: false, dur: 16, at: ts(4, 12, 21) },
    { qid: 'q13', correct: true, dur: 20, at: ts(4, 12, 44) },
    { qid: 'q10', correct: false, dur: 11, at: ts(4, 21, 5) },
    { qid: 'q10', correct: true, dur: 8, at: ts(4, 21, 18) },
    { qid: 'q13', correct: true, dur: 9, at: ts(4, 21, 30) },
    { qid: 'q5', correct: false, dur: 128, at: ts(3, 15, 12), missed: true },
    { qid: 'q1', correct: true, dur: 15, at: ts(3, 15, 40) },
    { qid: 'q4', correct: false, dur: 33, at: ts(3, 16, 2) },
    { qid: 'q16', correct: false, dur: 41, at: ts(2, 10, 5) },
    { qid: 'q16', correct: false, dur: 36, at: ts(2, 10, 27) },
    { qid: 'q15', correct: false, dur: 190, at: ts(2, 10, 50), missed: true },
    { qid: 'q16', correct: false, dur: 29, at: ts(2, 11, 15) },
    { qid: 'q17', correct: true, dur: 27, at: ts(2, 11, 40) },
    { qid: 'q20', correct: true, dur: 6, at: ts(1, 19, 2) },
    { qid: 'q18', correct: false, dur: 13, at: ts(1, 19, 20) },
    { qid: 'q18', correct: true, dur: 9, at: ts(1, 19, 33) },
    { qid: 'q18', correct: true, dur: 7, at: ts(1, 19, 44) },
    { qid: 'q18', correct: true, dur: 8, at: ts(1, 19, 55) },
    { qid: 'q21', correct: false, dur: 44, at: ts(1, 20, 10) },
    { qid: 'q21', correct: false, dur: 38, at: ts(1, 20, 33) },
    { qid: 'q5', correct: true, dur: 96, at: ts(0, 9, 5) },
    { qid: 'q13', correct: true, dur: 6, at: ts(0, 9, 15) },
    { qid: 'q12', correct: true, dur: 105, at: ts(0, 9, 32) }
  ];
  const wrongbook = [
    { qid: 'q3', errorCount: 1, streak: 0, status: 'pending', source: null, lastAnswer: '选了 B，我觉得 LinkedList 查找更快', lastWrongAt: ts(5, 20, 8), removed: false },
    { qid: 'q5', errorCount: 1, streak: 1, status: 'pending', source: null, lastAnswer: '== 是比值，equals 也是比值；重写 equals 是为了规范化。', lastWrongAt: ts(3, 15, 12), removed: false },
    { qid: 'q4', errorCount: 1, streak: 0, status: 'pending', source: null, lastAnswer: 'A、B、C、D 全选', lastWrongAt: ts(3, 16, 2), removed: false },
    { qid: 'q16', errorCount: 3, streak: 0, status: 'pending', source: null, lastAnswer: 'A、B、C、D', lastWrongAt: ts(2, 11, 15), removed: false },
    { qid: 'q15', errorCount: 1, streak: 0, status: 'pending', source: null, lastAnswer: '就是内存满了，重启就好，用 jstat 看一下。', lastWrongAt: ts(2, 10, 50), removed: false },
    { qid: 'q18', errorCount: 1, streak: 3, status: 'mastered', source: 'auto', lastAnswer: '错误', lastWrongAt: ts(1, 19, 20), removed: false },
    { qid: 'q6', errorCount: 1, streak: 0, status: 'mastered', source: 'manual', lastAnswer: '错误', lastWrongAt: ts(6, 15, 26), removed: false },
    { qid: 'q21', errorCount: 2, streak: 2, status: 'pending', source: null, lastAnswer: 'A、B、C', lastWrongAt: ts(1, 20, 33), removed: false }
  ];

  /* ---------------- 面试发起流水 / 面试记录 ---------------- */
  const ivLedger = [
    { id: 'fl1', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 2, count: 5, at: ts(3, 14, 2), status: '已完成', refundedAt: null },
    { id: 'fl2', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 2, count: 5, at: ts(2, 20, 15), status: '进行中', refundedAt: null },
    { id: 'fl3', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 2, count: 5, at: ts(1, 10, 40), status: '已完成', refundedAt: null },
    { id: 'fl4', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 3, count: 3, at: ts(1, 16, 22), status: '出题失败已退还', refundedAt: ts(1, 16, 24) },
    { id: 'fl5', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 2, count: 5, at: ts(0, 9, 12), status: '已完成', refundedAt: null },
    { id: 'fl6', studentId: 's1', tplId: 'tpl1', subId: 'sub1', diff: 2, count: 5, at: ts(0, 10, 5), status: '进行中', refundedAt: null }
  ];
  const interviewRecords = [
    {
      id: 'ir1', studentId: 's1', tplId: 'tpl1', tplName: 'Java 后端校招面试', subName: 'Java 后端开发',
      diff: 2, planned: 5, actual: 5, durationSec: 750, totalScore: 6.6, prevTotal: null,
      downgraded: false, aiGenCount: 0, unansweredCount: 0, at: ts(3, 14, 32), reportReady: true,
      questions: [
        { stem: '请解释面向对象的三大特性，并各举一个你实际使用过的场景。', dimId: 'd1', dimName: '基础与原理', score: 7, aiGen: false, studentAnswer: '封装是把属性藏起来用 getter setter 访问，我写过用户类；继承用 extends 复用代码，写过 BaseAction；多态是同一个方法不同对象表现不同，比如支付接口有不同实现。', comment: '三大特性都说到了，但封装只提到 getter/setter 这个表层手段，没有说出「隐藏内部细节、约束外部访问」的意图；多态举的例子不错，建议再补充一个自己项目里的真实场景。' },
        { stem: '你在项目中是如何统一处理异常的？说一下你的全局异常处理方案。', dimId: 'd2', dimName: '工程实践与编码', score: 6, aiGen: false, studentAnswer: '用了 @ControllerAdvice 加 @ExceptionHandler 捕获异常，返回统一的 JSON。业务错误抛自定义异常，其他的直接返回系统错误。', comment: '方案主体正确，但缺少错误码设计与日志告警这两块，工程完整度一般；可以补充「错误码集中维护」与「未知异常监控告警」来体现工程化思考。' },
        { stem: '让你设计一个短链接服务（如把长 URL 变成短码），你会怎么设计接口与存储？', dimId: 'd3', dimName: '系统设计与架构', score: 5, aiGen: false, studentAnswer: '用数据库存长短链接的映射，加个唯一索引，跳转就是查一下然后重定向。短码可以用随机字符串生成，冲突了再换一个。', comment: '基本功能能说清，但随机短码的冲突检测成本高，没有提到发号器、缓存层与防穿透；系统设计的层次感不足，建议按「接口 → 存储 → 缓存 → 容量」的结构重新组织回答。' },
        { stem: '介绍一个你最有参与感的项目：你负责的部分、遇到的最大困难，以及你是怎么解决的。', dimId: 'd4', dimName: '项目深度与真实贡献', score: 8, aiGen: false, studentAnswer: '我负责订单模块，最大的困难是下单偶发超卖，我用数据库乐观锁加库存校验解决了，压测验证后没有再出现。', comment: '有具体模块、具体问题与解决动作，还提到压测验证，真实度较高；建议再补充量化的结果（QPS、订单量）让回答更有说服力。' },
        { stem: '线上服务 CPU 突然飙升到 100%，你的排查步骤是什么？', dimId: 'd5', dimName: '排查与调试', score: 7, aiGen: false, studentAnswer: '先用 top 看哪个进程，再用 top -Hp 找线程，jstack 看栈，一般能发现死循环或者频繁 GC。', comment: '工具链熟练，步骤清晰；可以再补充「线程号转 16 进制」这个关键细节，以及区分业务代码问题与 GC 问题的判断依据。' }
      ],
      dims: [
        { name: '基础与原理', weight: 16.7, score: 7.0 }, { name: '工程实践与编码', weight: 16.7, score: 6.0 },
        { name: '系统设计与架构', weight: 16.7, score: 5.0 }, { name: '项目深度与真实贡献', weight: 16.7, score: 8.0 },
        { name: '排查与调试', weight: 16.7, score: 7.0 }, { name: '表达与沟通', weight: 16.5, score: 6.5 }
      ],
      strengths: ['项目经历描述具体，有真实的问题定位与解决过程', '排查问题的工具链掌握扎实，步骤有条理'],
      improvements: [
        { text: '系统设计类问题层次感不足，缺少缓存与容量视角', advice: '按「接口 → 存储 → 缓存 → 容量」的结构练习设计题，先给整体再展开', kpId: 'k23' },
        { text: '异常处理方案停留在能跑通，缺少错误码与告警设计', advice: '整理一份自己项目的错误码表，并说出未知异常的监控方式', kpId: 'k4' }
      ],
      suggestions: ['每天用 10 分钟练习一道系统设计题，先画结构图再讲', '把项目的关键数据量化：QPS、数据量、优化前后对比', '面试作答遵循「结论 → 展开 → 例子」三段式，避免想到哪说到哪'],
      transcript: []
    },
    {
      id: 'ir2', studentId: 's1', tplId: 'tpl1', tplName: 'Java 后端校招面试', subName: 'Java 后端开发',
      diff: 2, planned: 5, actual: 5, durationSec: 690, totalScore: 7.4, prevTotal: 6.6,
      downgraded: true, aiGenCount: 1, unansweredCount: 0, at: ts(1, 11, 8), reportReady: true,
      questions: [
        { stem: 'HashMap 和 ConcurrentHashMap 的区别是什么？ConcurrentHashMap 在 JDK 8 中如何保证线程安全？', dimId: 'd1', dimName: '基础与原理', score: 8, aiGen: false, studentAnswer: 'HashMap 线程不安全，ConcurrentHashMap 安全。JDK 8 用 CAS 加 synchronized 锁桶的头节点，读不加锁，扩容时多个线程帮忙迁移数据。', comment: '核心机制准确，提到了 CAS 与锁粒度变化；可以再补充「为什么放弃分段锁」会让回答更完整。' },
        { stem: '日常写 SQL 你会注意哪些规范？为什么大表禁止 select *？', dimId: 'd2', dimName: '工程实践与编码', score: 7, aiGen: false, studentAnswer: 'select * 会把所有字段都查出来浪费网络和内存，还可能没法走覆盖索引。我会只查需要的列，注意 where 条件加索引，大分页改成游标方式。', comment: '覆盖索引与回表的关系说得清楚，规范意识不错；游标分页能再展开说一句实现方式更好。' },
        { stem: '一个接口响应很慢，你会从哪些方向去排查和优化？', dimId: 'd3', dimName: '系统设计与架构', score: 6, aiGen: false, studentAnswer: '先看是不是慢 SQL，看执行计划有没有走索引；再看缓存有没有命中，最后看看是不是机器不够，加机器。', comment: '排查方向正确但顺序偏「先优化后定位」，缺少链路追踪定位耗时分布这一步；「加机器」应放在优化手段的最后并说明前提。' },
        { stem: '【AI 补生成】你负责的模块上线后出过什么故障？当时是怎么复盘的？', dimId: 'd4', dimName: '项目深度与真实贡献', score: 9, aiGen: true, studentAnswer: '出过一次事务超时导致的订单状态不一致，我先通过日志和数据库状态对出差异订单，然后补了一个对账任务，复盘后在群里同步了时间线，并加了状态机的兜底校验。', comment: '故障描述具体、复盘动作完整（定位 → 修复 → 防复发 → 同步），是很好的回答范式。' },
        { stem: '请用一分钟向完全不懂技术的人解释什么是接口（API）。', dimId: 'd6', dimName: '表达与沟通', score: 7, aiGen: false, studentAnswer: '接口就像餐厅的点菜窗口，你不用知道后厨怎么做，按菜单点单，菜就会端出来。菜单就是接口文档，规定了你点什么、能拿到什么。', comment: '类比恰当，表达流畅；可以在结尾补一句「这样设计的好处是前后端可以并行开发」，把类比收回到工程价值。' }
      ],
      dims: [
        { name: '基础与原理', weight: 16.7, score: 8.0 }, { name: '工程实践与编码', weight: 16.7, score: 7.0 },
        { name: '系统设计与架构', weight: 16.7, score: 6.0 }, { name: '项目深度与真实贡献', weight: 16.7, score: 9.0 },
        { name: '排查与调试', weight: 16.7, score: 7.0 }, { name: '表达与沟通', weight: 16.5, score: 7.0 }
      ],
      strengths: ['项目复盘的表述完整，有「定位 → 修复 → 防复发」的结构', '对 ConcurrentHashMap 等底层机制的掌握比较扎实'],
      improvements: [
        { text: '接口性能问题的排查缺少链路定位这一步', advice: '记住「先定位、再优化」：先用链路追踪找到耗时大头，再决定动哪里', kpId: 'k17' },
        { text: '系统设计回答的推进顺序需要训练', advice: '练习时强制自己先画结构图，按「数据流」讲而不是想到哪说到哪', kpId: 'k23' }
      ],
      suggestions: ['性能排查题按「定位 → 归因 → 优化 → 验证」四步练习', '整理自己的项目素材库：每个项目准备 3 个可讲的技术决策点', '回答收尾时补一句「为什么这样做」，体现决策意识'],
      transcript: []
    },
    {
      id: 'ir3', studentId: 's1', tplId: 'tpl1', tplName: 'Java 后端校招面试', subName: 'Java 后端开发',
      diff: 2, planned: 5, actual: 5, durationSec: 612, totalScore: 7.0, prevTotal: 7.4,
      downgraded: false, aiGenCount: 0, unansweredCount: 1, at: ts(0, 9, 46), reportReady: false,
      questions: [
        { stem: '请解释面向对象的三大特性，并各举一个你实际使用过的场景。', dimId: 'd1', dimName: '基础与原理', score: 7, aiGen: false, studentAnswer: '封装、继承、多态。封装比如把订单状态封装起来，继承比如 Controller 继承 BaseController，多态比如日志接口有不同的实现。', comment: '三个特性都有覆盖，例子能落地；建议封装的例子再说说「为什么这样做」，而不只是「怎么做」。' },
        { stem: '你在项目中是如何统一处理异常的？说一下你的全局异常处理方案。', dimId: 'd2', dimName: '工程实践与编码', score: 7, aiGen: false, studentAnswer: '自定义了 BusinessException 带错误码，用 ControllerAdvice 统一捕获，未知异常兜底返回系统繁忙，同时记录日志。', comment: '结构完整，错误码与日志都提到了；可以再说出告警与错误码集中管理，就是一份满分答案。' },
        { stem: '让你设计一个短链接服务（如把长 URL 变成短码），你会怎么设计接口与存储？', dimId: 'd3', dimName: '系统设计与架构', score: 6, aiGen: false, studentAnswer: '发号器生成短码，base62 编码，数据库存映射加唯一索引，前面加 Redis 缓存，跳转用 302。', comment: '主干方案正确，但没提防穿透与统计的异步化；设计题要展现「考虑边界」的能力。' },
        { stem: '线上服务 CPU 突然飙升到 100%，你的排查步骤是什么？', dimId: 'd5', dimName: '排查与调试', score: 8, aiGen: false, studentAnswer: 'top -Hp 找线程，转 16 进制，jstack 定位栈；如果是 GC 线程占用高，再用 jstat 看内存水位，判断是泄漏还是缓存无界。', comment: '步骤完整且区分了业务问题与 GC 问题，这是本题的关键分水岭，处理得很好。' },
        { stem: '如果同事对同一个技术方案和你意见不一致，你会怎么处理？请举一个例子。', dimId: 'd6', dimName: '表达与沟通', score: 0, aiGen: false, studentAnswer: '', comment: '本题超时未作答，已按 0 分计入平均分。' }
      ],
      dims: [
        { name: '基础与原理', weight: 16.7, score: 7.0 }, { name: '工程实践与编码', weight: 16.7, score: 7.0 },
        { name: '系统设计与架构', weight: 16.7, score: 6.0 }, { name: '项目深度与真实贡献', weight: 16.7, score: 7.0 },
        { name: '排查与调试', weight: 16.7, score: 8.0 }, { name: '表达与沟通', weight: 16.5, score: 0 }
      ],
      strengths: ['排查类问题已经形成了稳定的步骤框架', '异常处理方案相比上次更完整，加入了错误码设计'],
      improvements: [
        { text: '本题有 1 道题超时未作答，按 0 分计入', advice: '遇到不会的题先说出已知的相关概念再请求提示，不要留空白', kpId: null },
        { text: '系统设计题的边界考虑仍需加强', advice: '每次设计题收尾前，主动过一遍「缓存、幂等、容错」三个检查点', kpId: 'k23' }
      ],
      suggestions: ['按四步法练习性能排查：定位 → 归因 → 优化 → 验证', '设计题准备 3 个固定开头：接口定义、存储选型、缓存策略', '控制单题作答节奏，先给结论再展开，避免在一道题上耗时过长'],
      transcript: []
    }
  ];

  /* ---------------- 学员列表（后台） ---------------- */
  const students = [
    { id: 's1', nickname: '小悦', phone: '13800008000', email: 'xiaoyue@example.com', gender: '保密', status: 1, createdAt: ts(9, 10, 23), lastLogin: ts(0, 8, 30) },
    { id: 's2', nickname: '陈晨', phone: '15912342233', email: '', gender: '男', status: 1, createdAt: ts(7, 16, 40), lastLogin: ts(1, 9, 12) },
    { id: 's3', nickname: '王同学', phone: '18611116690', email: 'wang@s.com', gender: '女', status: 0, createdAt: ts(6, 11, 5), lastLogin: ts(3, 18, 44) },
    { id: 's4', nickname: '李跳跳', phone: '17700020912', email: '', gender: '保密', status: 1, createdAt: ts(4, 9, 18), lastLogin: ts(2, 20, 5) }
  ];
  const otherStudentMetrics = {
    s2: { learnedEntries: 8, accuracy: 71.4, wrongPending: 5, practiceDays: 9, streakDays: 4, interviews: 1, todayInitiated: 0 },
    s3: { learnedEntries: 2, accuracy: 55.0, wrongPending: 9, practiceDays: 3, streakDays: 0, interviews: 2, todayInitiated: 0 },
    s4: { learnedEntries: 0, accuracy: null, wrongPending: 0, practiceDays: 0, streakDays: 0, interviews: 0, todayInitiated: 0 }
  };

  /* ---------------- 权限树（10 组 37 项）与预置角色（结论 110） ---------------- */
  const permGroups = [
    { id: 'pg1', name: '题库管理', items: [{ id: 'p101', name: '查看' }, { id: 'p102', name: '新增' }, { id: 'p103', name: '编辑' }, { id: 'p104', name: '删除' }, { id: 'p105', name: '导入' }, { id: 'p106', name: '导出' }, { id: 'p107', name: '审核' }] },
    { id: 'pg2', name: '面试题库管理', items: [{ id: 'p201', name: '查看' }, { id: 'p202', name: '上传' }, { id: 'p203', name: '编辑' }, { id: 'p204', name: '删除' }, { id: 'p205', name: '检索测试（随 K5 暂缓启用）' }] },
    { id: 'pg3', name: '学习路线', items: [{ id: 'p301', name: '查看' }, { id: 'p302', name: '新增' }, { id: 'p303', name: '编辑' }, { id: 'p304', name: '删除' }] },
    { id: 'pg4', name: '学员管理', items: [{ id: 'p401', name: '查看' }, { id: 'p402', name: '编辑' }, { id: 'p403', name: '删除' }] },
    { id: 'pg5', name: '用户管理', items: [{ id: 'p501', name: '查看' }, { id: 'p502', name: '新增' }, { id: 'p503', name: '编辑' }, { id: 'p504', name: '禁用' }] },
    { id: 'pg6', name: '系统管理', items: [{ id: 'p601', name: '日志查看' }, { id: 'p602', name: '系统设置' }] },
    { id: 'pg7', name: '知识点树管理', items: [{ id: 'p701', name: '查看' }, { id: 'p702', name: '新增' }, { id: 'p703', name: '编辑' }, { id: 'p704', name: '删除' }] },
    { id: 'pg8', name: '面试模板管理', items: [{ id: 'p801', name: '查看' }, { id: 'p802', name: '新增' }, { id: 'p803', name: '编辑' }, { id: 'p804', name: '删除' }] },
    { id: 'pg9', name: '维度字典管理', items: [{ id: 'p901', name: '查看' }, { id: 'p902', name: '编辑' }] },
    { id: 'pg10', name: '跟进备注', items: [{ id: 'p1001', name: '查看' }, { id: 'p1002', name: '新增' }] }
  ];
  const VIEW_ONLY = ['p101', 'p201', 'p301', 'p701', 'p801', 'p901'];
  const roles = [
    { id: 'role-super', name: '超级管理员', code: 'super', builtin: true, desc: '内置唯一超级管理员，拥有全部权限（防提权：不可被创建或切换）', perms: 'ALL' },
    { id: 'role-audit', name: '内容审核', code: 'audit', builtin: true, desc: '查看全部内容 + 题库审核；无新增 / 编辑 / 删除 / 导入导出权限', perms: VIEW_ONLY.concat(['p107']) },
    { id: 'role-ops', name: '运营人员', code: 'ops', builtin: true, desc: '除系统管理（用户 / 角色 / 日志 / 设置）外的全部操作；不含题库审核权限', perms: ['p101', 'p102', 'p103', 'p104', 'p105', 'p106', 'p201', 'p202', 'p203', 'p204', 'p301', 'p302', 'p303', 'p304', 'p401', 'p402', 'p403', 'p701', 'p702', 'p703', 'p704', 'p801', 'p802', 'p803', 'p804', 'p901', 'p902', 'p1001', 'p1002'] },
    { id: 'role-teacher', name: '老师', code: 'teacher', builtin: true, desc: '查看学员数据与面试报告、写跟进备注、看板（轻悦独有角色）', perms: ['p401', 'p1001', 'p1002'] }
  ];

  const adminUsers = [
    { id: 'au1', username: 'admin', name: '超级管理员', phone: '', email: '', roleId: 'role-super', builtin: true, status: 1, createdAt: ts(30, 9, 0), lastLogin: ts(0, 8, 40) },
    { id: 'au2', username: 'audit1', name: '张审核', phone: '13900000111', email: 'audit@qy.com', roleId: 'role-audit', builtin: false, status: 1, createdAt: ts(14, 10, 0), lastLogin: ts(1, 11, 20) },
    { id: 'au3', username: 'ops1', name: '王运营', phone: '13900000222', email: '', roleId: 'role-ops', builtin: false, status: 1, createdAt: ts(13, 15, 30), lastLogin: ts(0, 9, 5) },
    { id: 'au4', username: 'teacher1', name: '张老师', phone: '13900000333', email: '', roleId: 'role-teacher', builtin: false, status: 1, createdAt: ts(12, 14, 30), lastLogin: ts(2, 10, 31) },
    { id: 'au5', username: 'teacher2', name: '李老师', phone: '13900000444', email: '', roleId: 'role-teacher', builtin: false, status: 0, createdAt: ts(11, 10, 15), lastLogin: ts(9, 16, 8) }
  ];

  const opLogs = [
    { t: ts(0, 8, 40), user: 'admin', action: '登录', target: '管理后台', ip: '192.168.1.10', detail: '用户名密码登录成功' },
    { t: ts(0, 8, 42), user: 'ops1', action: '新增题目', target: '题库管理 / q22', ip: '192.168.1.18', detail: '新增简答题，提交后进入待审核' },
    { t: ts(0, 8, 45), user: 'audit1', action: '审核通过', target: '题库管理 / q21', ip: '192.168.1.15', detail: '待审核 → 已上架' },
    { t: ts(0, 8, 46), user: 'ops1', action: '修改课程', target: 'B站课程库 / 深入理解 Java 集合框架', ip: '192.168.1.18', detail: '勾选「链接失效」标记' },
    { t: ts(1, 17, 5), user: 'admin', action: '导出', target: '学员列表', ip: '192.168.1.10', detail: '导出 4 条学员数据（CSV）' },
    { t: ts(1, 16, 30), user: 'ops1', action: '批量下架', target: '题库管理 / 1 道题目', ip: '192.168.1.18', detail: '下架过时题目' },
    { t: ts(1, 14, 2), user: 'admin', action: '重置密码', target: '后台用户 / teacher2', ip: '192.168.1.10', detail: '生成随机短密码，提示线下告知' },
    { t: ts(2, 10, 18), user: 'teacher1', action: '登录', target: '管理后台', ip: '192.168.1.24', detail: '老师角色登录' },
    { t: ts(2, 10, 31), user: 'teacher1', action: '写跟进备注', target: '学员 / 小悦', ip: '192.168.1.24', detail: '系统设计偏弱，建议安排专项重练' },
    { t: ts(3, 9, 50), user: 'ops1', action: '导入', target: '面试题库', ip: '192.168.1.18', detail: 'Markdown 导入 2 道，Excel 导入 5 行' },
    { t: ts(3, 9, 12), user: 'audit1', action: '登录', target: '管理后台', ip: '192.168.1.15', detail: '内容审核角色登录' },
    { t: ts(3, 9, 0), user: 'ops1', action: '新增路线', target: '学习路线管理 / Java 面试冲刺路线', ip: '192.168.1.18', detail: '创建路线并引用 3 门课程' }
  ];

  /* 系统设置（结论 118，10.16） */
  const settings = {
    platformName: '轻悦智学平台', platformDesc: '机构自用学员平台：看路线 · 刷题 · AI 模拟面试', logo: '', defaultAvatar: ''
  };

  const strengthPool = {
    d1: '基础概念解释准确，能落到具体机制', d2: '工程方案有落地细节，能说出完整链路',
    d3: '设计题能给出可执行的主干方案', d4: '项目描述具体，有真实的问题与解决过程',
    d5: '排查问题工具链熟练，步骤有条理', d6: '表达清晰流畅，类比恰当易理解'
  };
  const improvePool = {
    d1: { text: '基础概念的底层机制追问时容易卡壳', advice: '对每个高频概念多做一层「为什么」，配合错题本里的对应知识点重练', kpId: 'k1' },
    d2: { text: '编码实践类回答缺少规范与防错意识', advice: '整理自己的编码规范清单，结合「SQL 优化」知识点专项练习', kpId: 'k17' },
    d3: { text: '系统设计的边界条件考虑不足', advice: '每次设计题收尾前过一遍「缓存、幂等、容错」检查点', kpId: 'k23' },
    d4: { text: '项目亮点的量化数据不足', advice: '为项目准备 QPS、数据量、耗时对比等量化素材', kpId: 'k22' },
    d5: { text: '线上问题的归因路径还不够系统', advice: '按「定位 → 归因 → 优化 → 验证」四步练习排查题', kpId: 'k15' },
    d6: { text: '表达与沟通类问题可以再精炼', advice: '用「结论 → 展开 → 例子」三段式练习表达题（该维度无对应刷题知识点）', kpId: null }
  };

  /* ---------------- 查询辅助 ---------------- */
  const subOf = id => subjects.find(x => x.id === id);
  const kpName = id => { const k = knowledgePoints.find(x => x.id === id); return k ? k.name : id; };
  const catName = id => { const c = kpCategories.find(x => x.id === id); return c ? c.name : id; };
  const dimName = id => { const d = dimensions.find(x => x.id === id); return d ? d.name : id; };
  const topicName = id => { const t = topics.find(x => x.id === id); return t ? t.name : null; };
  const kpOf = id => knowledgePoints.find(x => x.id === id);
  const catOf = id => kpCategories.find(x => x.id === id);
  const courseOf = id => courses.find(x => x.id === id);
  const stageOf = id => stages.find(x => x.id === id);
  const routeOf = id => routes.find(x => x.id === id);
  const questionOf = id => questions.find(x => x.id === id);
  const ivQuestionOf = id => interviewQuestions.find(x => x.id === id);
  const templateOf = id => templates.find(x => x.id === id);
  const dimOf = id => dimensions.find(x => x.id === id);
  const roleOf = id => roles.find(x => x.id === id);
  const bvidOf = url => { const m = /BV\w+/.exec(url || ''); return m ? m[0] : '--'; };

  const routeRefsOf = routeId => routeRefs.filter(r => r.routeId === routeId).sort((a, b) => a.order - b.order);
  const courseReferrers = courseId => routeRefs.filter(r => r.courseId === courseId);
  const orphanCourses = () => courses.filter(c => courseReferrers(c.id).length === 0);
  const stagesOf = subId => stages.filter(s => s.subId === subId).sort((a, b) => a.order - b.order);
  const routesOf = subId => routes.filter(r => r.subId === subId);
  const coursesOf = subId => courses.filter(c => c.subjectId === subId);
  const questionsOfStage = stageId => questions.filter(q => q.stageId === stageId);
  const publishedQuestionsOfStage = stageId => questions.filter(q => q.stageId === stageId && q.state === 'published');
  const stageQuestionCount = stageId => questionsOfStage(stageId).length;
  const questionsOfSubject = subId => questions.filter(q => { const st = stageOf(q.stageId); return st && st.subId === subId; });

  const wrongItems = () => wrongbook.filter(w => !w.removed);
  const wrongPending = () => wrongItems().filter(w => w.status === 'pending');
  const wrongMastered = () => wrongItems().filter(w => w.status === 'mastered');

  const learnedCountOfRoute = (studentId, routeId) => learned.filter(l => l.studentId === studentId && l.routeId === routeId).length;
  const learnedCountOfStudent = studentId => learned.filter(l => l.studentId === studentId).length;
  const accuracyOf = studentId => {
    const rows = practiceRecords;
    if (!rows.length) return null;
    return Math.round(rows.filter(r => r.correct).length / rows.length * 1000) / 10;
  };
  const masteryOf = () => {
    const total = wrongItems().length;
    if (!total) return null;
    const auto = wrongMastered().filter(w => w.source === 'auto').length;
    const manual = wrongMastered().length - auto;
    return { total, mastered: wrongMastered().length, auto, manual, rate: Math.round(wrongMastered().length / total * 1000) / 10 };
  };
  const practiceDays = () => new Set(practiceRecords.map(r => dayKey(r.at))).size;
  /* 连续学习天数（结论 122）：截至昨日，连续每日至少一次有效作答；中断从 0 重计 */
  const streakDays = () => {
    const days = new Set(practiceRecords.map(r => dayKey(r.at)));
    let n = 0;
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setTime(d.getTime() - DAY);
    while (days.has(dayKey(d.getTime()))) { n++; d.setTime(d.getTime() - DAY); }
    return n;
  };
  const last7Days = () => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const t = new Date(); t.setHours(0, 0, 0, 0); t.setTime(t.getTime() - i * DAY);
      const key = dayKey(t.getTime());
      out.push({ key, label: ['日', '一', '二', '三', '四', '五', '六'][t.getDay()], count: practiceRecords.filter(r => dayKey(r.at) === key).length, today: i === 0 });
    }
    return out;
  };
  const todayLedger = studentId => {
    const key = dayKey(Date.now());
    return ivLedger.filter(l => l.studentId === studentId && dayKey(l.at) === key);
  };
  const remainingQuota = studentId => {
    const used = todayLedger(studentId).filter(l => l.status !== '出题失败已退还').length;
    return Math.max(0, QUOTA_DAILY - used);
  };
  const wrongLevel = w => (w.errorCount >= 3 ? { text: '高频易错', cls: 'lv-high' } : w.errorCount === 2 ? { text: '多次错误', cls: 'lv-mid' } : { text: '偶尔错误', cls: 'lv-low' });

  /* ---------------- 判分（模拟服务端重判与 AI） ---------------- */
  const judgeObjective = (q, ans) => {
    if (q.type === 'judge' || q.type === 'single') return ans === q.answer;
    if (q.type === 'multiple') {
      const a = [...(ans || [])].sort().join(',');
      const b = [...q.answer].sort().join(',');
      return a === b;
    }
    return false;
  };
  const answerText = (q, ans) => {
    if (q.type === 'judge' || q.type === 'single') return q.options[ans];
    if (q.type === 'multiple') return (ans || []).map(i => q.options[i]).join('、') || '（空）';
    return ans || '';
  };
  const correctText = q => {
    if (q.type === 'judge' || q.type === 'single') return q.options[q.answer];
    if (q.type === 'multiple') return q.answer.map(i => q.options[i]).join('、');
    return q.refAnswer || '';
  };
  const scoreShortAnswer = (q, text) => {
    const t = (text || '').trim();
    const hit = [], miss = [], per = [];
    q.scorePoints.forEach(p => {
      const ok = p.keywords.some(kw => t.toLowerCase().includes(kw.toLowerCase()));
      (ok ? hit : miss).push(p.text);
      per.push({ text: p.text, hit: ok });
    });
    let score = Math.round(hit.length / q.scorePoints.length * 10);
    if (!t.length) score = 0;
    else if (hit.length === 0 && t.length < 12) score = 1;
    else if (hit.length === 0) score = 2;
    score = Math.max(0, Math.min(10, score));
    const passed = score >= 6;
    const comment = passed
      ? '回答覆盖了大部分得分点，结构清楚。' + (miss.length ? '「' + miss[0] + '」这一点可以再展开说明。' : '要点全部命中，是很好的答案。')
      : '关键得分点还有遗漏：' + (miss[0] ? '先补上「' + miss[0] + '」。' : '') + '建议对照参考答案逐点检查自己的作答结构。';
    return { score, hit: hit.length, total: q.scorePoints.length, per, comment, passed, degraded: false };
  };
  const scoreInterviewAnswer = (q, text) => {
    const t = (text || '').trim();
    if (!t) return { score: 0, comment: '未捕获到有效回答。' };
    const keys = q.keys || [];
    const hits = keys.filter(k => t.toLowerCase().includes(k.toLowerCase())).length;
    let score = keys.length ? Math.max(3, Math.min(10, 3 + Math.round(7 * hits / keys.length))) : Math.min(10, 4 + Math.round(t.length / 40));
    const comment = score >= 8 ? '回答完整且有细节，覆盖了关键要点。'
      : score >= 6 ? '回答方向正确，但部分要点展开不足，可以再补充实例或细节。'
      : '回答与考察点有偏差，建议先给出结论，再按要点展开。';
    return { score, comment };
  };

  /* ---------------- 练习 / 错题联动 ---------------- */
  const recordPractice = (qid, correct, dur, lastAnswer, missedPoints) => {
    practiceRecords.push({ qid, correct, dur, at: Date.now() });
    const shouldWrong = !correct || missedPoints;
    let w = wrongbook.find(x => x.qid === qid && !x.removed);
    if (shouldWrong) {
      if (w) {
        w.errorCount++; w.streak = 0; w.status = 'pending'; w.lastWrongAt = Date.now(); w.lastAnswer = lastAnswer || '';
      } else {
        w = { qid, errorCount: 1, streak: 0, status: 'pending', source: null, lastAnswer: lastAnswer || '', lastWrongAt: Date.now(), removed: false };
        wrongbook.push(w);
      }
      return { masteredNow: false, wrongEntry: w };
    }
    if (w && w.status === 'pending') {
      w.streak++;
      if (w.streak >= MASTERY_STREAK) { w.status = 'mastered'; w.source = 'auto'; return { masteredNow: true, wrongEntry: w }; }
    }
    return { masteredNow: false, wrongEntry: w };
  };

  /* 专项重练抽题池（结论 99）：错题 → 未做 → 已答对（降级，需告知）；仅已上架题可被抽到 */
  const buildDrillPool = kpId => {
    const bank = questions.filter(q => q.enabled && q.state === 'published' && q.kpIds.includes(kpId));
    const wrongIds = new Set(wrongPending().map(w => w.qid));
    const answered = new Set(practiceRecords.map(r => r.qid));
    const wrong = [], fresh = [], redo = [];
    bank.forEach(q => {
      if (wrongIds.has(q.id)) wrong.push(q.id);
      else if (!answered.has(q.id)) fresh.push(q.id);
      else redo.push(q.id);
    });
    wrong.sort((a, b) => (wrongbook.find(w => w.qid === b).lastWrongAt) - (wrongbook.find(w => w.qid === a).lastWrongAt));
    const pool = wrong.concat(fresh, redo).slice(0, DRILL_MAX);
    const usedRedo = pool.filter(id => redo.includes(id) && !wrong.includes(id) && !fresh.includes(id)).length;
    return { pool, usedRedo, shortage: wrong.length + fresh.length < pool.length };
  };

  /* ---------------- 面试出题 ---------------- */
  const allocateQuota = (weights, N) => {
    const dims = Object.keys(weights);
    const totalW = dims.reduce((s, d) => s + weights[d], 0);
    const quota = {};
    dims.forEach(d => { quota[d] = Math.max(1, Math.floor(weights[d] / totalW * N)); });
    let sum = dims.reduce((s, d) => s + quota[d], 0);
    const dimsByQuotaDesc = [...dims].sort((a, b) => quota[b] - quota[a]);
    for (let i = 0; sum > N && i < dims.length; i++) { const d = dimsByQuotaDesc[i % dims.length]; if (quota[d] > 1) { quota[d]--; sum--; } }
    for (let i = 0; sum < N && i < dims.length * N; i++) { const d = dims[i % dims.length]; quota[d]++; sum++; }
    return quota;
  };
  const buildInterviewQueue = (tplId, diff, N) => {
    const tpl = templateOf(tplId);
    const quota = allocateQuota(tpl.weights, N);
    const genCap = Math.ceil(N / 3);
    const fail = { code: 20009, message: '人工题与 AI 补生成均不可用，本场无法开始', refunded: true };
    const queue = [];
    let genUsed = 0;
    let failed = false;
    for (const dimId of Object.keys(quota)) {
      if (failed) break;
      let need = quota[dimId];
      const order = [diff, diff === 1 ? 2 : diff - 1, diff === 3 ? 2 : diff + 1, diff === 1 ? 3 : 1, diff === 3 ? 1 : 3];
      for (const d of order) {
        while (need > 0) {
          const pick = interviewQuestions.find(q => q.enabled && q.subId === tpl.subId && q.dimId === dimId && q.diff === d && !queue.some(x => x.q === q));
          if (!pick) break;
          queue.push({ q: pick, aiGen: false });
          need--;
        }
      }
      while (need > 0) {
        if (genUsed >= genCap) { failed = true; break; }
        const bank = aiGenBank[dimId] || ['【AI 补生成】请结合你最近的实践，谈谈你对「' + dimName(dimId) + '」的理解。'];
        const stem = bank[genUsed % bank.length];
        const gen = { id: uid('gen'), dimId, diff, stem, refAnswer: '（AI 现场生成的参考答案快照，仅本场使用，不回写题库。）', keys: stem.replace('【AI 补生成】', '').split(/[，。？]/).filter(s => s.length > 3).slice(0, 3) };
        queue.push({ q: gen, aiGen: true });
        genUsed++; need--;
      }
    }
    if (failed) return { fail };
    return { queue, genUsed };
  };

  /* ---------------- 报告 ---------------- */
  const dimIdByName = name => { const d = dimensions.find(x => x.name === name); return d ? d.id : 'd1'; };
  const ringSVG = (score, size, stroke) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(10, score)) / 10);
    const color = scoreBand(score) === 'good' ? '#16a34a' : scoreBand(score) === 'mid' ? '#d97706' : '#dc2626';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#eceff5" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
      '</svg>';
  };
  const radarSVG = (dims, size) => {
    const cx = size / 2, cy = size / 2, R = size / 2 - 34, n = dims.length;
    const pt = (i, v) => {
      const ang = -Math.PI / 2 + i * 2 * Math.PI / n;
      const r = R * Math.max(0, Math.min(10, v)) / 10;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    };
    let s = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">';
    [2.5, 5, 7.5, 10].forEach(v => {
      const pts = dims.map((_, i) => pt(i, v).join(',')).join(' ');
      s += '<polygon points="' + pts + '" fill="none" stroke="#e3e8f0" stroke-width="1"/>';
    });
    dims.forEach((_, i) => { const p = pt(i, 10); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#e3e8f0"/>'; });
    const poly = dims.map((d, i) => pt(i, d.score).join(',')).join(' ');
    s += '<polygon points="' + poly + '" fill="rgba(79,124,255,.22)" stroke="#4f7cff" stroke-width="2" stroke-linejoin="round"/>';
    dims.forEach((d, i) => {
      const p = pt(i, d.score);
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#4f7cff"/>';
      const lp = pt(i, 12.2);
      s += '<text x="' + lp[0] + '" y="' + lp[1] + '" font-size="10" text-anchor="middle" fill="#697386">' + esc(d.name) + ' ' + d.score + '</text>';
    });
    s += '</svg>';
    return s;
  };
  const statCell = (label, val, cls) => '<div class="stat-cell"><span class="muted small">' + label + '</span><b class="' + (cls || '') + '">' + esc(val) + '</b></div>';

  const renderReportHTML = (ir, opts) => {
    opts = opts || {};
    const band = scoreBand(ir.totalScore);
    const delta = ir.prevTotal == null ? null : round1(ir.totalScore - ir.prevTotal);
    let h = '';
    h += '<div class="rpt-head card">' +
      '<div class="rpt-title">' + esc(ir.tplName) + '<span class="muted">（' + esc(ir.subName) + '）</span>' +
      '<span class="tag ' + diffClass(ir.diff) + '">' + DIFFS[ir.diff] + '</span>' +
      (ir.downgraded ? '<span class="tag warn">降级评分</span>' : '') + '</div>' +
      '<div class="muted small">面试时间：' + fmtDT(ir.at) + ' · 用时 ' + fmtClock(ir.durationSec) + '</div>' +
      (ir.aiGenCount ? '<div class="note info small">本场 ' + ir.actual + ' 题，其中 ' + ir.aiGenCount + ' 题由 AI 现场生成（抽题不足时的补生成，不回写题库）。</div>' : '') +
      (ir.downgraded ? '<div class="note warn small">本场评分在模型不可用期间以降级方式生成，分数仅供参考，老师端可见此标注。</div>' : '') +
      (ir.unansweredCount ? '<div class="note warn small">未作答 ' + ir.unansweredCount + ' 题，已按 0 分计入平均分。</div>' : '') +
      '</div>';
    h += '<div class="rpt-overview card">' +
      '<div class="rpt-ring"><div class="ring-wrap">' + ringSVG(ir.totalScore, 120, 10) +
      '<div class="ring-num ' + band + '">' + ir.totalScore.toFixed(1) + '<i>/10</i></div></div>' +
      '<div class="ring-label">综合评分</div></div>' +
      '<div class="rpt-stats">' +
      statCell('回答准确度', (ir.questions.filter(q => q.score >= 6).length) + '/' + ir.questions.length) +
      statCell('面试时长', fmtClock(ir.durationSec)) +
      statCell('答题数量', ir.actual + ' 题') +
      statCell('相比上次', delta == null ? '暂无可比记录' : (delta > 0 ? '提升 ' + delta.toFixed(1) : delta < 0 ? '下降 ' + Math.abs(delta).toFixed(1) : '持平'), delta == null ? 'muted' : (delta >= 0 ? 'good' : 'bad')) +
      '</div></div>';
    h += '<div class="card"><h3>能力分析</h3><div class="rpt-dims">' +
      '<div class="rpt-radar">' + radarSVG(ir.dims, 240) + '</div>' +
      '<div class="rpt-dimlist">' + ir.dims.map(d =>
        '<div class="dim-row"><span class="dim-name">' + esc(d.name) + '</span>' +
        '<div class="dim-bar"><i style="width:' + (d.score * 10) + '%"></i></div>' +
        '<b class="' + scoreBand(d.score) + '">' + d.score.toFixed(1) + '</b></div>').join('') +
      '</div></div>' +
      '<p class="muted small">趋势对比仅同模板成绩可比；跨模板场次显示「暂无可比记录」。</p></div>';
    h += '<div class="card two-col"><div><h3>做得不错</h3><ul class="pt-list good">' + ir.strengths.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
      '<div><h3>待提升</h3><ul class="pt-list warn">' + ir.improvements.map(m =>
        '<li><b>' + esc(m.text) + '</b><span class="muted small">' + esc(m.advice) + '</span>' +
        (opts.teacher ? '' : (m.kpId ? '<button class="btn tiny primary" data-act="drill-kp" data-kp="' + m.kpId + '">发起「' + esc(kpName(m.kpId)) + '」专项重练</button>' : '')) + '</li>').join('') + '</ul></div></div>';
    h += '<div class="card"><h3>改进建议</h3><ol class="sug-list">' + ir.suggestions.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></div>';
    h += '<div class="card"><h3>逐题点评</h3>' + ir.questions.map((q, i) =>
      '<div class="q-review"><div class="q-review-head"><b>第 ' + (i + 1) + ' 题</b>' +
      '<span class="tag ' + diffClass(ir.diff) + '">' + esc(q.dimName) + '</span>' +
      (q.aiGen ? '<span class="tag gen">AI 补生成</span>' : '') +
      '<span class="score-chip ' + scoreBand(q.score) + '">' + q.score + ' / 10</span></div>' +
      '<p class="q-stem-sm">' + esc(q.stem) + '</p>' +
      '<p class="q-comment">' + esc(q.comment) + '</p>' +
      '<details><summary>展开学员答案原文</summary><pre class="answer-raw">' + esc(q.studentAnswer || '（未作答）') + '</pre></details>' +
      '</div>').join('') + '</div>';
    h += '<div class="rpt-actions">' +
      '<button class="btn primary" data-act="rpt-records">查看历史记录</button>' +
      '<button class="btn" data-act="rpt-again">再来一次</button>' +
      '<button class="btn" data-act="rpt-replay">查看面试回放</button>' +
      '<button class="btn warn" data-act="rpt-regen">重新生成</button></div>';
    return h;
  };

  const buildReportFromSession = IV => {
    const tpl = templateOf(IV.cfg.tplId);
    const scores = IV.queue.map(it => (it.unanswered ? 0 : (it.score == null ? 0 : it.score)));
    const total = round1(scores.reduce((s, x) => s + x, 0) / (scores.length || 1));
    const prev = interviewRecords.filter(r => r.tplId === tpl.id && r.reportReady && r.id !== IV.id).sort((a, b) => b.at - a.at)[0];
    const dims = Object.keys(tpl.weights).map(d => {
      const rows = IV.queue.filter(it => it.q.dimId === d);
      const s = rows.length ? round1(rows.reduce((sum, it) => sum + (it.unanswered ? 0 : (it.score == null ? 0 : it.score)), 0) / rows.length) : 0;
      return { name: dimName(d), weight: round1(tpl.weights[d] / Object.values(tpl.weights).reduce((a, b) => a + b, 0) * 100), score: s };
    });
    const sorted = [...dims].sort((a, b) => b.score - a.score);
    const strengths = sorted.slice(0, 2).map(d => strengthPool[dimIdByName(d.name)] || '整体发挥平稳');
    const improvements = sorted.slice(-2).reverse().map(d => {
      const pool = improvePool[dimIdByName(d.name)];
      return pool ? { text: pool.text, advice: pool.advice, kpId: pool.kpId } : { text: d.name + ' 有提升空间', advice: '保持练习节奏', kpId: null };
    });
    const rec = {
      id: uid('ir'), studentId: IV.studentId, tplId: tpl.id, tplName: tpl.name, subName: subOf(tpl.subId).name,
      diff: IV.cfg.diff, planned: IV.cfg.count, actual: IV.queue.length, durationSec: Math.round(IV.elapsed || 0),
      totalScore: total, prevTotal: prev ? prev.totalScore : null,
      downgraded: !!IV.downgraded, aiGenCount: IV.queue.filter(it => it.aiGen).length,
      unansweredCount: IV.queue.filter(it => it.unanswered).length,
      at: Date.now(), reportReady: true,
      questions: IV.queue.map(it => ({
        stem: it.q.stem, dimId: it.q.dimId, dimName: dimName(it.q.dimId), score: it.unanswered ? 0 : (it.score || 0),
        aiGen: !!it.aiGen, studentAnswer: (it.chain || []).join('\n——追问——\n') || '',
        comment: it.unanswered ? '本题超时未作答，已按 0 分计入平均分。' : (it.comment || '回答整体平稳。')
      })),
      dims, strengths, improvements,
      suggestions: [
        '针对本次的两个待提升项，各完成一次对应知识点的专项重练',
        '把本场回答里的卡壳点整理成自己的素材库，练习「结论 → 展开 → 例子」的表达结构',
        '保持节奏：每天一次短练习 + 每周一场完整面试，观察同模板下的分数变化'
      ],
      transcript: (IV.msgs || []).map(m => ({ role: m.role, text: m.text }))
    };
    interviewRecords.unshift(rec);
    return rec;
  };
  const buildReportFromRecord = ir => {
    ir.reportReady = true;
    ir.prevTotal = (() => {
      const prev = interviewRecords.filter(r => r.tplId === ir.tplId && r.reportReady && r.id !== ir.id).sort((a, b) => b.at - a.at)[0];
      return prev ? prev.totalScore : null;
    })();
    return ir;
  };
  /* 覆盖式重新生成（结论 114）：按已落库的逐题评分重新汇总，老师备注为独立时间线不受影响 */
  const regenerateReport = ir => {
    ir.totalScore = round1(ir.questions.reduce((s, q) => s + q.score, 0) / (ir.questions.length || 1));
    ir.reportReady = true;
    return ir;
  };

  /* ---------------- 后台看板 ---------------- */
  const growthSeries = days => {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setTime(d.getTime() - i * DAY);
      let v = 0;
      const idx = days - i;
      if (idx > days - 12) v = [1, 0, 1, 2, 0, 1, 1, 0, 2, 1, 0, 4][(i + 12) % 12] || 0;
      else if (idx > days - 30) v = (i % 5 === 0) ? 1 : 0;
      out.push({ t: d.getTime(), v });
    }
    return out;
  };
  const questionDistribution = () => subjects.map(s => ({
    name: s.name, icon: s.icon, color: s.color, count: questionsOfSubject(s.id).length
  }));

  return {
    TYPES, DIFFS, diffClass, scoreBand, Q_STATES, stateClass, QUOTA_DAILY, IV_TIMEOUT, DRILL_MAX, MASTERY_STREAK,
    esc, pad2, maskPhone, fmtClock, fmtDT, fmtMD, fmtDate, dayKey, round1, uid, ts, DAY, shuffle,
    subjects, kpCategories, knowledgePoints, courses, stages, routes, routeRefs, topics, questions,
    dimensions, templates, interviewQuestions, aiGenBank, DIM_KP, permGroups, roles, VIEW_ONLY,
    student, learned, jumpLog, practiceRecords, wrongbook,
    ivLedger, interviewRecords, students, otherStudentMetrics, adminUsers, opLogs, settings,
    strengthPool, improvePool,
    subOf, kpName, catName, dimName, topicName, kpOf, catOf, courseOf, stageOf, routeOf, questionOf, ivQuestionOf, templateOf, dimOf, roleOf, bvidOf,
    routeRefsOf, courseReferrers, orphanCourses, stagesOf, routesOf, coursesOf,
    questionsOfStage, publishedQuestionsOfStage, stageQuestionCount, questionsOfSubject,
    wrongItems, wrongPending, wrongMastered, wrongLevel,
    learnedCountOfRoute, learnedCountOfStudent, accuracyOf, masteryOf, practiceDays, streakDays, last7Days,
    todayLedger, remainingQuota,
    recordPractice, judgeObjective, answerText, correctText, buildDrillPool,
    scoreShortAnswer, scoreInterviewAnswer, allocateQuota, buildInterviewQueue,
    buildReportFromSession, buildReportFromRecord, regenerateReport, renderReportHTML, ringSVG, radarSVG, statCell,
    growthSeries, questionDistribution,
    addLog: entry => opLogs.unshift(Object.assign({ t: Date.now(), user: 'admin', ip: '192.168.1.10' }, entry))
  };
})();
