/* 轻悦智学平台 —— 管理后台原型逻辑（第 34 轮合并反转版：云枢全集 ∪ 轻悦独有，权限点裁剪） */
(function () {
  'use strict';
  const DB = window.DB;
  const esc = DB.esc;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------------- 图标 ---------------- */
  const P = {
    home: '<path d="M4 11.2 12 4.5l8 6.7"/><path d="M6 10v9.5h4.6v-5h2.8v5H18V10"/>',
    book: '<path d="M5 4.5h6.5a2.5 2.5 0 0 1 0 14H5Z"/><path d="M19 4.5h-6.5"/>',
    doc: '<path d="M7 3.5h7L18.5 8v12.5H7z"/><path d="M14 3.5V8h4.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
    tree: '<circle cx="12" cy="5.5" r="2.2"/><circle cx="5.5" cy="18.5" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/><path d="M12 7.7v4m0 0-5.2 4.6M12 11.7l5.2 4.6"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.9-3.2 3-4.8 5.5-4.8s4.6 1.6 5.5 4.8"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.6 14.6c2.7.1 4.3 1.6 5 4.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.4M12 18.1v2.4M20.5 12h-2.4M5.9 12H3.5M18 6l-1.7 1.7M7.7 16.3 6 18M18 18l-1.7-1.7M7.7 7.7 6 6"/>',
    log: '<path d="M7 3.5h7L18.5 8v12.5H7z"/><path d="M10 12h5M10 15.5h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M5 19h3L19.5 7.5a2.1 2.1 0 0 0-3-3L5 16v3Z"/>',
    trash: '<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M7 6.5l1 13h8l1-13"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 20 20"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 15v4.5h15V15"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 15v4.5h15V15"/>',
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17.2v.4"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>',
    eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
    board: '<path d="M4 4.5h16v15H4z"/><path d="M12 4.5v15M4 9.5h8M12 14.5h8"/>',
    route: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
    shield: '<path d="M12 3.5 19 6v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-2.5Z"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2.5h-15L6 16Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sliders: '<path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>'
  };
  const ic = (name, size) => '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + P[name] + '</svg>';

  /* ---------------- Toast / 弹层 ---------------- */
  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }
  function openModal(title, bodyHTML, opts) {
    opts = opts || {};
    const root = $('#layer-root');
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '">' +
      '<div class="modal-head"><b>' + title + '</b><button class="x">&times;</button></div>' +
      '<div class="modal-body">' + bodyHTML + '</div>' +
      (opts.foot === false ? '' : '<div class="modal-foot"></div>') + '</div>';
    root.appendChild(mask);
    mask.querySelector('.x').onclick = () => mask.remove();
    mask.addEventListener('click', e => { if (e.target === mask) mask.remove(); });
    return { mask, body: mask.querySelector('.modal-body'), foot: mask.querySelector('.modal-foot'), close: () => mask.remove() };
  }
  function confirmDialog(o) {
    const m = openModal(o.title, '<p class="muted small">' + o.text + '</p>');
    m.foot.innerHTML = '<button class="btn" data-x="c">取消</button><button class="btn ' + (o.danger ? 'danger-solid' : 'primary') + '" data-x="ok">' + (o.okText || '确定') + '</button>';
    $('[data-x=c]', m.foot).onclick = m.close;
    $('[data-x=ok]', m.foot).onclick = () => { m.close(); o.onOk && o.onOk(); };
    return m;
  }
  function downloadCSV(name, rows) {
    const csv = '\ufeff' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function randomPwd() {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  /* 搜索框重渲染后恢复焦点与光标（此前被调用但从未定义，属既有隐患，此处补上） */
  function refocus(sel) {
    const el = $(sel);
    if (!el) return;
    const v = el.value;
    el.focus();
    el.value = '';
    el.value = v;
  }
  /* 相对时间：x 分钟前 / x 小时前 / 昨天 / 更早回落到 MM-DD */
  function relTime(t) {
    const diff = Date.now() - t;
    if (diff < 60e3) return '刚刚';
    if (diff < 3600e3) return Math.floor(diff / 60e3) + ' 分钟前';
    if (diff < 86400e3) return Math.floor(diff / 3600e3) + ' 小时前';
    if (diff < 172800e3) return '昨天';
    return DB.fmtMD(t).slice(0, 5);
  }
  /* 播放量按万格式化：≥1万 → X.X万，null → '—' */
  function fmtViews(v) {
    if (v == null) return '—';
    if (v >= 10000) { const w = (v / 10000).toFixed(1); return (w.endsWith('.0') ? w.slice(0, -2) : w) + '万'; }
    return String(v);
  }
  /* BV 号粉色 monospace 徽章，可点击外链 bilibili */
  function bvBadge(url) {
    const u = url || '';
    if (!u) return '<span class="bv-badge none" title="无课程链接">无BV号</span>';
    return '<a class="bv-badge" href="' + esc(u) + '" target="_blank" rel="noopener" title="在 bilibili 打开">' + esc(DB.bvidOf(u)) + '</a>';
  }
  /* 日志语义色映射（logType 分类 → tag 配色） */
  const LOG_TAG_CLS = { '登录': 'gen', '新增·创建·上传': 'good', '修改·编辑': 'primary', '删除': 'bad', '禁用·启用': 'warn', '其他': '' };

  /* ---------------- 会话与权限 ---------------- */
  const ME = { user: null };
  const role = () => DB.roleOf(ME.user.roleId);
  const can = p => {
    if (!ME.user) return false;
    const r = role();
    return r.perms === 'ALL' || r.perms.includes(p);
  };
  const isSuper = () => role().code === 'super';

  /* ---------------- 登录 ---------------- */
  let loginFails = 0;
  function renderLogin() {
    $('#login-wrap').style.display = 'flex';
    $('#layout').classList.remove('show');
    $('#login-wrap').innerHTML =
      '<div class="login-card">' +
      '<div class="logo">轻</div><h1>' + esc(DB.settings.platformName) + ' · 管理后台</h1><div class="sub">内容维护 · 审核流转 · 学员观察 · 仅 PC 端使用</div>' +
      '<div class="field"><label>管理员账号</label><input type="text" id="ad-user" placeholder="用户名（仅支持用户名登录）"></div>' +
      '<div class="field"><label>登录密码</label><input type="password" id="ad-pwd" placeholder="密码"></div>' +
      '<label class="check-line" style="margin-bottom:14px"><input type="checkbox" class="checkbox" id="ad-remember" checked>记住登录状态</label>' +
      '<button class="btn primary" style="width:100%;padding:10px" id="ad-login">登录后台</button>' +
      '<div class="row between mt12"><a id="ad-forgot" class="small" style="cursor:pointer">忘记密码？</a><a href="../student/index.html" class="small">返回学员前台</a></div>' +
      '<div class="login-note">与学员端是<b>两套独立账号体系</b>，不互通。<br>演示账号（密码均为 123456）：<br>admin 超管 · audit1 内容审核 · ops1 运营人员 · teacher1 老师（teacher2 已禁用）</div></div>';
    $('#ad-forgot').onclick = () => toast('请联系超级管理员重置密码（后台重置为随机短密码）');
    $('#ad-login').onclick = () => {
      const u = $('#ad-user').value.trim(), p = $('#ad-pwd').value;
      const found = DB.adminUsers.find(x => x.username === u);
      if (!found || p !== '123456') {
        loginFails++;
        if (loginFails >= 5) { toast('连续错误 5 次，后台账号已临时锁定 5 分钟（30010）', 'bad'); loginFails = 0; return; }
        toast('后台账号或密码错误（30009），还可尝试 ' + (5 - loginFails) + ' 次', 'bad'); return;
      }
      if (found.status === 0) { toast('该后台账号已被禁用（30011）', 'bad'); return; }
      loginFails = 0;
      ME.user = found;
      found.lastLogin = Date.now();
      DB.addLog({ user: found.username, action: '登录', target: '管理后台', detail: '后台登录成功' });
      enterAdmin();
    };
    $('#ad-pwd').addEventListener('keydown', e => { if (e.key === 'Enter') $('#ad-login').click(); });
  }
  function doLogout() {
    DB.addLog({ user: ME.user.username, action: '登出', target: '管理后台', detail: '' });
    ME.user = null;
    location.hash = '';
    renderLogin();
  }

  /* ---------------- 菜单（4 组 13 项，按权限点裁剪） ---------------- */
  const MENUS = [
    { group: '概览', items: [{ id: 'dashboard', name: '数据看板', icon: 'board', perm: null }] },
    {
      group: '内容管理', items: [
        { id: 'subject', name: '学科管理', icon: 'book', perm: 'p301' },
        { id: 'courses', name: 'B站课程库', icon: 'doc', perm: 'p301' },
        { id: 'routes', name: '学习路线管理', icon: 'route', perm: 'p301' },
        { id: 'qbank', name: '题库管理', icon: 'edit', perm: 'p101' },
        { id: 'ibank', name: '面试题库管理', icon: 'chat', perm: 'p201' },
        { id: 'kptree', name: '知识点树管理', icon: 'tree', perm: 'p701' },
        { id: 'templates', name: '面试模板管理', icon: 'sliders', perm: 'p801' },
        { id: 'dims', name: '维度字典管理', icon: 'target', perm: 'p901' }
      ]
    },
    { group: '学员管理', items: [{ id: 'students', name: '学员管理', icon: 'users', perm: 'p401' }] },
    {
      group: '系统管理', items: [
        { id: 'ausers', name: '用户管理', icon: 'gear', perm: 'p501' },
        { id: 'roles', name: '角色管理', icon: 'shield', perm: 'p501' },
        { id: 'logs', name: '操作日志', icon: 'log', perm: 'p601' },
        { id: 'settings', name: '系统设置', icon: 'sliders', perm: 'p602' }
      ]
    }
  ];
  const PAGE_TITLES = {
    dashboard: '数据看板', subject: '学科管理', courses: 'B站课程库', routes: '学习路线管理',
    qbank: '题库管理', ibank: '面试题库管理', kptree: '知识点树管理', templates: '面试模板管理',
    dims: '维度字典管理', students: '学员管理', ausers: '用户管理', roles: '角色管理', logs: '操作日志', settings: '系统设置'
  };
  const PAGE_PERMS = {
    subject: 'p301', courses: 'p301', routes: 'p301', qbank: 'p101', ibank: 'p201',
    kptree: 'p701', templates: 'p801', dims: 'p901', students: 'p401',
    ausers: 'p501', roles: 'p501', logs: 'p601', settings: 'p602'
  };

  function enterAdmin() {
    $('#login-wrap').style.display = 'none';
    $('#layout').classList.add('show');
    $('#tb-user').textContent = ME.user.name;
    $('#tb-role').textContent = role().name;
    $('#tb-collapse').onclick = () => {
      $('#sidebar').classList.toggle('collapsed');
      $('#main').classList.toggle('wide');
    };
    $('#tb-bell').onclick = () => toast('通知铃铛为预留入口（本期无站内消息流程，角标按 0 处理）');
    $('#tb-userbox').onclick = e => {
      e.stopPropagation();
      $('#tb-dropdown').classList.toggle('show');
    };
    document.addEventListener('click', () => $('#tb-dropdown').classList.remove('show'));
    $('#dd-front').onclick = () => { location.href = '../student/index.html'; };
    $('#dd-logout').onclick = () => confirmDialog({ title: '退出登录？', text: '退出后将返回后台登录页。', okText: '退出', danger: true, onOk: doLogout });
    renderSidebar();
    if (!location.hash || location.hash === '#') location.hash = '#/dashboard';
    route();
  }

  function renderSidebar() {
    const cur = (location.hash || '#/dashboard').replace('#/', '').split('?')[0];
    $('#sidebar').innerHTML = '<div class="brand"><span class="logo">轻</span><span class="brand-name">' + esc(DB.settings.platformName) + '</span></div>' +
      MENUS.map(g => {
        const items = g.items.filter(it => !it.perm || can(it.perm));
        if (!items.length) return '';
        return '<div class="side-group">' + g.group + '</div>' +
        items.map(it => '<button class="side-item ' + (cur === it.id ? 'active' : '') + '" data-page="' + it.id + '" title="' + esc(it.name) + '">' + ic(it.icon, 17) + it.name + '</button>').join('');
      }).join('');
    $$('#sidebar [data-page]').forEach(b => b.onclick = () => { location.hash = '#/' + b.dataset.page; });
  }

  function route() {
    if (!ME.user) { renderLogin(); return; }
    const page = (location.hash || '#/dashboard').replace('#/', '').split('?')[0];
    renderSidebar();
    $('#tb-title').textContent = PAGE_TITLES[page] || '数据看板';
    const fn = PAGES[page] || PAGES.dashboard;
    if (PAGE_PERMS[page] && !can(PAGE_PERMS[page])) {
      $('#view').innerHTML = '<div class="card empty">' + ic('alert', 26) + '<br><br>当前角色（' + esc(role().name) + '）无此模块权限，入口已按权限点隐藏。<br><button class="btn primary" onclick="location.hash=\'#/dashboard\'">返回看板</button></div>';
      return;
    }
    fn();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ================= 数据看板（10.3） ================= */
  function renderDashboard() {
    const aiReports = DB.interviewRecords.filter(r => r.reportReady).length;
    const aiAll = DB.ivLedger.filter(l => l.status !== '出题失败已退还').length;
    const todayKey = DB.dayKey(Date.now());
    const regToday = DB.students.filter(s => DB.dayKey(s.createdAt) === todayKey).length;
    const reg7 = DB.growthSeries(7).reduce((s, d) => s + d.v, 0);
    const qDated = DB.questions.filter(q => q.createdAt);
    const qToday = qDated.filter(q => DB.dayKey(q.createdAt) === todayKey).length;
    const ivToday = DB.interviewRecords.filter(r => DB.dayKey(r.at) === todayKey).length;
    $('#view').innerHTML =
      '<div class="stat-cards">' +
      statCard('学科数量', DB.subjects.length, '按学科字典实时统计，含兜底分类',
        '<div class="trend neutral">数量口径，无时间维度</div>') +
      statCard('题目数量', DB.questions.length, '刷题题库（面试题库另计 ' + DB.interviewQuestions.length + ' 道）',
        qDated.length ? '<div class="trend">今日 +' + qToday + ' 道新题</div>' : '<div class="trend neutral">存量口径，题目未含录入时间</div>') +
      statCard('注册用户', DB.students.length, '近 7 天 +' + reg7 + ' · 手机号唯一，脱敏展示',
        '<div class="trend">今日 +' + regToday + ' 人注册</div>') +
      statCard('AI面试次数', aiReports, '已生成报告 ' + aiReports + ' 场 · 已发起 ' + aiAll + ' 次',
        ivToday ? '<div class="trend">今日 +' + ivToday + ' 场</div>' : '<div class="trend neutral">今日暂无发起</div>') +
      '</div>' +
      '<div class="card"><h3>快捷操作</h3><div class="quick-grid">' +
      quickItem('routes', 'route', '管理学习路线', '路线列表与课程引用') +
      quickItem('routes', 'plus', '创建新路线', '打开新建路线弹窗', 'create-route') +
      quickItem('courses', 'book', 'B站课程库', '课程维护与批量导入') +
      '</div></div>' +
      '<div class="dash-grid">' +
      '<div><div class="card"><div class="row between"><h3 style="margin:0">用户增长趋势</h3><div class="range-btns" id="gr-range"><button data-r="7" class="on">7 天</button><button data-r="30">30 天</button><button data-r="90">90 天</button></div></div>' +
      '<div id="gr-chart" class="mt12"></div><p class="muted small">统计的是注册，不是活跃；口径：区间内新注册学员数按注册日归集。</p></div>' +
      '<div class="card"><div class="row between"><h3 style="margin:0">最近活动</h3><a href="#/logs">查看全部 →</a></div>' +
      '<div class="act-list mt8">' +
      DB.opLogs.slice(0, 6).map(l =>
        '<div class="act-row"><span class="tag ' + (LOG_TAG_CLS[logType(l.action)] || '') + '">' + esc(l.action) + '</span>' +
        '<span class="grow small act-target" title="' + esc(l.target + (l.detail ? '：' + l.detail : '')) + '">' + esc(l.target + (l.detail ? '：' + l.detail : '')) + '</span>' +
        '<span class="muted small act-time">' + relTime(l.t) + '</span></div>').join('') +
      '</div></div></div>' +
      '<div><div class="card"><h3>题目学科分布</h3><div id="dist-chart"></div><p class="muted small">与阶段计数同源；知识点维度计数存在重叠，不等于题目总数。</p></div></div>' +
      '</div>';
    drawGrowth(7);
    drawDist();
    $$('#gr-range button').forEach(b => b.onclick = () => {
      $$('#gr-range button').forEach(x => x.classList.toggle('on', x === b));
      drawGrowth(+b.dataset.r);
    });
    $$('#view [data-quick]').forEach(b => b.onclick = () => {
      if (b.dataset.qa) window.__qy_admin_pending = b.dataset.qa;
      location.hash = '#/' + b.dataset.quick;
    });
  }
  function statCard(lb, v, sub, trend) {
    return '<div class="sc"><div class="lb">' + lb + '</div><div class="v">' + v + '</div><div class="sub">' + sub + '</div>' + (trend || '') + '</div>';
  }
  function quickItem(page, icon, t, d, qa) {
    return '<button class="quick-item" data-quick="' + page + '"' + (qa ? ' data-qa="' + qa + '"' : '') + '><span class="ic">' + ic(icon, 18) + '</span><div class="t">' + t + '</div><div class="d">' + d + '</div></button>';
  }
  /* 手写 SVG 平滑折线面积图：Catmull-Rom → 三次贝塞尔，双层点 + 深色 tooltip + 描边入场动画 */
  function drawGrowth(days) {
    const data = DB.growthSeries(days);
    const W = 640, H = 250, padL = 44, padR = 18, padT = 20, padB = 34;
    const iw = W - padL - padR, ih = H - padT - padB;
    const n = data.length;
    const max = Math.max(1, ...data.map(d => d.v));
    const xAt = i => padL + (n === 1 ? iw / 2 : i * iw / (n - 1));
    const yAt = v => padT + ih - (v / max) * ih;
    const pts = data.map((d, i) => [xAt(i), yAt(d.v)]);
    let line = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      line += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
        ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
        ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    let svg = '<svg class="growth-svg" width="100%" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    svg += '<defs><linearGradient id="gr-area-grad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="25%" stop-color="#4f7cff" stop-opacity=".25"/><stop offset="100%" stop-color="#4f7cff" stop-opacity=".01"/></linearGradient></defs>';
    for (let k = 1; k <= 4; k++) {
      const y = yAt(max * k / 4);
      svg += '<line class="grid-line" x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '"/>';
      svg += '<text class="axis-tick" x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end">' + Math.round(max * k / 4) + '</text>';
    }
    svg += '<line x1="' + padL + '" y1="' + (padT + ih) + '" x2="' + (W - padR) + '" y2="' + (padT + ih) + '" stroke="#e0e5ef"/>';
    svg += '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + ih) + '" stroke="#e0e5ef"/>';
    svg += '<path class="growth-area" d="' + line + ' L' + (W - padR) + ' ' + (padT + ih) + ' L' + padL + ' ' + (padT + ih) + ' Z" fill="url(#gr-area-grad)"/>';
    svg += '<path class="growth-line" d="' + line + '" fill="none" stroke="#4f7cff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
    const step = Math.max(1, Math.ceil(n / 8));
    data.forEach((d, i) => {
      if (i % step !== 0) return;
      svg += '<text class="axis-tick" x="' + pts[i][0].toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + DB.fmtMD(d.t).slice(0, 5) + '</text>';
    });
    pts.forEach((p, i) => {
      svg += '<circle class="growth-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="#4f7cff" stroke="#fff" stroke-width="2" data-dot="' + i + '"/>';
      svg += '<circle class="dot-hit" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="14" fill="transparent" data-hit="' + i + '"/>';
    });
    svg += '<g class="gr-tip" opacity="0" style="pointer-events:none">' +
      '<rect class="gr-tip-bg" rx="7" width="110" height="38" fill="#1d2333" opacity=".95"/>' +
      '<text class="gr-tip-v" fill="#fff" font-size="13" font-weight="600" text-anchor="middle"></text>' +
      '<text class="gr-tip-l" fill="rgba(255,255,255,.72)" font-size="10.5" text-anchor="middle"></text></g>';
    svg += '</svg>';
    const box = $('#gr-chart');
    box.innerHTML = svg;
    const path = $('.growth-line', box);
    if (path && path.getTotalLength) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset .9s ease';
      requestAnimationFrame(() => { path.style.strokeDashoffset = '0'; });
    }
    const tip = $('.gr-tip', box), tipBg = $('.gr-tip-bg', box), tipV = $('.gr-tip-v', box), tipL = $('.gr-tip-l', box);
    const showTip = i => {
      const p = pts[i], tw = 110, th = 38;
      let tx = p[0] - tw / 2, ty = p[1] - th - 16;
      if (tx < 4) tx = 4;
      if (tx + tw > W - 4) tx = W - tw - 4;
      if (ty < 4) ty = p[1] + 16;
      tipBg.setAttribute('x', tx); tipBg.setAttribute('y', ty);
      tipV.setAttribute('x', tx + tw / 2); tipV.setAttribute('y', ty + 17);
      tipL.setAttribute('x', tx + tw / 2); tipL.setAttribute('y', ty + 31);
      tipV.textContent = data[i].v + ' 人';
      tipL.textContent = DB.fmtMD(data[i].t).slice(0, 5) + ' 新增注册';
      tip.setAttribute('opacity', '1');
      const dot = $('[data-dot="' + i + '"]', box);
      if (dot) dot.setAttribute('r', '6');
    };
    const hideTip = () => {
      tip.setAttribute('opacity', '0');
      $$('.growth-dot', box).forEach(d => d.setAttribute('r', '4'));
    };
    $$('.dot-hit', box).forEach(hit => {
      hit.addEventListener('mouseenter', () => showTip(+hit.dataset.hit));
      hit.addEventListener('mouseleave', hideTip);
    });
  }
  function drawDist() {
    const dist = DB.questionDistribution();
    const max = Math.max(1, ...dist.map(d => d.count));
    $('#dist-chart').innerHTML = dist.map(d =>
      '<div class="dist-row"><span class="dist-name">' + d.icon + ' ' + esc(d.name) + '</span>' +
      '<div class="dist-bar"><i style="width:' + (d.count / max * 100) + '%;background:' + d.color + '"></i></div>' +
      '<b>' + d.count + '</b></div>').join('');
  }

  /* ================= 学科管理（10.4） ================= */
  function renderSubject() {
    const withStages = DB.subjects.filter(s => DB.stagesOf(s.id).length).length;
    $('#view').innerHTML =
      '<div class="stat-cards">' +
      statCard('总学科数', DB.subjects.length, '9 个预置学科') +
      statCard('有阶段的学科', withStages, '其余学科空态运行') +
      statCard('阶段总数', DB.stages.length, '学科内严格有序') +
      statCard('题目总数', DB.questions.length, '挂载在阶段下') +
      '</div>' +
      '<div class="row between" style="margin-bottom:14px"><h3 style="margin:0">学科列表</h3>' +
      (can('p302') ? '<button class="btn primary" id="sub-add">' + ic('plus', 14) + '新增学科</button>' : '') + '</div>' +
      '<div class="subject-grid">' +
      DB.subjects.sort((a, b) => a.order - b.order).map(s => {
        const sts = DB.stagesOf(s.id);
        return '<div class="card subject-card"><div class="row">' +
          '<div class="sub-icon" style="background:' + s.color + '1a;color:' + s.color + '">' + s.icon + '</div>' +
          '<div class="grow"><div class="row"><b>' + esc(s.name) + '</b><span class="tag">排序 ' + s.order + '</span><span class="tag ' + (s.enabled ? 'good' : 'off') + '">' + (s.enabled ? '启用' : '停用') + '</span></div>' +
          '<div class="muted small mt8">' + esc(s.desc) + '</div></div>' +
          '<div class="row" style="gap:4px">' +
          (can('p303') ? '<button class="btn tiny" data-sub-up="' + s.id + '" ' + (s.order === 1 ? 'disabled' : '') + '>' + ic('up', 13) + '</button>' +
          '<button class="btn tiny" data-sub-down="' + s.id + '" ' + (s.order === DB.subjects.length ? 'disabled' : '') + '>' + ic('down', 13) + '</button>' +
          '<button class="btn tiny" data-sub-edit="' + s.id + '">编辑</button>' : '') +
          (can('p304') ? '<button class="btn tiny danger" data-sub-del="' + s.id + '">删除</button>' : '') +
          '</div></div>' +
          '<div class="sub-stats mt12"><span>课程 <b>' + DB.coursesOf(s.id).length + '</b></span><span>路线 <b>' + DB.routesOf(s.id).length + '</b></span><span>题目 <b>' + DB.questionsOfSubject(s.id).length + '</b></span></div>' +
          '<div class="sub-stages mt12">' +
          (sts.length ? sts.map(st =>
            '<div class="sub-stage-row"><span class="grow">' + esc(st.name) + '</span>' +
            '<button class="switch ' + (st.enabled ? 'on' : '') + '" data-st-sw="' + st.id + '" ' + (can('p303') ? '' : 'disabled') + '></button>' +
            (can('p303') ? '<button class="btn tiny" data-st-up="' + st.id + '" ' + (st.order === 1 ? 'disabled' : '') + '>' + ic('up', 12) + '</button>' +
            '<button class="btn tiny" data-st-down="' + st.id + '" ' + (st.order === sts.length ? 'disabled' : '') + '>' + ic('down', 12) + '</button>' +
            '<button class="btn tiny" data-st-edit="' + st.id + '">编辑</button>' : '') +
            (can('p304') ? '<button class="btn tiny danger" data-st-del="' + st.id + '">删除</button>' : '') + '</div>').join('')
            : '<p class="muted small">该学科暂无阶段</p>') +
          (can('p302') ? '<button class="btn tiny" data-st-add="' + s.id + '" style="margin-top:8px">' + ic('plus', 12) + '添加阶段</button>' : '') +
          '</div></div>';
      }).join('') + '</div>';
    const addBtn = $('#sub-add');
    if (addBtn) addBtn.onclick = () => subjectModal(null);
    $$('#view [data-sub-up]').forEach(b => b.onclick = () => moveSubject(b.dataset.subUp, -1));
    $$('#view [data-sub-down]').forEach(b => b.onclick = () => moveSubject(b.dataset.subDown, 1));
    $$('#view [data-sub-edit]').forEach(b => b.onclick = () => subjectModal(DB.subOf(b.dataset.subEdit)));
    $$('#view [data-sub-del]').forEach(b => b.onclick = () => deleteSubject(DB.subOf(b.dataset.subDel)));
    $$('#view [data-st-sw]').forEach(b => b.onclick = () => {
      const st = DB.stageOf(b.dataset.stSw);
      st.enabled = !st.enabled;
      DB.addLog({ user: ME.user.username, action: st.enabled ? '启用阶段' : '禁用阶段', target: st.name, detail: '' });
      toast(st.enabled ? '已启用' : '已禁用（历史数据不受影响）');
      renderSubject();
    });
    $$('#view [data-st-up]').forEach(b => b.onclick = () => moveStage(b.dataset.stUp, -1));
    $$('#view [data-st-down]').forEach(b => b.onclick = () => moveStage(b.dataset.stDown, 1));
    $$('#view [data-st-edit]').forEach(b => b.onclick = () => stageModal(DB.stageOf(b.dataset.stEdit)));
    $$('#view [data-st-del]').forEach(b => b.onclick = () => deleteStage(DB.stageOf(b.dataset.stDel)));
    $$('#view [data-st-add]').forEach(b => b.onclick = () => stageModal(null, b.dataset.stAdd));
  }
  function moveSubject(id, dir) {
    const s = DB.subOf(id);
    const other = DB.subjects.find(x => x.order === s.order + dir);
    if (!other) return;
    const t = s.order; s.order = other.order; other.order = t;
    renderSubject();
  }
  function moveStage(id, dir) {
    const st = DB.stageOf(id);
    const other = DB.stages.find(x => x.subId === st.subId && x.order === st.order + dir);
    if (!other) return;
    const t = st.order; st.order = other.order; other.order = t;
    renderSubject();
  }
  function subjectModal(s) {
    const isNew = !s;
    const colors = ['#4f7cff', '#7a5cff', '#e05656', '#0ea5a4', '#d97706', '#16a34a', '#ec4899', '#8b5cf6'];
    const m = openModal(isNew ? '新增学科' : '编辑学科',
      '<div class="field-grid">' +
      '<div class="field"><label>名称（必填）</label><input type="text" id="sm-name" value="' + (s ? esc(s.name) : '') + '"></div>' +
      '<div class="field"><label>图标 Emoji（必填）</label><input type="text" id="sm-icon" value="' + (s ? s.icon : '') + '" placeholder="如 ☕"></div></div>' +
      '<div class="field"><label>描述（必填）</label><textarea id="sm-desc">' + (s ? esc(s.desc) : '') + '</textarea></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>排序号</label><input type="number" id="sm-order" min="1" value="' + (s ? s.order : DB.subjects.length + 1) + '"></div>' +
      '<div class="field"><label>主题颜色（预置色板）</label><div class="row" style="gap:6px" id="sm-colors">' +
      colors.map(c => '<button class="color-dot ' + (s && s.color === c ? 'on' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>').join('') + '</div></div></div>');
    let color = s ? s.color : colors[0];
    $$('#sm-colors [data-color]', m.mask).forEach(b => b.onclick = () => {
      color = b.dataset.color;
      $$('#sm-colors [data-color]', m.mask).forEach(x => x.classList.toggle('on', x === b));
    });
    m.foot.innerHTML = '<button class="btn" id="sm-c">取消</button><button class="btn primary" id="sm-ok">保存</button>';
    $('#sm-c', m.mask).onclick = m.close;
    $('#sm-ok', m.mask).onclick = () => {
      const name = $('#sm-name', m.mask).value.trim();
      const icon = $('#sm-icon', m.mask).value.trim();
      const desc = $('#sm-desc', m.mask).value.trim();
      if (!name || !icon || !desc) { toast('名称、图标、描述均为必填', 'bad'); return; }
      const order = +$('#sm-order', m.mask).value || 1;
      if (isNew) {
        DB.subjects.push({ id: DB.uid('sub'), name, icon, color, desc, order, enabled: true });
        DB.addLog({ user: ME.user.username, action: '新增学科', target: name, detail: '' });
      } else { Object.assign(s, { name, icon, color, desc, order }); DB.addLog({ user: ME.user.username, action: '修改学科', target: name, detail: '' }); }
      m.close(); toast('已保存', 'good'); renderSubject();
    };
  }
  function stageModal(st, subId) {
    const isNew = !st;
    const sid = st ? st.subId : subId;
    const m = openModal(isNew ? '新增阶段 · ' + esc(DB.subOf(sid).name) : '编辑阶段',
      '<div class="field"><label>图标（留空默认）</label><input type="text" id="st-icon" value="' + (st && st.icon ? esc(st.icon) : '') + '" placeholder="留空使用默认图标"></div>' +
      '<div class="field"><label>阶段名称（必填）</label><input type="text" id="st-name" value="' + (st ? esc(st.name) : '') + '"></div>' +
      '<div class="field"><label>排序号</label><input type="number" id="st-order" min="1" value="' + (st ? st.order : DB.stagesOf(sid).length + 1) + '"></div>');
    m.foot.innerHTML = '<button class="btn" id="st-c">取消</button><button class="btn primary" id="st-ok">保存</button>';
    $('#st-c', m.mask).onclick = m.close;
    $('#st-ok', m.mask).onclick = () => {
      const name = $('#st-name', m.mask).value.trim();
      if (!name) { toast('阶段名称不能为空', 'bad'); return; }
      const order = +$('#st-order', m.mask).value || 1;
      const icon = $('#st-icon', m.mask).value.trim();
      if (isNew) {
        DB.stages.push({ id: DB.uid('st'), subId: sid, name, order, enabled: true, icon });
        DB.addLog({ user: ME.user.username, action: '新增阶段', target: name, detail: '学科：' + DB.subOf(sid).name });
      } else { st.name = name; st.order = order; st.icon = icon; DB.addLog({ user: ME.user.username, action: '修改阶段', target: name, detail: '' }); }
      m.close(); toast('已保存', 'good'); renderSubject();
    };
  }
  function deleteSubject(s) {
    const sts = DB.stagesOf(s.id);
    const qn = DB.questionsOfSubject(s.id).length;
    if (sts.length) {
      const m = openModal('无法删除',
        '<div class="note danger">「' + esc(s.name) + '」' + (qn ? '下有 ' + sts.length + ' 个阶段与 ' + qn + ' 道题目' : '下有 ' + sts.length + ' 个阶段') + '，删除被阻断（30007）。</div>' +
        '<p class="muted small mt8">删除前须无阶段；请先处理其下阶段与题目，或改用「停用」隐藏入口。</p>');
      m.foot.innerHTML = '<button class="btn" id="x1">我知道了</button>';
      $('#x1', m.mask).onclick = m.close;
      return;
    }
    confirmDialog({ title: '删除学科？', text: '「' + esc(s.name) + '」下无阶段，将逻辑删除。', okText: '删除', danger: true, onOk: () => { DB.subjects.splice(DB.subjects.indexOf(s), 1); DB.addLog({ user: ME.user.username, action: '删除学科', target: s.name, detail: '逻辑删除' }); toast('已删除'); renderSubject(); } });
  }
  function deleteStage(st) {
    const qn = DB.stageQuestionCount(st.id);
    if (qn) {
      const m = openModal('无法删除',
        '<div class="note danger">「' + esc(st.name) + '」关联 ' + qn + ' 道题目，删除被阻断（30007）。</div>' +
        '<p class="muted small mt8">请先处理其下题目，或改用「禁用」。</p>');
      m.foot.innerHTML = '<button class="btn" id="x1">我知道了</button>';
      $('#x1', m.mask).onclick = m.close;
      return;
    }
    confirmDialog({ title: '删除阶段？', text: '将逻辑删除「' + esc(st.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.stages.splice(DB.stages.indexOf(st), 1); toast('已删除'); renderSubject(); } });
  }

  /* ================= B站课程库（10.5） ================= */
  /* 封面：mock 数据无 pic 字段，统一渲染 hue 渐变占位块 + 白色"B"字；有 cover URL 则用图，onerror 降级回占位块 */
  function courseCover(c) {
    const grad = 'linear-gradient(135deg,hsl(' + c.hue + ',70%,55%),hsl(' + ((c.hue + 30) % 360) + ',70%,42%))';
    return '<div class="course-cover" style="background:' + grad + '">' +
      (c.cover ? '<img src="' + esc(c.cover) + '" alt="封面" onerror="this.remove()"><span>B</span>' : '<span>B</span>') + '</div>';
  }
  function renderCourses() {
    const orphans = DB.orphanCourses();
    let kw = renderCourses._kw || '', sf = renderCourses._sf || '', srcf = renderCourses._src || '';
    const list = DB.courses.filter(c =>
      (!kw || c.title.includes(kw)) &&
      (!sf || c.subjectId === sf) &&
      (!srcf || c.source === srcf) &&
      (renderCourses._orphan ? DB.courseReferrers(c.id).length === 0 : true));
    const totalMins = DB.courses.reduce((s, c) => { const m = /^(\d+):(\d+)$/.exec(c.duration || ''); return s + (m ? (+m[1]) * 60 + (+m[2]) : 0); }, 0);
    const subCount = new Set(DB.courses.filter(c => c.subjectId !== 'other').map(c => c.subjectId)).size;
    $('#view').innerHTML =
      '<div class="stat-cards" style="grid-template-columns:repeat(3,1fr)">' +
      statCard('课程总数', DB.courses.length, '独立课程库，全局共享') +
      statCard('总时长', Math.round(totalMins / 60) + ' 小时', '按 小时:分钟 格式汇总') +
      statCard('关联学科数', subCount, '「其他学科」不计入') +
      '</div>' +
      (orphans.length ? '<div class="note warn" style="margin:0 0 12px">有 ' + orphans.length + ' 门课程尚未被任何路线引用（孤课视图，轻悦保留）。<button class="btn tiny" id="orphan-filter" style="margin-left:8px">只看孤课</button></div>' : '') +
      '<div class="card"><div class="toolbar">' +
      '<input type="text" id="c-kw" placeholder="搜索课程标题" value="' + esc(kw) + '">' +
      '<select id="c-sf"><option value="">全部学科</option>' + DB.subjects.map(s => '<option value="' + s.id + '" ' + (sf === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>').join('') + '<option value="other" ' + (sf === 'other' ? 'selected' : '') + '>其他学科</option></select>' +
      '<select id="c-src"><option value="">全部来源</option><option value="bilibili" ' + (srcf === 'bilibili' ? 'selected' : '') + '>B站</option><option value="other" ' + (srcf === 'other' ? 'selected' : '') + '>其他</option></select>' +
      '<span class="grow"></span>' +
      (can('p302') ? '<button class="btn" id="c-import">' + ic('upload', 14) + '批量导入</button><button class="btn primary" id="c-add">' + ic('plus', 14) + '新增课程</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th>序号</th><th>封面</th><th>BV号</th><th>课程名称</th><th>时长</th><th>学科</th><th>来源</th><th>播放量</th><th>被引用</th><th>链接失效</th><th>操作</th></tr></thead><tbody>' +
      (list.length ? list.map((c, i) => {
        const refs = DB.courseReferrers(c.id);
        return '<tr><td class="muted">' + (i + 1) + '</td>' +
          '<td>' + courseCover(c) + '</td>' +
          '<td>' + bvBadge(c.url) + '</td>' +
          '<td><b>' + esc(c.title) + '</b><div class="muted small">' + esc(c.intro) + '</div></td>' +
          '<td>' + c.duration + '</td>' +
          '<td>' + (c.subjectId === 'other' ? '<span class="tag">其他学科</span>' : '<span class="tag primary">' + esc(DB.subOf(c.subjectId).name) + '</span>') + '</td>' +
          '<td>' + (c.source === 'bilibili' ? 'B站' : '其他') + '</td>' +
          '<td class="muted">' + fmtViews(c.views) + '</td>' +
          '<td>' + (refs.length ? refs.map(r => '<span class="tag">' + esc(DB.routeOf(r.routeId).name) + '</span>').join(' ') : '<span class="tag warn">孤课</span>') + '</td>' +
          '<td><button class="switch ' + (c.broken ? 'on' : '') + '" data-brk="' + c.id + '" ' + (can('p303') ? '' : 'disabled') + ' title="人工勾选；学员端提示但不阻断跳转"></button></td>' +
          '<td>' + (can('p303') ? '<button class="btn tiny" data-edit="' + c.id + '">编辑</button> ' : '') +
          (can('p304') ? '<button class="btn tiny danger" data-del="' + c.id + '">删除</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="11" class="empty">没有匹配的课程，试试调整筛选<br><button class="btn" id="c-clear">清空筛选</button></td></tr>') +
      '</tbody></table></div></div>';
    $('#c-kw').oninput = e => { renderCourses._kw = e.target.value; renderCourses(); refocus('#c-kw'); };
    $('#c-sf').onchange = e => { renderCourses._sf = e.target.value; renderCourses(); };
    $('#c-src').onchange = e => { renderCourses._src = e.target.value; renderCourses(); };
    const of = $('#orphan-filter');
    if (of) of.onclick = () => { renderCourses._orphan = !renderCourses._orphan; renderCourses(); };
    const cc = $('#c-clear');
    if (cc) cc.onclick = () => { renderCourses._kw = ''; renderCourses._sf = ''; renderCourses._src = ''; renderCourses._orphan = false; renderCourses(); };
    const addBtn = $('#c-add');
    if (addBtn) addBtn.onclick = () => courseModal(null);
    const impBtn = $('#c-import');
    if (impBtn) impBtn.onclick = () => courseImportModal();
    $$('#view [data-brk]').forEach(b => b.onclick = () => {
      const c = DB.courseOf(b.dataset.brk);
      c.broken = !c.broken;
      DB.addLog({ user: ME.user.username, action: '修改课程', target: c.title, detail: (c.broken ? '勾选' : '取消') + '链接失效标记' });
      toast(c.broken ? '已标记失效：学员端将显示提示，但不阻断跳转' : '已取消失效标记');
      renderCourses();
    });
    $$('#view [data-edit]').forEach(b => b.onclick = () => courseModal(DB.courseOf(b.dataset.edit)));
    $$('#view [data-del]').forEach(b => b.onclick = () => {
      const c = DB.courseOf(b.dataset.del);
      const refs = DB.courseReferrers(c.id);
      if (refs.length) {
        const m = openModal('无法删除',
          '<div class="note danger">「' + esc(c.title) + '」被 ' + refs.length + ' 条路线引用，删除被阻断（30007）。</div>' +
          '<p class="muted small mt8">请先在对应路线中取消引用；或改用「停用」使其不再被新引用。</p>');
        m.foot.innerHTML = '<button class="btn" id="cd1">我知道了</button><button class="btn primary" id="cd2">改用停用</button>';
        $('#cd1', m.mask).onclick = m.close;
        $('#cd2', m.mask).onclick = () => { c.enabled = false; m.close(); toast('已停用'); renderCourses(); };
        return;
      }
      confirmDialog({ title: '删除课程？', text: '将逻辑删除「' + esc(c.title) + '」。', okText: '删除', danger: true, onOk: () => { DB.courses.splice(DB.courses.indexOf(c), 1); DB.addLog({ user: ME.user.username, action: '删除课程', target: c.title, detail: '逻辑删除' }); toast('已删除'); renderCourses(); } });
    });
  }
  function courseModal(c) {
    const isNew = !c;
    const m = openModal(isNew ? '新增课程' : '编辑课程',
      '<div class="field"><label>课程名称（必填）</label><input type="text" id="cm-title" value="' + (c ? esc(c.title) : '') + '"></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>封面图片 URL</label><input type="text" id="cm-cover" value="' + (c && c.cover ? esc(c.cover) : '') + '" placeholder="https://…"></div>' +
      '<div class="field"><label>时长（必填，小时:分钟）</label><input type="text" id="cm-dur" value="' + (c ? esc(c.duration) : '') + '" placeholder="如 12:30"></div></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>所属学科（必填，含「其他学科」兜底）</label><select id="cm-sub">' +
      DB.subjects.map(s => '<option value="' + s.id + '" ' + (c && c.subjectId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>').join('') +
      '<option value="other" ' + (c && c.subjectId === 'other' ? 'selected' : '') + '>其他学科</option></select></div>' +
      '<div class="field"><label>来源</label><select id="cm-src"><option value="bilibili" ' + (!c || c.source === 'bilibili' ? 'selected' : '') + '>B站</option><option value="other" ' + (c && c.source === 'other' ? 'selected' : '') + '>其他</option></select></div></div>' +
      '<div class="field"><label>课程链接</label><input type="text" id="cm-url" value="' + (c ? esc(c.url) : 'https://www.bilibili.com/video/BV') + '"></div>' +
      '<label class="check-line"><input type="checkbox" class="checkbox" id="cm-broken" ' + (c && c.broken ? 'checked' : '') + '>链接失效（人工勾选；学员端提示但不阻断跳转）</label>');
    m.foot.innerHTML = '<button class="btn" id="cmm-c">取消</button><button class="btn primary" id="cmm-ok">保存</button>';
    $('#cmm-c', m.mask).onclick = m.close;
    $('#cmm-ok', m.mask).onclick = () => {
      const title = $('#cm-title', m.mask).value.trim();
      const dur = $('#cm-dur', m.mask).value.trim();
      if (!title) { toast('课程名称不能为空', 'bad'); return; }
      if (!/^\d+:\d{2}$/.test(dur)) { toast('时长格式应为 小时:分钟（如 12:30）', 'bad'); return; }
      const data = {
        title, cover: $('#cm-cover', m.mask).value.trim(), duration: dur,
        subjectId: $('#cm-sub', m.mask).value, source: $('#cm-src', m.mask).value,
        url: $('#cm-url', m.mask).value.trim(), broken: $('#cm-broken', m.mask).checked
      };
      if (isNew) {
        DB.courses.push(Object.assign({ id: DB.uid('co'), hue: Math.floor(Math.random() * 360), intro: '', enabled: true, views: null }, data));
        DB.addLog({ user: ME.user.username, action: '新增课程', target: title, detail: '' });
      } else { Object.assign(c, data); DB.addLog({ user: ME.user.username, action: '修改课程', target: title, detail: '' }); }
      m.close(); toast('已保存', 'good'); renderCourses();
    };
  }
  function courseImportModal() {
    const m = openModal('课程批量导入', '', { wide: true });
    m.body.innerHTML =
      '<div class="note info"><b>三段式导入：</b>① 阅读格式说明 → ② 粘贴或选择文件解析出预览（逐行校验）→ ③ 汇总后确认，<b>仅有效行入库</b>。与现有课程同名=警告不阻断。</div>' +
      '<div class="field mt12"><label>① 行格式（竖线 | 分隔，共 6 列）</label>' +
      '<div class="code-block">课程名称 | 时长(分钟) | 学科名称 | 来源(B站/其他) | 课程链接 | 封面URL(可选，可整列省略)</div></div>' +
      '<div class="field mt8"><label>示例（第三行故意含错误，可复制试解析）</label>' +
      '<div class="code-block">Java 并发编程精讲 | 1080 | Java 后端开发 | B站 | https://www.bilibili.com/video/BV1xx\nDocker 从入门到部署 | 420 | 云计算与运维 | 其他 | https://www.bilibili.com/video/BV1yy | https://example.com/c.jpg\n格式错误示范行 | abc | 不存在的学科 | B站 | </div></div>' +
      '<div class="field mt12"><label>② 粘贴课程数据</label><textarea id="ci-text" style="min-height:110px" placeholder="每行一条，竖线分隔"></textarea></div>' +
      '<div class="row mt8" style="gap:8px"><button class="btn" id="ci-parse">' + ic('upload', 14) + '解析预览</button>' +
      '<label class="btn" for="ci-file" style="cursor:pointer">' + ic('upload', 14) + '选择 .txt / .csv 文件</label>' +
      '<input type="file" id="ci-file" accept=".txt,.csv,text/plain,text/csv" style="display:none"></div>' +
      '<div id="ci-preview"></div>';
    m.foot.innerHTML = '<button class="btn" id="ci-c">取消</button><button class="btn primary" id="ci-ok" disabled>确认导入</button>';
    $('#ci-c', m.mask).onclick = m.close;
    $('#ci-file', m.mask).onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { $('#ci-text', m.mask).value = String(r.result || ''); toast('已读入「' + f.name + '」，点击解析预览'); };
      r.readAsText(f, 'utf-8');
    };
    $('#ci-parse', m.mask).onclick = () => {
      const lines = $('#ci-text', m.mask).value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) { toast('请先粘贴数据或选择文件', 'bad'); return; }
      const rows = lines.map((line, i) => {
        const parts = line.split('|').map(s => s.trim());
        const name = parts[0], durRaw = parts[1], subName = parts[2], src = parts[3], url = parts[4], cover = parts[5] || '';
        const mHM = /^(\d+):(\d{1,2})$/.exec(durRaw || '');
        const durMins = /^\d+$/.test(durRaw || '') ? +durRaw : (mHM ? (+mHM[1]) * 60 + (+mHM[2]) : null);
        let err = '';
        if (!name) err = '缺课程名称';
        else if (durMins == null || durMins <= 0) err = '时长无效（应为正整数分钟或 小时:分钟）';
        else if (!subName) err = '缺学科名称';
        else if (!DB.subjects.some(s => s.name === subName) && subName !== '其他学科') err = '学科名称不存在';
        else if (!url) err = '缺课程链接';
        let warn = '';
        if (!err) {
          if (DB.courses.some(c => c.title === name)) warn = '与现有课程同名（警告不阻断）';
          else if (!cover) warn = '未提供封面（可选）';
        }
        return { row: i + 1, name, durRaw, subName, src, url, cover, durMins, ok: !err, err, warn };
      });
      const okRows = rows.filter(r => r.ok);
      const okN = okRows.length, warnN = okRows.filter(r => r.warn).length, badN = rows.length - okN;
      const importRows = validRows => {
        validRows.forEach(r => {
          const sub = DB.subjects.find(s => s.name === r.subName);
          DB.courses.push({ id: DB.uid('co'), title: r.name, url: r.url, duration: Math.floor(r.durMins / 60) + ':' + DB.pad2(r.durMins % 60), intro: '', broken: false, enabled: true, hue: Math.floor(Math.random() * 360), subjectId: sub ? sub.id : 'other', source: r.src === '其他' ? 'other' : 'bilibili', views: null, cover: r.cover || '' });
        });
        DB.addLog({ user: ME.user.username, action: '导入', target: 'B站课程库', detail: '解析 ' + rows.length + ' 条，导入 ' + validRows.length + ' 门，' + badN + ' 条有误被跳过' });
        m.close(); toast('导入成功：' + validRows.length + ' 门课程已入库', 'good'); renderCourses();
      };
      $('#ci-preview', m.mask).innerHTML =
        '<div class="note ' + (badN ? 'danger' : 'good') + ' mt12">③ 校验汇总：共解析 <b>' + rows.length + '</b> 条，有效 <b>' + okN + '</b> 条（含警告 ' + warnN + ' 条），有误 <b>' + badN + '</b> 条' + (badN ? '——仅有误行被跳过，有效行可导入' : '') + '</div>' +
        '<table class="grid mt8"><thead><tr><th>行号</th><th>课程名称</th><th>时长</th><th>学科</th><th>校验结果</th></tr></thead><tbody>' +
        rows.map(r => '<tr class="' + (r.ok ? '' : 'import-row-err') + '"><td>' + r.row + '</td><td>' + esc(r.name || '（空）') + '</td><td>' + esc(r.durRaw || '--') + '</td><td>' + esc(r.subName || '--') + '</td>' +
          '<td>' + (r.err ? '<span class="tag bad">❌ ' + esc(r.err) + '</span>' : r.warn ? '<span class="tag warn">⚠️ ' + esc(r.warn) + '</span>' : '<span class="tag good">✅ 有效</span>') + '</td></tr>').join('') +
        '</tbody></table>';
      const okBtn = $('#ci-ok', m.mask);
      okBtn.disabled = okN === 0;
      okBtn.onclick = () => importRows(okRows);
    };
  }

  /* ================= 学习路线管理（10.6） ================= */
  function renderRoutes() {
    /* 数据看板「创建新路线」经由 window.__qy_admin_pending 标记唤起，此处消费后清除 */
    const pendingCreate = window.__qy_admin_pending === 'create-route';
    if (pendingCreate) window.__qy_admin_pending = null;
    const isNew = /new=1/.test(location.hash);
    $('#view').innerHTML =
      '<div class="row between" style="margin-bottom:14px"><h3 style="margin:0">学习路线（独立实体，一学科可多条）</h3>' +
      (can('p302') ? '<button class="btn primary" id="rt-add">' + ic('plus', 14) + '新建路线</button>' : '') + '</div>' +
      (DB.routes.length ? '<div class="route-grid">' + DB.routes.map(r => {
        const refs = DB.routeRefsOf(r.id);
        const sub = DB.subOf(r.subId);
        return '<div class="card route-card"><div class="route-top" style="background:linear-gradient(90deg,' + sub.color + ' 0%,' + sub.color + 'b3 100%)"></div>' +
          '<div class="row between"><div class="row"><div class="route-icon">' + r.icon + '</div><div><b>' + esc(r.name) + '</b><div class="muted small mt8">' + esc(sub.name) + '</div></div></div>' +
          '<button class="tag tag-btn ' + (r.status ? 'good' : 'off') + '" data-rt-sw="' + r.id + '" ' + (can('p303') ? '' : 'disabled') + ' title="' + (r.status ? '点击禁用（学员端不再展示）' : '点击启用') + '">' + (r.status ? '启用中' : '已禁用') + '</button></div>' +
          '<div class="meta-tags mt12">' +
          '<span class="tag primary">🎓 适合学历：' + esc(r.edu) + '</span>' +
          '<span class="tag good">📚 ' + refs.length + ' 门课程</span>' +
          '<span class="tag warn">⏱ 总时长 ' + routeDuration(refs) + '</span></div>' +
          '<div class="muted small mt12">' + esc(r.desc) + '</div>' +
          '<div class="route-prev mt12">' +
          (refs.length ? refs.slice(0, 4).map((ref, i) =>
            '<div class="route-prev-item"><span class="prev-num">' + (i + 1) + '</span><span class="prev-t" title="' + esc(DB.courseOf(ref.courseId).title) + '">' + esc(DB.courseOf(ref.courseId).title) + '</span></div>').join('') +
            (refs.length > 4 ? '<div class="route-prev-item"><span class="prev-more">…共 ' + refs.length + ' 门课程</span></div>' : '')
            : '<p class="muted small">尚未关联课程</p>') + '</div>' +
          '<div class="row mt12" style="gap:6px">' +
          '<button class="btn tiny" data-rt-preview="' + r.id + '">' + ic('eye', 13) + '预览</button>' +
          '<button class="btn tiny" data-rt-detail="' + r.id + '">课程管理</button>' +
          (can('p303') ? '<button class="btn tiny" data-rt-edit="' + r.id + '">编辑</button>' : '') +
          (can('p304') ? '<button class="btn tiny danger" data-rt-del="' + r.id + '">删除</button>' : '') +
          '</div></div>';
      }).join('') + '</div>' : '<div class="card empty">还没有学习路线<br>' + (can('p302') ? '<button class="btn primary" id="rt-add-empty">新建第一条路线</button>' : '') + '</div>');
    const addBtn = $('#rt-add') || $('#rt-add-empty');
    if (addBtn) addBtn.onclick = () => routeModal(null);
    $$('#view [data-rt-sw]').forEach(b => b.onclick = () => {
      const r = DB.routeOf(b.dataset.rtSw);
      r.status = r.status ? 0 : 1;
      toast(r.status ? '已启用' : '已禁用（学员端不再展示）');
      renderRoutes();
    });
    $$('#view [data-rt-preview]').forEach(b => b.onclick = () => routePreview(DB.routeOf(b.dataset.rtPreview)));
    $$('#view [data-rt-detail]').forEach(b => b.onclick = () => routeDetailModal(DB.routeOf(b.dataset.rtDetail)));
    $$('#view [data-rt-edit]').forEach(b => b.onclick = () => routeModal(DB.routeOf(b.dataset.rtEdit)));
    $$('#view [data-rt-del]').forEach(b => b.onclick = () => {
      const r = DB.routeOf(b.dataset.rtDel);
      const learnedN = DB.learned.filter(l => l.routeId === r.id).length;
      if (learnedN) {
        const m = openModal('无法删除',
          '<div class="note danger">「' + esc(r.name) + '」被 ' + learnedN + ' 条学员「已学」记录引用，删除被阻断（30007）。</div>' +
          '<p class="muted small mt8">请改用「禁用」隐藏入口；历史已学记录完整保留。</p>');
        m.foot.innerHTML = '<button class="btn" id="x1">我知道了</button><button class="btn primary" id="x2">改用禁用</button>';
        $('#x1', m.mask).onclick = m.close;
        $('#x2', m.mask).onclick = () => { r.status = 0; m.close(); toast('已禁用'); renderRoutes(); };
        return;
      }
      confirmDialog({ title: '删除路线？', text: '将逻辑删除「' + esc(r.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.routes.splice(DB.routes.indexOf(r), 1); DB.addLog({ user: ME.user.username, action: '删除路线', target: r.name, detail: '逻辑删除' }); toast('已删除'); renderRoutes(); } });
    });
    if (pendingCreate && can('p302')) routeModal(null);
    else if (isNew) { history.replaceState(null, '', location.pathname + '#/routes'); routeModal(null); }
  }
  function routeDuration(refs) {
    let mins = 0;
    refs.forEach(ref => { const m = /^(\d+):(\d+)$/.exec(DB.courseOf(ref.courseId).duration || ''); if (m) mins += (+m[1]) * 60 + (+m[2]); });
    return mins >= 60 ? Math.floor(mins / 60) + ' 小时' + (mins % 60 ? ' ' + (mins % 60) + ' 分' : '') : mins + ' 分钟';
  }
  function routeModal(r) {
    const isNew = !r;
    const draft = { name: r ? r.name : '', subId: r ? r.subId : 'sub1', status: r ? r.status : 1, icon: r ? r.icon : '🚀', edu: r ? r.edu : '不限', desc: r ? r.desc : '', refs: r ? DB.routeRefsOf(r.id).map(x => x.courseId) : [] };
    const m = openModal(isNew ? '新建学习路线' : '编辑路线 · ' + esc(r.name), '', { wide: true, foot: false });
    const foot = document.createElement('div');
    foot.className = 'modal-foot';
    foot.innerHTML = '<button class="btn" id="rt-c">取消</button><button class="btn primary" id="rt-ok">保存</button>';
    m.mask.querySelector('.modal').appendChild(foot);
    const draw = () => {
      const own = DB.courses.filter(c => c.enabled && c.subjectId === draft.subId);
      const other = DB.courses.filter(c => c.enabled && c.subjectId !== draft.subId);
      m.body.innerHTML =
        '<h3 style="margin:0 0 10px;font-size:14px">基本信息</h3>' +
        '<div class="field-grid">' +
        '<div class="field"><label>路线名称（必填）</label><input type="text" id="rt-name" value="' + esc(draft.name) + '"></div>' +
        '<div class="field"><label>关联学科（必填）</label><select id="rt-sub">' + DB.subjects.map(s => '<option value="' + s.id + '" ' + (draft.subId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div></div>' +
        '<div class="field-grid">' +
        '<div class="field"><label>路线图标</label><input type="text" id="rt-icon" value="' + esc(draft.icon) + '"></div>' +
        '<div class="field"><label>适合学历</label><select id="rt-edu">' + ['不限', '大专', '本科', '硕士'].map(e => '<option ' + (draft.edu === e ? 'selected' : '') + '>' + e + '</option>').join('') + '</select></div></div>' +
        '<div class="field"><label>路线描述</label><textarea id="rt-desc">' + esc(draft.desc) + '</textarea></div>' +
        '<label class="check-line"><input type="checkbox" class="checkbox" id="rt-status" ' + (draft.status ? 'checked' : '') + '>启用</label>' +
        '<h3 style="margin:16px 0 8px;font-size:14px">路线课程（引用顺序即学习顺序，操作后自动重新编号）</h3>' +
        '<div id="rt-selected">' + (draft.refs.length ? draft.refs.map((cid, i) => {
          const c = DB.courseOf(cid);
          return '<div class="sel-row"><span class="sel-num">' + (i + 1) + '</span>' + bvBadge(c.url) +
            '<span class="grow small sel-title" title="' + esc(c.title) + '">' + esc(c.title) + '</span>' +
            '<span class="muted small">' + c.duration + '</span>' +
            '<button class="btn tiny" data-rt-mv="' + cid + '|-1" ' + (i === 0 ? 'disabled' : '') + ' title="上移">' + ic('up', 12) + '</button>' +
            '<button class="btn tiny" data-rt-mv="' + cid + '|1" ' + (i === draft.refs.length - 1 ? 'disabled' : '') + ' title="下移">' + ic('down', 12) + '</button>' +
            '<button class="btn tiny danger" data-rt-rm="' + cid + '" title="移除">' + ic('x', 12) + '</button></div>';
        }).join('') : '<p class="muted small">尚未选择课程</p>') + '</div>' +
        '<input type="text" id="rt-search" placeholder="搜索课程标题" style="width:100%;border:1px solid var(--line);border-radius:9px;padding:7px 11px;font-size:13px;margin:10px 0 4px">' +
        '<div id="rt-avail" style="max-height:230px;overflow:auto"></div>';
      const renderAvail = kw => {
        const f = c => !kw || c.title.includes(kw);
        const grp = (title, arr, cross) => {
          const rowsArr = arr.filter(f);
          if (!rowsArr.length) return '';
          return '<div class="grp-title muted small">' + title + '</div>' + rowsArr.map(c => {
            const added = draft.refs.includes(c.id);
            const subName = c.subjectId === 'other' ? '其他学科' : (DB.subOf(c.subjectId) ? DB.subOf(c.subjectId).name : '其他学科');
            return '<label class="pick-row' + (added ? ' added' : '') + '">' +
              '<input type="checkbox" class="checkbox" data-rt-add="' + c.id + '" ' + (added ? 'checked disabled' : '') + '>' +
              '<span class="grow small pick-t" title="' + esc(c.title) + '">' + esc(c.title) + '</span>' +
              '<span class="muted small">' + c.duration + '</span>' +
              (cross ? '<span class="tag">' + esc(subName) + '</span>' : '') +
              (added ? '<span class="tag good">已添加</span>' : '') + '</label>';
          }).join('');
        };
        $('#rt-avail', m.mask).innerHTML = grp('本学科课程', own, false) + grp('其他学科课程（跨学科补充）', other, true) || '<p class="muted small">没有可添加的课程</p>';
        $$('[data-rt-add]', m.mask).forEach(cb => cb.onchange = () => { if (cb.checked) draft.refs.push(cb.dataset.rtAdd); draw(); });
      };
      renderAvail('');
      $('#rt-search', m.mask).oninput = e => renderAvail(e.target.value.trim());
      $('#rt-name', m.mask).oninput = e => { draft.name = e.target.value; };
      $('#rt-sub', m.mask).onchange = e => { draft.subId = e.target.value; draw(); };
      $('#rt-icon', m.mask).oninput = e => { draft.icon = e.target.value; };
      $('#rt-edu', m.mask).onchange = e => { draft.edu = e.target.value; };
      $('#rt-desc', m.mask).oninput = e => { draft.desc = e.target.value; };
      $('#rt-status', m.mask).onchange = e => { draft.status = e.target.checked ? 1 : 0; };
      $$('[data-rt-mv]', m.mask).forEach(b => b.onclick = () => {
        const [cid, dirn] = b.dataset.rtMv.split('|');
        const i = draft.refs.indexOf(cid);
        const j = i + (+dirn);
        if (j < 0 || j >= draft.refs.length) return;
        [draft.refs[i], draft.refs[j]] = [draft.refs[j], draft.refs[i]];
        draw();
      });
      $$('[data-rt-rm]', m.mask).forEach(b => b.onclick = () => { draft.refs = draft.refs.filter(x => x !== b.dataset.rtRm); draw(); });
    };
    draw();
    $('#rt-c', m.mask).onclick = m.close;
    $('#rt-ok', m.mask).onclick = () => {
      if (!draft.name.trim()) { toast('路线名称不能为空', 'bad'); return; }
      let target = r;
      if (isNew) {
        target = { id: DB.uid('r'), name: draft.name, subId: draft.subId, status: draft.status, icon: draft.icon || '🚀', edu: draft.edu, desc: draft.desc };
        DB.routes.push(target);
        DB.addLog({ user: ME.user.username, action: '新增路线', target: draft.name, detail: '引用 ' + draft.refs.length + ' 门课程' });
      } else {
        Object.assign(r, { name: draft.name, subId: draft.subId, status: draft.status, icon: draft.icon, edu: draft.edu, desc: draft.desc });
        DB.addLog({ user: ME.user.username, action: '修改路线', target: draft.name, detail: '' });
      }
      DB.routeRefs = DB.routeRefs.filter(x => x.routeId !== target.id);
      draft.refs.forEach((cid, i) => DB.routeRefs.push({ routeId: target.id, courseId: cid, order: i + 1 }));
      m.close(); toast('已保存（引用顺序即学习顺序）', 'good'); renderRoutes();
    };
  }
  function routeDetailModal(r) {
    const m = openModal(esc(r.name) + ' - 课程管理', '', { wide: true, foot: false });
    const draw = () => {
      const refs = DB.routeRefsOf(r.id);
      m.body.innerHTML =
        '<div class="row between"><div class="muted small">' + esc(DB.subOf(r.subId).name) + ' · 适合学历：' + esc(r.edu) + ' · 共 ' + refs.length + ' 门</div>' +
        (can('p303') ? '<button class="btn primary tiny" id="rd-add">' + ic('plus', 13) + '从课程库添加</button>' : '') + '</div>' +
        '<div class="table-wrap mt12"><table class="grid"><thead><tr><th>序号</th><th>BV号</th><th>课程名称</th><th>时长</th><th>播放量</th><th>排序</th><th>操作</th></tr></thead><tbody>' +
        (refs.length ? refs.map((ref, i) => {
          const c = DB.courseOf(ref.courseId);
          return '<tr><td>' + (i + 1) + '</td><td>' + bvBadge(c.url) + '</td><td><b>' + esc(c.title) + '</b></td><td>' + c.duration + '</td>' +
            '<td class="muted">' + fmtViews(c.views) + '</td>' +
            '<td><button class="btn tiny" data-rd-up="' + c.id + '" ' + (i === 0 ? 'disabled' : '') + '>' + ic('up', 12) + '</button> <button class="btn tiny" data-rd-down="' + c.id + '" ' + (i === refs.length - 1 ? 'disabled' : '') + '>' + ic('down', 12) + '</button></td>' +
            '<td>' + (can('p303') ? '<button class="btn tiny danger" data-rd-rm="' + c.id + '">移除</button>' : '') + '</td></tr>';
        }).join('') : '<tr><td colspan="7" class="empty">该路线暂未关联课程</td></tr>') +
        '</tbody></table></div>';
      const addBtn = $('#rd-add', m.mask);
      if (addBtn) addBtn.onclick = () => { m.close(); routeModal(r); };
      $$('[data-rd-up]', m.mask).forEach(b => b.onclick = () => { moveRef(r.id, b.dataset.rdUp, -1); draw(); });
      $$('[data-rd-down]', m.mask).forEach(b => b.onclick = () => { moveRef(r.id, b.dataset.rdDown, 1); draw(); });
      $$('[data-rd-rm]', m.mask).forEach(b => b.onclick = () => {
        DB.routeRefs = DB.routeRefs.filter(x => !(x.routeId === r.id && x.courseId === b.dataset.rdRm));
        draw();
      });
    };
    draw();
    const foot = document.createElement('div');
    foot.className = 'modal-foot';
    foot.innerHTML = '<button class="btn primary" id="rd-close">关闭</button>';
    m.mask.querySelector('.modal').appendChild(foot);
    $('#rd-close', m.mask).onclick = () => { m.close(); renderRoutes(); };
  }
  function moveRef(routeId, courseId, dir) {
    const refs = DB.routeRefsOf(routeId);
    const i = refs.findIndex(x => x.courseId === courseId);
    const j = i + dir;
    if (j < 0 || j >= refs.length) return;
    const t = refs[i].order; refs[i].order = refs[j].order; refs[j].order = t;
  }
  function routePreview(r) {
    const refs = DB.routeRefsOf(r.id);
    const sub = DB.subOf(r.subId);
    const m = openModal('学员视角预览', '', { wide: true });
    m.body.innerHTML =
      '<div class="row"><div class="route-icon big">' + r.icon + '</div><div><b style="font-size:17px">' + esc(r.name) + '</b>' +
      '<div class="meta-tags mt8">' +
      '<span class="tag">' + esc(sub.name) + '</span>' +
      '<span class="tag primary">🎓 适合学历：' + esc(r.edu) + '</span>' +
      '<span class="tag good">📚 ' + refs.length + ' 门课程</span>' +
      '<span class="tag warn">⏱ 总时长 ' + routeDuration(refs) + '</span></div></div></div>' +
      '<p class="muted small mt12">' + esc(r.desc) + '</p>' +
      '<div class="mt12">' + refs.map((ref, i) => {
        const c = DB.courseOf(ref.courseId);
        return '<div class="route-prev-item" style="padding:9px 0;border-bottom:1px solid #f0f2f8"><span class="prev-num">' + (i + 1) + '</span>' +
          '<span class="grow sel-title" title="' + esc(c.title) + '">' + esc(c.title) + '</span>' +
          bvBadge(c.url) + '<span class="muted small">' + c.duration + '</span></div>';
      }).join('') + (refs.length ? '' : '<p class="muted small">该路线尚未关联课程</p>') + '</div>';
    m.foot.innerHTML = '<button class="btn primary" id="rp-close">关闭</button>';
    $('#rp-close', m.mask).onclick = m.close;
  }

  /* ================= 题库管理（10.7，五状态审核流） ================= */
  const qSel = new Set();
  function renderQbank() {
    let kw = renderQbank._kw || '', stf = renderQbank._st || '', tf = renderQbank._tp || '', df = renderQbank._df || '', sf = renderQbank._sf || '';
    const list = DB.questions.filter(q =>
      (!kw || q.stem.includes(kw)) &&
      (!stf || q.stageId === stf) && (!tf || q.type === tf) && (!df || String(q.diff) === df) && (!sf || q.state === sf));
    const cnt = s => DB.questions.filter(q => q.state === s).length;
    const tcnt = t => DB.questions.filter(q => q.type === t).length;
    $('#view').innerHTML =
      '<div class="stat-cards stat-mini">' +
      statCard('题目总数', DB.questions.length, '') + statCard('已上架', cnt('published'), '') + statCard('待审核', cnt('pending'), '') +
      statCard('单选题', tcnt('single'), '') + statCard('多选题', tcnt('multiple'), '') + statCard('判断题', tcnt('judge'), '') + statCard('简答题', tcnt('short'), '') +
      '</div>' +
      '<div class="card">' +
      '<div class="batch-bar" id="q-batch"><span id="q-batch-n">已选择 0 项</span><span class="grow"></span>' +
      (can('p103') ? '<button class="btn" id="qb-on">批量上架</button><button class="btn" id="qb-off">批量下架</button>' : '') +
      (can('p104') ? '<button class="btn danger-ish" id="qb-del">批量删除</button>' : '') + '</div>' +
      '<div class="toolbar">' +
      '<input type="text" id="q-kw" placeholder="搜索题干" value="' + esc(kw) + '">' +
      '<select id="q-st"><option value="">全部阶段</option>' +
      DB.subjects.map(s => { const sts = DB.stagesOf(s.id); return sts.length ? '<optgroup label="' + esc(s.name) + '">' + sts.map(st => '<option value="' + st.id + '" ' + (stf === st.id ? 'selected' : '') + '>' + esc(st.name) + '</option>').join('') + '</optgroup>' : ''; }).join('') + '</select>' +
      '<select id="q-tp"><option value="">全部题型</option>' + Object.keys(DB.TYPES).map(t => '<option value="' + t + '" ' + (tf === t ? 'selected' : '') + '>' + DB.TYPES[t] + '</option>').join('') + '</select>' +
      '<select id="q-df"><option value="">全部难度</option>' + [1, 2, 3].map(d => '<option value="' + d + '" ' + (df === String(d) ? 'selected' : '') + '>' + DB.DIFFS[d] + '</option>').join('') + '</select>' +
      '<select id="q-sf"><option value="">全部状态</option>' + Object.keys(DB.Q_STATES).map(s => '<option value="' + s + '" ' + (sf === s ? 'selected' : '') + '>' + DB.Q_STATES[s] + '</option>').join('') + '</select>' +
      '<span class="grow"></span>' +
      (can('p105') ? '<button class="btn" id="q-import">' + ic('upload', 14) + '导入 Excel</button>' : '') +
      (can('p106') ? '<button class="btn" id="q-export">' + ic('download', 14) + '导出 Excel</button>' : '') +
      (can('p102') ? '<button class="btn primary" id="q-add">' + ic('plus', 14) + '新增题目</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th style="width:34px"><input type="checkbox" class="checkbox" id="q-all"></th>' +
      '<th>ID</th><th>题目</th><th>阶段</th><th>类型</th><th>难度</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead><tbody>' +
      (list.length ? list.map(q => {
        const st = DB.stageOf(q.stageId);
        return '<tr><td><input type="checkbox" class="checkbox" data-qck="' + q.id + '" ' + (qSel.has(q.id) ? 'checked' : '') + '></td>' +
          '<td class="mono muted">' + q.id + '</td>' +
          '<td><div class="stem-cell" data-qview="' + q.id + '" style="cursor:pointer" title="点击查看详情">' + esc(q.stem) + '</div></td>' +
          '<td class="muted">' + esc(st.name.replace(/^第.+阶段 · /, '')) + '</td>' +
          '<td><span class="tag primary">' + DB.TYPES[q.type] + '</span></td>' +
          '<td><span class="tag ' + DB.diffClass(q.diff) + '">' + DB.DIFFS[q.diff] + '</span></td>' +
          '<td><span class="tag ' + DB.stateClass(q.state) + '">' + DB.Q_STATES[q.state] + '</span></td>' +
          '<td class="muted">' + DB.fmtDate(q.createdAt || DB.ts(5, 10, 0)) + '</td>' +
          '<td>' + qRowOps(q) + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="empty">没有匹配的题目</td></tr>') +
      '</tbody></table></div>' +
      '<p class="muted small mt8">状态流转：新增 → 待审核 → 审核通过 → 已上架；审核不通过 → 已驳回 → 重新提交；已上架 → 下架 → 已下架 → 重新上架 → 待审核。只有已上架可被练习抽到。</p></div>';
    updateBatchBar();
    $('#q-kw').oninput = e => { renderQbank._kw = e.target.value; renderQbank(); refocus('#q-kw'); };
    $('#q-st').onchange = e => { renderQbank._st = e.target.value; renderQbank(); };
    $('#q-tp').onchange = e => { renderQbank._tp = e.target.value; renderQbank(); };
    $('#q-df').onchange = e => { renderQbank._df = e.target.value; renderQbank(); };
    $('#q-sf').onchange = e => { renderQbank._sf = e.target.value; renderQbank(); };
    $('#q-all').onchange = e => { list.forEach(q => { if (e.target.checked) qSel.add(q.id); else qSel.delete(q.id); }); renderQbank(); };
    $$('#view [data-qck]').forEach(b => b.onchange = () => { if (b.checked) qSel.add(b.dataset.qck); else qSel.delete(b.dataset.qck); updateBatchBar(); });
    const on = $('#qb-on'), off = $('#qb-off'), del = $('#qb-del');
    if (on) on.onclick = () => batchQ('published');
    if (off) off.onclick = () => batchQ('offline');
    if (del) del.onclick = () => batchQDelete();
    const addBtn = $('#q-add'); if (addBtn) addBtn.onclick = () => questionModal(null);
    const impBtn = $('#q-import'); if (impBtn) impBtn.onclick = () => importModal();
    const expBtn = $('#q-export');
    if (expBtn) expBtn.onclick = () => confirmDialog({
      title: '导出题库？', text: '同步导出 CSV（单次上限 1 万行），导出动作将记入操作日志。', okText: '导出',
      onOk: () => {
        downloadCSV('题库.csv', [['ID', '阶段', '题型', '难度', '状态', '题干', '知识点', '标签']].concat(DB.questions.map(q => [q.id, DB.stageOf(q.stageId).name, DB.TYPES[q.type], DB.DIFFS[q.diff], DB.Q_STATES[q.state], q.stem, q.kpIds.map(DB.kpName).join('；'), (q.tags || []).join('；')])));
        DB.addLog({ user: ME.user.username, action: '导出', target: '题库管理', detail: '导出 ' + DB.questions.length + ' 道题目（CSV）' });
        toast('已导出 ' + DB.questions.length + ' 行，动作已记入日志', 'good');
      }
    });
    $$('#view [data-qview]').forEach(el => el.onclick = () => questionDetail(DB.questionOf(el.dataset.qview)));
    $$('#view [data-qact]').forEach(b => b.onclick = () => qAction(DB.questionOf(b.dataset.qid), b.dataset.qact));
  }
  function qRowOps(q) {
    let h = '';
    if (q.state === 'pending' && can('p107')) h += '<button class="btn tiny primary" data-qact="pass" data-qid="' + q.id + '">通过</button> <button class="btn tiny danger" data-qact="reject" data-qid="' + q.id + '">不通过</button> ';
    if (q.state === 'published' && can('p103')) h += '<button class="btn tiny" data-qact="offline" data-qid="' + q.id + '">下架</button> ';
    if (q.state === 'offline' && can('p103')) h += '<button class="btn tiny" data-qact="resubmit" data-qid="' + q.id + '">重新上架</button> ';
    if (q.state === 'rejected' && can('p103')) h += '<button class="btn tiny" data-qact="resubmit" data-qid="' + q.id + '">重新提交</button> ';
    if (can('p103')) h += '<button class="btn tiny" data-qact="edit" data-qid="' + q.id + '">编辑</button> ';
    if (can('p104')) h += '<button class="btn tiny danger" data-qact="del" data-qid="' + q.id + '">删除</button>';
    return h || '<span class="muted small">只读</span>';
  }
  function qAction(q, act) {
    if (act === 'edit') { questionModal(q); return; }
    if (act === 'del') { deleteQuestion(q); return; }
    if (act === 'pass') {
      confirmDialog({ title: '审核通过？', text: '「' + esc(q.stem.slice(0, 24)) + '…」将从 待审核 → 已上架，可被练习抽到。', okText: '通过', onOk: () => { q.state = 'published'; q.rejectReason = ''; DB.addLog({ user: ME.user.username, action: '审核通过', target: '题库管理 / ' + q.id, detail: '待审核 → 已上架' }); toast('已通过并上架', 'good'); renderQbank(); } });
    } else if (act === 'reject') {
      const m = openModal('审核不通过', '<div class="field"><label>驳回原因（reject_reason）</label><textarea id="rj-reason" placeholder="请说明驳回原因"></textarea></div>');
      m.foot.innerHTML = '<button class="btn" id="rj-c">取消</button><button class="btn danger-solid" id="rj-ok">确认驳回</button>';
      $('#rj-c', m.mask).onclick = m.close;
      $('#rj-ok', m.mask).onclick = () => {
        const reason = $('#rj-reason', m.mask).value.trim();
        if (!reason) { toast('请填写驳回原因', 'bad'); return; }
        q.state = 'rejected'; q.rejectReason = reason;
        DB.addLog({ user: ME.user.username, action: '审核不通过', target: '题库管理 / ' + q.id, detail: reason });
        m.close(); toast('已驳回', 'good'); renderQbank();
      };
    } else if (act === 'offline') {
      confirmDialog({ title: '下架题目？', text: '下架后不再被练习抽到；历史作答、错题本与统计不受影响。', okText: '下架', danger: true, onOk: () => { q.state = 'offline'; DB.addLog({ user: ME.user.username, action: '下架', target: '题库管理 / ' + q.id, detail: '' }); toast('已下架'); renderQbank(); } });
    } else if (act === 'resubmit') {
      q.state = 'pending'; q.rejectReason = '';
      DB.addLog({ user: ME.user.username, action: '重新提交', target: '题库管理 / ' + q.id, detail: '进入待审核' });
      toast('已重新提交，进入待审核', 'good'); renderQbank();
    }
  }
  function deleteQuestion(q) {
    const answers = DB.practiceRecords.filter(r => r.qid === q.id).length;
    const wrongs = DB.wrongbook.filter(w => w.qid === q.id && !w.removed).length;
    if (answers) {
      const m = openModal('无法删除',
        '<div class="note danger">「' + esc(q.stem.slice(0, 22)) + '…」已被引用，删除被阻断：<br>· 作答明细 ' + answers + ' 次<br>· 错题本 ' + wrongs + ' 条</div>' +
        '<p class="muted small mt8">历史明细是唯一不可再生的资产，不允许连带删除作答记录；建议改用「下架」。</p>');
      m.foot.innerHTML = '<button class="btn" id="qd1">我知道了</button><button class="btn primary" id="qd2">改用下架</button>';
      $('#qd1', m.mask).onclick = m.close;
      $('#qd2', m.mask).onclick = () => { q.state = 'offline'; m.close(); toast('已下架'); renderQbank(); };
      return;
    }
    confirmDialog({ title: '删除题目？', text: '将逻辑删除该题。', okText: '删除', danger: true, onOk: () => { DB.questions.splice(DB.questions.indexOf(q), 1); DB.addLog({ user: ME.user.username, action: '删除题目', target: '题库管理 / ' + q.id, detail: '逻辑删除' }); toast('已删除'); renderQbank(); } });
  }
  function batchQ(state) {
    if (!qSel.size) { toast('请先勾选题目', 'bad'); return; }
    const label = state === 'published' ? '批量上架' : '批量下架';
    confirmDialog({ title: label + ' ' + qSel.size + ' 道题？', text: '将对所选 <b>' + qSel.size + '</b> 道题目立即生效。', okText: '确认', danger: state === 'offline', onOk: () => {
      let n = 0;
      qSel.forEach(id => { const q = DB.questionOf(id); if (q && q.state !== state) { q.state = state; n++; } });
      DB.addLog({ user: ME.user.username, action: label, target: '题库管理 / ' + n + ' 道题目', detail: '' });
      qSel.clear(); toast('已处理 ' + n + ' 道题'); renderQbank();
    } });
  }
  function batchQDelete() {
    if (!qSel.size) { toast('请先勾选题目', 'bad'); return; }
    confirmDialog({ title: '批量删除 ' + qSel.size + ' 道题？', text: '被作答过的题将删除失败并提示改用下架；其余 <b>' + qSel.size + '</b> 道逻辑删除。', okText: '批量删除', danger: true, onOk: () => {
      let ok = 0, blocked = 0;
      qSel.forEach(id => {
        const q = DB.questionOf(id);
        if (!q) return;
        if (DB.practiceRecords.some(r => r.qid === id)) { blocked++; return; }
        DB.questions.splice(DB.questions.indexOf(q), 1); ok++;
      });
      DB.addLog({ user: ME.user.username, action: '批量删除', target: '题库管理', detail: '成功 ' + ok + ' 道，阻断 ' + blocked + ' 道' });
      qSel.clear();
      toast('删除 ' + ok + ' 道' + (blocked ? '；' + blocked + ' 道被作答过已阻断，建议改用下架' : ''), blocked ? 'bad' : 'good');
      renderQbank();
    } });
  }
  function questionDetail(q) {
    const answers = DB.practiceRecords.filter(r => r.qid === q.id);
    const okN = answers.filter(r => r.correct).length;
    const m = openModal('题目详情 · ' + q.id, '', { wide: true });
    m.body.innerHTML =
      '<div class="row" style="gap:6px;flex-wrap:wrap"><span class="tag primary">' + DB.TYPES[q.type] + '</span><span class="tag ' + DB.diffClass(q.diff) + '">' + DB.DIFFS[q.diff] + '</span>' +
      '<span class="tag ' + DB.stateClass(q.state) + '">' + DB.Q_STATES[q.state] + '</span>' +
      q.kpIds.map(k => '<span class="tag">' + esc(DB.kpName(k)) + '</span>').join('') +
      (q.tags || []).map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' +
      '<p style="font-weight:600;margin:10px 0">' + esc(q.stem) + '</p>' +
      (q.rejectReason ? '<div class="note danger">驳回原因：' + esc(q.rejectReason) + '</div>' : '') +
      (q.type !== 'short' ? '<div class="mt8">' + q.options.map((o, i) => {
        const isC = q.type === 'multiple' ? q.answer.includes(i) : q.answer === i;
        return '<div class="row" style="padding:5px 0"><span class="tag ' + (isC ? 'good' : '') + '">' + 'ABCD'[i] + '</span><span class="small">' + esc(o) + '</span></div>';
      }).join('') + '</div>' : '<div class="analysis-box mt8"><div class="lb">参考答案</div>' + esc(q.refAnswer) + '</div>') +
      '<div class="analysis-box mt8"><div class="lb">解析</div>' + esc(q.analysis) + '</div>' +
      '<div class="rpt-stats mt12">' +
      '<div class="stat-cell"><span class="muted small">答题次数</span><b>' + answers.length + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">正确次数</span><b>' + okN + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">正确率</span><b>' + (answers.length ? Math.round(okN / answers.length * 100) + '%' : '--') + '</b></div>' +
      '</div>';
    m.foot.innerHTML = qRowOps(q).replace(/data-qact/g, 'data-qdact');
    $$('[data-qdact]', m.foot).forEach(b => b.onclick = () => { m.close(); qAction(q, b.dataset.qdact); });
    if (!m.foot.innerHTML.trim()) m.foot.innerHTML = '<button class="btn primary" id="qd-close">关闭</button>';
    const cl = $('#qd-close', m.foot); if (cl) cl.onclick = m.close;
  }
  function updateBatchBar() {
    const bar = $('#q-batch');
    if (!bar) return;
    bar.classList.toggle('show', qSel.size > 0);
    $('#q-batch-n').textContent = '已选择 ' + qSel.size + ' 项（全选只作用于当前页，跨页保留勾选）';
  }
  function questionModal(q) {
    const isNew = !q;
    const draft = q ? JSON.parse(JSON.stringify(q)) : {
      id: DB.uid('q'), stageId: 'st1', type: 'single', diff: 2, kpIds: [], tags: [], state: 'pending', rejectReason: '', enabled: true,
      stem: '', options: ['', '', '', ''], answer: 0, analysis: '', refAnswer: '',
      scorePoints: [{ text: '', keywords: [] }, { text: '', keywords: [] }]
    };
    const m = openModal(isNew ? '新增题目（提交后进入待审核）' : '编辑题目', '', { wide: true, foot: false });
    const foot = document.createElement('div');
    foot.className = 'modal-foot';
    foot.innerHTML = '<button class="btn" id="qm-c">取消</button><button class="btn primary" id="qm-ok">保存</button>';
    m.mask.querySelector('.modal').appendChild(foot);
    const draw = () => {
      const isObj = draft.type !== 'short';
      m.body.innerHTML =
        '<div class="field-grid">' +
        '<div class="field"><label>所属阶段（必填）</label><select id="qm-stage">' +
        DB.subjects.map(s => { const sts = DB.stagesOf(s.id); return sts.length ? '<optgroup label="' + esc(s.name) + '">' + sts.map(st => '<option value="' + st.id + '" ' + (draft.stageId === st.id ? 'selected' : '') + '>' + esc(st.name) + '</option>').join('') + '</optgroup>' : ''; }).join('') + '</select></div>' +
        '<div class="field"><label>题型（必填）</label><select id="qm-type">' +
        Object.keys(DB.TYPES).map(t => '<option value="' + t + '" ' + (draft.type === t ? 'selected' : '') + '>' + DB.TYPES[t] + '</option>').join('') + '</select></div></div>' +
        '<div class="field"><label>题目内容（必填）</label><textarea id="qm-stem">' + esc(draft.stem) + '</textarea></div>' +
        '<div id="qm-obj" style="display:' + (isObj ? 'block' : 'none') + '">' +
        '<div class="field"><label>选项管理（至少 2 项且至少 1 个正确答案；勾选框即正确答案）</label><div class="opt-editor" id="qm-opts">' +
        draft.options.map((o, i) => '<div class="opt-row">' +
          '<input type="' + (draft.type === 'multiple' ? 'checkbox' : 'radio') + '" name="qm-correct" class="checkbox" data-correct="' + i + '" ' +
          (draft.type === 'multiple' ? (draft.answer.includes(i) ? 'checked' : '') : (draft.answer === i ? 'checked' : '')) + '>' +
          '<input type="text" data-opt-t="' + i + '" value="' + esc(o) + '" placeholder="选项 ' + 'ABCD'[i] + '">' +
          (draft.type !== 'judge' ? '<button class="btn tiny" data-opt-del="' + i + '">删</button>' : '') + '</div>').join('') +
        (draft.type !== 'judge' && draft.options.length < 4 ? '<button class="btn tiny" id="qm-opt-add">+ 加一个选项</button>' : '') +
        '</div></div>' +
        '<div class="field"><label>解析</label><textarea id="qm-analysis">' + esc(draft.analysis) + '</textarea></div></div>' +
        '<div id="qm-short" style="display:' + (isObj ? 'none' : 'block') + '">' +
        '<div class="field"><label>参考答案</label><textarea id="qm-ref">' + esc(draft.refAnswer || '') + '</textarea></div>' +
        '<div class="field"><label>得分点列表（建议 ≥2 个；任一未命中即入错题本）</label><div id="qm-pts">' +
        draft.scorePoints.map((p, i) => '<div class="opt-row"><input type="text" data-pt-t="' + i + '" value="' + esc(p.text) + '" placeholder="得分点 ' + (i + 1) + '">' +
          '<input type="text" data-pt-k="' + i + '" value="' + esc((p.keywords || []).join(',')) + '" placeholder="命中关键词,逗号分隔" style="max-width:200px">' +
          '<button class="btn tiny" data-pt-del="' + i + '">删</button></div>').join('') +
        '<button class="btn tiny" id="qm-pt-add">+ 加一个得分点</button></div></div></div>' +
        '<div class="field-grid">' +
        '<div class="field"><label>难度（必填）</label><select id="qm-diff">' + [1, 2, 3].map(d => '<option value="' + d + '" ' + (draft.diff === d ? 'selected' : '') + '>' + DB.DIFFS[d] + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>标签（自由文本，逗号分隔）</label><input type="text" id="qm-tags" value="' + esc((draft.tags || []).join(',')) + '"></div></div>' +
        '<div class="field"><label>状态（只读，由审核流转决定）</label><input type="text" value="' + DB.Q_STATES[draft.state] + '" disabled></div>' +
        '<div class="field"><label>知识点（1–3 个，受控树选择）</label><div class="kp-chips" id="qm-kps">' +
        DB.kpCategories.map(c => '<div style="width:100%"><b class="small muted">' + esc(c.name) + '</b><div class="kp-chips" style="margin:4px 0 8px">' +
          DB.knowledgePoints.filter(k => k.catId === c.id && k.enabled).map(k =>
            '<button class="tag ' + (draft.kpIds.includes(k.id) ? 'primary' : '') + '" data-kp="' + k.id + '" style="cursor:pointer">' + esc(k.name) + '</button>').join('') + '</div></div>').join('') +
        '</div></div>';
      $('#qm-type', m.mask).onchange = e => { draft.type = e.target.value; rebuildOptions(); draw(); };
      $('#qm-stage', m.mask).onchange = e => { draft.stageId = e.target.value; };
      $('#qm-diff', m.mask).onchange = e => { draft.diff = +e.target.value; };
      $('#qm-stem', m.mask).oninput = e => { draft.stem = e.target.value; };
      $('#qm-tags', m.mask).oninput = e => { draft.tags = e.target.value.split(/[，,]/).map(s => s.trim()).filter(Boolean); };
      const an = $('#qm-analysis', m.mask); if (an) an.oninput = e => { draft.analysis = e.target.value; };
      const rf = $('#qm-ref', m.mask); if (rf) rf.oninput = e => { draft.refAnswer = e.target.value; };
      $$('#qm-opts [data-opt-t]', m.mask).forEach(inp => inp.oninput = () => { draft.options[+inp.dataset.optT] = inp.value; });
      $$('#qm-opts [data-correct]', m.mask).forEach(cb => cb.onchange = () => {
        if (draft.type === 'multiple') {
          const i = +cb.dataset.correct;
          const p = draft.answer.indexOf(i);
          if (p >= 0) draft.answer.splice(p, 1); else draft.answer.push(i);
        } else draft.answer = +cb.dataset.correct;
      });
      const oa = $('#qm-opt-add', m.mask);
      if (oa) oa.onclick = () => { draft.options.push(''); draw(); };
      $$('[data-opt-del]', m.mask).forEach(b => b.onclick = () => {
        const i = +b.dataset.optDel;
        draft.options.splice(i, 1);
        if (draft.type === 'multiple') draft.answer = draft.answer.filter(x => x !== i).map(x => x > i ? x - 1 : x);
        else if (draft.answer === i) draft.answer = 0; else if (draft.answer > i) draft.answer--;
        draw();
      });
      $$('#qm-pts [data-pt-t]', m.mask).forEach(inp => inp.oninput = () => { draft.scorePoints[+inp.dataset.ptT].text = inp.value; });
      $$('#qm-pts [data-pt-k]', m.mask).forEach(inp => inp.oninput = () => { draft.scorePoints[+inp.dataset.ptK].keywords = inp.value.split(/[，,]/).map(s => s.trim()).filter(Boolean); });
      $$('[data-pt-del]', m.mask).forEach(b => b.onclick = () => { draft.scorePoints.splice(+b.dataset.ptDel, 1); draw(); });
      const pa = $('#qm-pt-add', m.mask);
      if (pa) pa.onclick = () => { draft.scorePoints.push({ text: '', keywords: [] }); draw(); };
      $$('#qm-kps [data-kp]', m.mask).forEach(b => b.onclick = () => {
        const id = b.dataset.kp;
        const p = draft.kpIds.indexOf(id);
        if (p >= 0) draft.kpIds.splice(p, 1);
        else if (draft.kpIds.length >= 3) { toast('一道题最多关联 3 个知识点', 'bad'); return; }
        else draft.kpIds.push(id);
        draw();
      });
    };
    function rebuildOptions() {
      if (draft.type === 'judge') { draft.options = ['正确', '错误']; draft.answer = 0; }
      else if (draft.type === 'single') { draft.answer = 0; }
      else if (draft.type === 'multiple') { draft.answer = []; }
      else { draft.scorePoints = draft.scorePoints && draft.scorePoints.length ? draft.scorePoints : [{ text: '', keywords: [] }, { text: '', keywords: [] }]; }
    }
    $('#qm-c', m.mask).onclick = m.close;
    $('#qm-ok', m.mask).onclick = () => {
      if (!draft.stem.trim()) { toast('题目内容不能为空', 'bad'); return; }
      if (draft.type !== 'short') {
        if (draft.options.filter(o => o.trim()).length < 2) { toast('至少 2 个选项', 'bad'); return; }
        if (draft.type === 'multiple' && !draft.answer.length) { toast('请勾选至少一个正确答案', 'bad'); return; }
      } else {
        if (draft.scorePoints.filter(p => p.text.trim()).length < 1) { toast('简答题至少 1 个得分点（建议 ≥2）', 'bad'); return; }
      }
      const data = JSON.parse(JSON.stringify(draft));
      if (isNew) { data.state = 'pending'; data.createdAt = Date.now(); DB.questions.push(data); DB.addLog({ user: ME.user.username, action: '新增题目', target: '题库管理 / ' + DB.TYPES[data.type], detail: '提交后进入待审核' }); }
      else { Object.assign(q, data); DB.addLog({ user: ME.user.username, action: '修改题目', target: '题库管理 / ' + q.id, detail: '' }); }
      m.close(); toast('已保存' + (isNew ? '，进入待审核' : ''), 'good'); renderQbank();
    };
    draw();
  }
  function importModal() {
    const m = openModal('Excel 导入 · 题库管理', '', { wide: true });
    m.body.innerHTML =
      '<div class="note info">两段式导入：解析预览（行级错误）→ 确认入库（事务内全量成功或回滚）。单次上限 500 道；导入后进入<b>待审核</b>。表头：题目、阶段、类型、难度、选项A~D、正确答案、解析、知识点（可选，逗号分隔）。</div>' +
      '<div class="row mt12"><button class="btn" id="im-pick">' + ic('upload', 14) + '选择示例文件（含 1 行错误）</button>' +
      '<button class="btn" id="im-pick-ok">' + ic('upload', 14) + '选择示例文件（规范版）</button>' +
      '<a id="im-tpl" class="small" style="cursor:pointer">下载导入模板</a></div>' +
      '<div id="im-preview"></div>';
    m.foot.innerHTML = '<button class="btn" id="im-c">取消</button><button class="btn primary" id="im-ok" disabled>确认导入</button>';
    $('#im-c', m.mask).onclick = m.close;
    $('#im-tpl', m.mask).onclick = () => {
      downloadCSV('题库导入模板.csv', [['题目', '阶段', '类型', '难度', '选项A', '选项B', '选项C', '选项D', '正确答案', '解析', '知识点']]);
      toast('模板已下载');
    };
    $('#im-pick-ok', m.mask).onclick = () => parseSample(true);
    $('#im-pick', m.mask).onclick = () => parseSample(false);
    function parseSample(noErr) {
      const rows = noErr ? [
        { row: 1, stem: 'Java 中 equals() 与 hashCode() 的约定是什么？', type: 'short', ok: true, reason: '' },
        { row: 2, stem: '线程池的拒绝策略有哪些？', type: 'short', ok: true, reason: '' },
        { row: 3, stem: 'Redis 与 MySQL 的数据一致性方案有哪些？', type: 'short', ok: true, reason: '' }
      ] : [
        { row: 1, stem: 'Java 中 equals() 与 hashCode() 的约定是什么？', type: 'short', ok: true, reason: '' },
        { row: 2, stem: '', type: 'single', ok: false, reason: '题干不能为空；正确答案列缺失' },
        { row: 3, stem: 'Redis 与 MySQL 的数据一致性方案有哪些？', type: 'short', ok: true, reason: '' }
      ];
      const bad = rows.filter(r => !r.ok).length;
      $('#im-preview', m.mask).innerHTML =
        '<div class="' + (bad ? 'note danger' : 'note good') + '">解析完成：共 ' + rows.length + ' 行，' + (bad ? bad + ' 行校验失败，修正后将全量导入（任一行失败即整体回滚）' : '全部通过校验') + '</div>' +
        '<table class="grid mt12"><thead><tr><th>行号</th><th>题干</th><th>题型</th><th>校验结果</th></tr></thead><tbody>' +
        rows.map(r => '<tr class="' + (r.ok ? '' : 'import-row-err') + '"><td>' + r.row + '</td><td>' + esc(r.stem || '（空）') + '</td><td>' + esc(DB.TYPES[r.type] || r.type) + '</td>' +
          '<td>' + (r.ok ? '<span class="tag good">通过</span>' : '<span class="muted small">' + esc(r.reason) + '</span>') + '</td></tr>').join('') +
        '</tbody></table>';
      const okBtn = $('#im-ok', m.mask);
      okBtn.disabled = bad > 0;
      okBtn.onclick = () => {
        rows.forEach(r => {
          DB.questions.push({ id: DB.uid('q'), stageId: 'st1', type: 'short', diff: 2, kpIds: ['k5'], tags: [], state: 'pending', rejectReason: '', enabled: true, createdAt: Date.now(), stem: r.stem + '（导入）', refAnswer: '（导入的参考答案）', scorePoints: [{ text: '要点一', keywords: ['a'] }, { text: '要点二', keywords: ['b'] }], analysis: '' });
        });
        DB.addLog({ user: ME.user.username, action: '导入', target: '题库管理', detail: 'Excel 导入 ' + rows.length + ' 行，成功 ' + rows.length + ' 行，进入待审核' });
        m.close(); toast('导入成功：' + rows.length + ' 行已入库（待审核）', 'good'); renderQbank();
      };
    }
  }

  /* ================= 面试题库管理（10.8，topic 词表 + Markdown 导入） ================= */
  function renderIbank() {
    let kw = renderIbank._kw || '', tf = renderIbank._tp || '', kf = renderIbank._kp || '', df = renderIbank._df || '';
    const onlyUncat = renderIbank._uncat || false;
    const list = DB.interviewQuestions.filter(q =>
      (!kw || q.stem.includes(kw)) &&
      (onlyUncat ? !q.topicId : (!tf || q.topicId === tf)) &&
      (!kf || (q.kpIds || []).includes(kf)) &&
      (!df || String(q.diff) === df));
    $('#view').innerHTML =
      '<div class="card"><div class="toolbar">' +
      '<input type="text" id="i-kw" placeholder="搜索题干" value="' + esc(kw) + '">' +
      '<select id="i-tp" ' + (onlyUncat ? 'disabled' : '') + '><option value="">全部主题</option>' +
      DB.topics.map(t => '<option value="' + t.id + '" ' + (tf === t.id ? 'selected' : '') + '>' + esc(t.name) + '（' + DB.interviewQuestions.filter(q => q.topicId === t.id).length + '）</option>').join('') +
      '<option value="__none" ' + (tf === '__none' ? 'selected' : '') + '>未分类</option></select>' +
      '<label class="check-line"><input type="checkbox" class="checkbox" id="i-uncat" ' + (onlyUncat ? 'checked' : '') + '>只看未分类</label>' +
      '<select id="i-kp"><option value="">全部知识点</option>' + DB.knowledgePoints.map(k => '<option value="' + k.id + '" ' + (kf === k.id ? 'selected' : '') + '>' + esc(k.name) + '</option>').join('') + '</select>' +
      '<select id="i-df"><option value="">全部难度</option>' + [1, 2, 3].map(d => '<option value="' + d + '" ' + (df === String(d) ? 'selected' : '') + '>' + DB.DIFFS[d] + '</option>').join('') + '</select>' +
      '<span class="grow"></span>' +
      (can('p203') ? '<button class="btn" id="i-topics">主题词表</button>' : '') +
      (can('p202') ? '<button class="btn" id="i-md">' + ic('upload', 14) + 'Markdown 导入</button><button class="btn" id="i-excel">' + ic('upload', 14) + 'Excel 导入</button><button class="btn" id="i-export">' + ic('download', 14) + '导出</button><button class="btn primary" id="i-add">' + ic('plus', 14) + '录入题目</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th>题目</th><th>来源</th><th>难度</th><th>主题</th><th>知识点</th><th>启用状态</th><th>操作</th></tr></thead><tbody>' +
      (list.length ? list.map(q => {
        const tn = DB.topicName(q.topicId);
        const inVocab = q.topicId && DB.topics.some(t => t.id === q.topicId);
        return '<tr><td><div class="stem-cell" title="' + esc(q.stem) + '">' + esc(q.stem) + '</div></td>' +
          '<td><span class="tag">' + ({ manual: '手工录入', md: 'Markdown 导入', excel: 'Excel 导入' }[q.source] || '手工录入') + '</span></td>' +
          '<td><span class="tag ' + DB.diffClass(q.diff) + '">' + DB.DIFFS[q.diff] + '</span></td>' +
          '<td>' + (tn ? '<span class="tag primary">' + esc(tn) + '</span>' : '<span class="tag">未分类</span>') + (!inVocab && q.topicId ? ' <span class="tag warn">词表外</span>' : '') + '</td>' +
          '<td><div class="kp-chips">' + (q.kpIds || []).map(k => '<span class="tag">' + esc(DB.kpName(k)) + '</span>').join('') + '</div></td>' +
          '<td><button class="switch ' + (q.enabled ? 'on' : '') + '" data-ien="' + q.id + '" ' + (can('p203') ? '' : 'disabled') + '></button></td>' +
          '<td>' + (can('p203') ? '<button class="btn tiny" data-iedit="' + q.id + '">编辑</button> ' : '') +
          (can('p204') ? '<button class="btn tiny danger" data-idel="' + q.id + '">删除</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="7" class="empty">没有匹配的面试题</td></tr>') +
      '</tbody></table></div>' +
      '<p class="muted small mt8">与刷题题库物理分离；两库共用知识点树（弱项链路），topic 词表仅用于归类检索。知识库文档解析来源暂缓（K5）。</p></div>';
    $('#i-kw').oninput = e => { renderIbank._kw = e.target.value; renderIbank(); refocus('#i-kw'); };
    $('#i-tp').onchange = e => { renderIbank._tp = e.target.value === '__none' ? '__none' : e.target.value; renderIbank(); };
    $('#i-uncat').onchange = e => { renderIbank._uncat = e.target.checked; renderIbank(); };
    $('#i-kp').onchange = e => { renderIbank._kp = e.target.value; renderIbank(); };
    $('#i-df').onchange = e => { renderIbank._df = e.target.value; renderIbank(); };
    const addBtn = $('#i-add'); if (addBtn) addBtn.onclick = () => ivQuestionModal(null);
    const mdBtn = $('#i-md'); if (mdBtn) mdBtn.onclick = () => mdImportModal();
    const exBtn = $('#i-excel'); if (exBtn) exBtn.onclick = () => importModal();
    const tpBtn = $('#i-topics'); if (tpBtn) tpBtn.onclick = () => topicModal();
    const expBtn = $('#i-export');
    if (expBtn) expBtn.onclick = () => {
      downloadCSV('面试题库.csv', [['ID', '题干', '来源', '难度', '主题', '知识点', '启用']].concat(DB.interviewQuestions.map(q => [q.id, q.stem, q.source, DB.DIFFS[q.diff], DB.topicName(q.topicId) || '未分类', (q.kpIds || []).map(DB.kpName).join('；'), q.enabled ? '启用' : '停用'])));
      DB.addLog({ user: ME.user.username, action: '导出', target: '面试题库管理', detail: '导出 ' + DB.interviewQuestions.length + ' 道（CSV）' });
      toast('已导出，动作已记入日志', 'good');
    };
    $$('#view [data-ien]').forEach(b => b.onclick = () => {
      const q = DB.interviewQuestions.find(x => x.id === b.dataset.ien);
      q.enabled = !q.enabled; toast(q.enabled ? '已启用' : '已停用（不参与抽题，历史报告不受影响）'); renderIbank();
    });
    $$('#view [data-iedit]').forEach(b => b.onclick = () => ivQuestionModal(DB.interviewQuestions.find(x => x.id === b.dataset.iedit)));
    $$('#view [data-idel]').forEach(b => b.onclick = () => {
      const q = DB.interviewQuestions.find(x => x.id === b.dataset.idel);
      confirmDialog({ title: '删除面试题？', text: '将逻辑删除该题；已生成报告依赖题干快照，不受影响。', okText: '删除', danger: true, onOk: () => { DB.interviewQuestions.splice(DB.interviewQuestions.indexOf(q), 1); toast('已删除'); renderIbank(); } });
    });
  }
  function ivQuestionModal(q) {
    const isNew = !q;
    const draft = q ? JSON.parse(JSON.stringify(q)) : { id: DB.uid('iv'), subId: 'sub1', dimId: 'd1', diff: 2, kpIds: [], topicId: null, tags: [], enabled: true, source: 'manual', stem: '', refAnswer: '', keys: [] };
    const m = openModal(isNew ? '录入面试题' : '编辑面试题',
      '<div class="field"><label>题干（必填）</label><textarea id="im-stem">' + esc(draft.stem) + '</textarea></div>' +
      '<div class="field"><label>参考答案（可留空）</label><textarea id="im-ref" style="min-height:80px">' + esc(draft.refAnswer) + '</textarea></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>主题（词表 + 未分类）</label><select id="im-topic"><option value="">未分类</option>' +
      DB.topics.map(t => '<option value="' + t.id + '" ' + (draft.topicId === t.id ? 'selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>难度（默认中等）</label><select id="im-diff">' + [1, 2, 3].map(d => '<option value="' + d + '" ' + (draft.diff === d ? 'selected' : '') + '>' + DB.DIFFS[d] + '</option>').join('') + '</select></div></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>能力维度</label><select id="im-dim">' + DB.dimensions.filter(d => d.enabled).map(d => '<option value="' + d.id + '" ' + (draft.dimId === d.id ? 'selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>标签（自由文本）</label><input type="text" id="im-tags" value="' + esc((draft.tags || []).join(',')) + '"></div></div>' +
      '<div class="field"><label>知识点（1–3 个，与刷题库共用同一棵树）</label><div class="kp-chips">' +
      DB.kpCategories.map(c => '<div style="width:100%"><b class="small muted">' + esc(c.name) + '</b><div class="kp-chips" style="margin:4px 0 8px">' +
        DB.knowledgePoints.filter(k => k.catId === c.id && k.enabled).map(k => '<button class="tag ' + (draft.kpIds.includes(k.id) ? 'primary' : '') + '" data-kp="' + k.id + '" style="cursor:pointer">' + esc(k.name) + '</button>').join('') + '</div></div>').join('') + '</div></div>' +
      '<label class="check-line"><input type="checkbox" class="checkbox" id="im-en" ' + (draft.enabled ? 'checked' : '') + '>启用</label>');
    m.foot.innerHTML = '<button class="btn" id="imx-c">取消</button><button class="btn primary" id="imx-ok">保存</button>';
    $('#imx-c', m.mask).onclick = m.close;
    $$('#layer-root [data-kp]').forEach(b => b.onclick = () => {
      const id = b.dataset.kp;
      const p = draft.kpIds.indexOf(id);
      if (p >= 0) draft.kpIds.splice(p, 1); else if (draft.kpIds.length >= 3) { toast('最多 3 个知识点', 'bad'); return; } else draft.kpIds.push(id);
      b.classList.toggle('primary');
    });
    $('#imx-ok', m.mask).onclick = () => {
      draft.stem = $('#im-stem', m.mask).value;
      draft.refAnswer = $('#im-ref', m.mask).value;
      draft.topicId = $('#im-topic', m.mask).value || null;
      draft.diff = +$('#im-diff', m.mask).value;
      draft.dimId = $('#im-dim', m.mask).value;
      draft.tags = $('#im-tags', m.mask).value.split(/[，,]/).map(s => s.trim()).filter(Boolean);
      draft.enabled = $('#im-en', m.mask).checked;
      if (!draft.stem.trim()) { toast('题干不能为空', 'bad'); return; }
      if (isNew) { DB.interviewQuestions.push(draft); DB.addLog({ user: ME.user.username, action: '新增面试题', target: '面试题库管理', detail: draft.stem.slice(0, 30) }); }
      else Object.assign(q, draft);
      m.close(); toast('已保存', 'good'); renderIbank();
    };
  }
  function mdImportModal() {
    const m = openModal('手动导入 Markdown · 面试题库', '', { wide: true });
    m.body.innerHTML =
      '<div class="note info">选择 .md 文件，按 #~### 标题切题：标题为题干、正文为参考答案。解析预览后统一指定主题 / 难度 / 知识点批量入库；单次最多 500 道。</div>' +
      '<div class="row mt12"><button class="btn" id="md-pick">' + ic('upload', 14) + '选择示例 Markdown 文件</button></div>' +
      '<div id="md-preview"></div>' +
      '<div id="md-assign" style="display:none">' +
      '<div class="field-grid mt12">' +
      '<div class="field"><label>统一主题</label><select id="md-topic"><option value="">未分类</option>' + DB.topics.map(t => '<option value="' + t.id + '>' + esc(t.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>统一难度</label><select id="md-diff"><option value="1">简单</option><option value="2" selected>中等</option><option value="3">困难</option></select></div></div>' +
      '<div class="field"><label>统一知识点（可选）</label><select id="md-kp"><option value="">不指定</option>' + DB.knowledgePoints.map(k => '<option value="' + k.id + '>' + esc(k.name) + '</option>').join('') + '</select></div></div>';
    m.foot.innerHTML = '<button class="btn" id="md-c">取消</button><button class="btn primary" id="md-ok" disabled>确认入库</button>';
    $('#md-c', m.mask).onclick = m.close;
    $('#md-pick', m.mask).onclick = () => {
      const samples = [
        { line: 1, stem: '请谈谈你对微服务拆分的理解', body: '按业务边界拆分，避免过度拆分……' },
        { line: 8, stem: '如何设计一个高可用的消息队列消费方案？', body: '幂等消费、重试与死信队列……' }
      ];
      $('#md-preview', m.mask).innerHTML =
        '<div class="note good">解析完成：面试题集.md · 4.2 KB · 共 ' + samples.length + ' 道（前 3 道样例及行号）</div>' +
        '<table class="grid mt12"><thead><tr><th>行号</th><th>题干（标题）</th><th>参考答案（正文摘要）</th></tr></thead><tbody>' +
        samples.map(s => '<tr><td>' + s.line + '</td><td>' + esc(s.stem) + '</td><td class="muted">' + esc(s.body) + '</td></tr>').join('') + '</tbody></table>';
      $('#md-assign', m.mask).style.display = 'block';
      $('#md-ok', m.mask).disabled = false;
      $('#md-ok', m.mask).onclick = () => {
        const topicId = $('#md-topic', m.mask).value || null;
        const diff = +$('#md-diff', m.mask).value;
        const kp = $('#md-kp', m.mask).value;
        samples.forEach(s => {
          DB.interviewQuestions.push({ id: DB.uid('iv'), subId: 'sub1', dimId: 'd3', diff, kpIds: kp ? [kp] : [], topicId, tags: [], enabled: true, source: 'md', stem: s.stem, refAnswer: s.body, keys: ['拆分', '幂等', '边界'] });
        });
        DB.addLog({ user: ME.user.username, action: '导入', target: '面试题库管理', detail: 'Markdown 导入 ' + samples.length + ' 道' });
        m.close(); toast('已入库 ' + samples.length + ' 道（来源：Markdown 导入）', 'good'); renderIbank();
      };
    };
  }
  function topicModal() {
    const m = openModal('面试主题词表（topic）', '', { wide: true });
    const draw = () => {
      m.body.innerHTML =
        '<div class="row between"><p class="muted small" style="margin:0">词表用于面试题归类检索；弱项推荐只走知识点树，不走 topic。</p>' +
        '<button class="btn primary tiny" id="tp-add">' + ic('plus', 13) + '新增主题</button></div>' +
        '<div class="table-wrap mt12"><table class="grid"><thead><tr><th>主题名称</th><th>题目数</th><th>操作</th></tr></thead><tbody>' +
        DB.topics.map(t => {
          const n = DB.interviewQuestions.filter(q => q.topicId === t.id).length;
          return '<tr><td><b>' + esc(t.name) + '</b></td><td>' + n + '</td>' +
            '<td><button class="btn tiny" data-tp-edit="' + t.id + '">编辑</button> <button class="btn tiny danger" data-tp-del="' + t.id + '">删除</button></td></tr>';
        }).join('') + '</tbody></table></div>';
      $('#tp-add', m.mask).onclick = () => {
        const name = prompt('新主题名称：');
        if (!name || !name.trim()) return;
        if (DB.topics.some(t => t.name === name.trim())) { toast('主题已存在（30001）', 'bad'); return; }
        DB.topics.push({ id: DB.uid('t'), name: name.trim() });
        draw();
      };
      $$('[data-tp-edit]', m.mask).forEach(b => b.onclick = () => {
        const t = DB.topics.find(x => x.id === b.dataset.tpEdit);
        const name = prompt('修改主题名称：', t.name);
        if (name && name.trim()) { t.name = name.trim(); draw(); }
      });
      $$('[data-tp-del]', m.mask).forEach(b => b.onclick = () => {
        const t = DB.topics.find(x => x.id === b.dataset.tpDel);
        const n = DB.interviewQuestions.filter(q => q.topicId === t.id).length;
        if (n) { toast('「' + t.name + '」下有 ' + n + ' 道题，不可删除（可先改分类）', 'bad'); return; }
        confirmDialog({ title: '删除主题？', text: '将删除空主题「' + esc(t.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.topics.splice(DB.topics.indexOf(t), 1); draw(); } });
      });
    };
    draw();
    m.foot.innerHTML = '<button class="btn primary" id="tp-close">关闭</button>';
    $('#tp-close', m.mask).onclick = m.close;
  }

  /* ================= 知识点树管理 ================= */
  function renderKptree() {
    const cats = DB.kpCategories;
    const overCats = cats.filter(c => DB.knowledgePoints.filter(k => k.catId === c.id).length > 15);
    $('#view').innerHTML =
      (overCats.length ? '<div class="note warn" style="margin:0 0 12px">有分类下知识点超过建议上限（每分类 5–15 个），将增加录题归类成本——仅提示，不阻断。</div>' : '') +
      '<div class="card"><div class="row between"><h3 style="margin:0">知识点树（学科：' + esc(DB.subOf('sub1').name) + '）</h3>' +
      (can('p702') ? '<button class="btn primary" id="kc-add">' + ic('plus', 14) + '新增分类</button>' : '') + '</div>' +
      '<p class="muted small mt8">受控两级树：录题与配模板时只能选择、不能自由书写；节点只停用不删除；规模建议每学科 10–20 个分类。</p>' +
      '<div class="tree-cats mt12">' +
      cats.map(c => {
        const leaves = DB.knowledgePoints.filter(k => k.catId === c.id);
        return '<div class="tree-cat"><div class="tree-cat-head">' + ic('tree', 16) +
          '<b>' + esc(c.name) + '</b><span class="tag">' + leaves.length + ' 个知识点</span>' +
          (leaves.length > 15 ? '<span class="tag warn">超出建议上限</span>' : '') +
          '<span class="tag ' + (c.enabled ? 'good' : 'off') + '">' + (c.enabled ? '启用' : '停用') + '</span>' +
          '<span class="grow"></span>' +
          (can('p703') ? '<button class="btn tiny" data-kc-edit="' + c.id + '">编辑</button><button class="btn tiny" data-kc-sw="' + c.id + '">' + (c.enabled ? '停用' : '启用') + '</button>' : '') +
          (can('p702') ? '<button class="btn tiny" data-k-leaf="' + c.id + '">+ 知识点</button>' : '') +
          (can('p704') ? '<button class="btn tiny danger" data-kc-del="' + c.id + '">删除</button>' : '') + '</div>' +
          '<div class="tree-leaves">' +
          (leaves.length ? leaves.map(k => '<span class="tree-leaf ' + (k.enabled ? '' : 'off') + '">' + esc(k.name) +
            (can('p703') ? '<button class="btn tiny" data-k-edit="' + k.id + '" style="padding:1px 6px">编</button><button class="btn tiny" data-k-sw="' + k.id + '" style="padding:1px 6px">' + (k.enabled ? '停' : '启') + '</button>' : '') + '</span>').join('')
            : '<span class="muted small">该分类下暂无知识点</span>') + '</div></div>';
      }).join('') + '</div></div>';
    const addBtn = $('#kc-add'); if (addBtn) addBtn.onclick = () => catModal(null);
    $$('#view [data-kc-edit]').forEach(b => b.onclick = () => catModal(DB.catOf(b.dataset.kcEdit)));
    $$('#view [data-kc-sw]').forEach(b => b.onclick = () => {
      const c = DB.catOf(b.dataset.kcSw);
      c.enabled = !c.enabled;
      toast(c.enabled ? '已启用' : '已停用：不参与新录入，不影响历史数据');
      renderKptree();
    });
    $$('#view [data-k-leaf]').forEach(b => b.onclick = () => leafModal(b.dataset.kLeaf, null));
    $$('#view [data-k-edit]').forEach(b => b.onclick = () => leafModal(null, DB.kpOf(b.dataset.kEdit)));
    $$('#view [data-k-sw]').forEach(b => b.onclick = () => {
      const k = DB.kpOf(b.dataset.kSw);
      k.enabled = !k.enabled;
      toast(k.enabled ? '已启用' : '已停用：不参与新录入，历史题目与错题不受影响');
      renderKptree();
    });
    $$('#view [data-kc-del]').forEach(b => b.onclick = () => {
      const c = DB.catOf(b.dataset.kcDel);
      const leaves = DB.knowledgePoints.filter(k => k.catId === c.id);
      const used = leaves.filter(k => DB.questions.some(q => q.kpIds.includes(k.id)) || DB.interviewQuestions.some(q => (q.kpIds || []).includes(k.id))).length;
      if (leaves.length) {
        const m = openModal('无法删除', '<div class="note danger">「' + esc(c.name) + '」下有 ' + leaves.length + ' 个知识点' + (used ? '，其中 ' + used + ' 个已被题目引用' : '') + '，删除被阻断（30012）。</div><p class="muted small mt8">知识点节点只停用不删除：停用后不参与新录入，历史数据完整保留。</p>');
        m.foot.innerHTML = '<button class="btn" id="kcx">我知道了</button>';
        $('#kcx', m.mask).onclick = m.close;
        return;
      }
      confirmDialog({ title: '删除分类？', text: '将逻辑删除空分类「' + esc(c.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.kpCategories.splice(DB.kpCategories.indexOf(c), 1); toast('已删除'); renderKptree(); } });
    });
  }
  function catModal(c) {
    const isNew = !c;
    const m = openModal(isNew ? '新增知识点分类' : '编辑知识点分类',
      '<div class="field"><label>分类名称</label><input type="text" id="kc-name" value="' + (c ? esc(c.name) : '') + '"></div>' +
      (isNew && DB.kpCategories.length >= 20 ? '<div class="note warn">当前已有 ' + DB.kpCategories.length + ' 个分类，超过建议上限（10–20 个），将增加录题归类成本——仍可保存。</div>' : ''));
    m.foot.innerHTML = '<button class="btn" id="kcm-c">取消</button><button class="btn primary" id="kcm-ok">保存</button>';
    $('#kcm-c', m.mask).onclick = m.close;
    $('#kcm-ok', m.mask).onclick = () => {
      const name = $('#kc-name', m.mask).value.trim();
      if (!name) { toast('名称不能为空', 'bad'); return; }
      if (isNew) { DB.kpCategories.push({ id: DB.uid('kc'), name, subId: 'sub1', enabled: true }); DB.addLog({ user: ME.user.username, action: '新增知识点分类', target: name, detail: '' }); }
      else c.name = name;
      m.close(); toast('已保存', 'good'); renderKptree();
    };
  }
  function leafModal(catId, k) {
    const isNew = !k;
    const cid = k ? k.catId : catId;
    const cat = DB.catOf(cid);
    const count = DB.knowledgePoints.filter(x => x.catId === cid).length;
    const m = openModal(isNew ? '新增知识点 · ' + esc(cat.name) : '编辑知识点',
      '<div class="field"><label>知识点名称</label><input type="text" id="kl-name" value="' + (k ? esc(k.name) : '') + '"></div>' +
      (isNew && count >= 15 ? '<div class="note warn">该分类已有 ' + count + ' 个知识点，超过建议上限（每分类 5–15 个），将增加录题归类成本——仍可保存。</div>' : ''));
    m.foot.innerHTML = '<button class="btn" id="klm-c">取消</button><button class="btn primary" id="klm-ok">保存</button>';
    $('#klm-c', m.mask).onclick = m.close;
    $('#klm-ok', m.mask).onclick = () => {
      const name = $('#kl-name', m.mask).value.trim();
      if (!name) { toast('名称不能为空', 'bad'); return; }
      if (isNew) { DB.knowledgePoints.push({ id: DB.uid('k'), catId: cid, name, enabled: true }); DB.addLog({ user: ME.user.username, action: '新增知识点', target: name, detail: '分类：' + cat.name }); }
      else k.name = name;
      m.close(); toast('已保存', 'good'); renderKptree();
    };
  }

  /* ================= 面试模板管理 ================= */
  function renderTemplates() {
    $('#view').innerHTML =
      '<div class="card"><div class="row between"><h3 style="margin:0">面试模板</h3>' +
      (can('p802') ? '<button class="btn primary" id="tp-add">' + ic('plus', 14) + '新增模板</button>' : '') + '</div>' +
      '<div class="table-wrap mt12"><table class="grid"><thead><tr><th>模板名称</th><th>关联学科</th><th>维度与权重（归一化后）</th><th>启用</th><th>操作</th></tr></thead><tbody>' +
      DB.templates.map(t => {
        const totalW = Object.values(t.weights).reduce((a, b) => a + b, 0);
        return '<tr><td><b>' + esc(t.name) + '</b></td><td>' + esc(DB.subOf(t.subId).name) + '</td>' +
          '<td><div class="kp-chips">' + Object.keys(t.weights).map(d => '<span class="tag primary">' + esc(DB.dimName(d)) + ' ' + (t.weights[d] / totalW * 100).toFixed(1) + '%</span>').join('') + '</div></td>' +
          '<td><button class="switch ' + (t.enabled ? 'on' : '') + '" data-tp-sw="' + t.id + '" ' + (can('p803') ? '' : 'disabled') + '></button></td>' +
          '<td>' + (can('p803') ? '<button class="btn tiny" data-tp-edit="' + t.id + '">编辑</button> ' : '') +
          '<button class="btn tiny" data-tp-cov="' + t.id + '">覆盖度体检</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="muted small mt8">权重合计不限，由系统归一化；题量按维度权重分配并保证每维度 ≥1 题；模板被面试记录引用后维度变更不影响历史（维度快照）。</p></div>';
    const addBtn = $('#tp-add'); if (addBtn) addBtn.onclick = () => templateModal(null);
    $$('#view [data-tp-sw]').forEach(b => b.onclick = () => {
      const t = DB.templateOf(b.dataset.tpSw);
      t.enabled = !t.enabled; toast(t.enabled ? '已启用' : '已停用（学员端配置页不再展示）'); renderTemplates();
    });
    $$('#view [data-tp-edit]').forEach(b => b.onclick = () => templateModal(DB.templateOf(b.dataset.tpEdit)));
    $$('#view [data-tp-cov]').forEach(b => b.onclick = () => coverageModal(DB.templateOf(b.dataset.tpCov)));
  }
  function templateModal(t) {
    const isNew = !t;
    const draft = t ? JSON.parse(JSON.stringify(t.weights)) : {};
    DB.dimensions.forEach(d => { if (draft[d.id] == null) draft[d.id] = 0; });
    const m = openModal(isNew ? '新增面试模板' : '编辑模板 · ' + esc(t.name), '', { wide: true });
    const draw = () => {
      const totalW = Object.values(draft).reduce((a, b) => a + b, 0);
      m.body.innerHTML =
        '<div class="field"><label>模板名称</label><input type="text" id="tm-name" value="' + (t ? esc(t.name) : '') + '"></div>' +
        '<div class="field"><label>关联学科</label><select id="tm-sub">' + DB.subjects.map(s => '<option value="' + s.id + '" ' + (t && t.subId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>维度与权重（至少 1 个维度且权重不全为 0；合计不限，系统归一化）</label>' +
        DB.dimensions.map(d => '<div class="row" style="margin-bottom:7px"><input type="checkbox" class="checkbox" data-dim-on="' + d.id + '" ' + (draft[d.id] > 0 ? 'checked' : '') + '>' +
          '<span style="width:150px">' + esc(d.name) + '</span>' +
          '<input type="number" min="0" step="0.5" value="' + draft[d.id] + '" data-dim-w="' + d.id + '" style="width:90px;border:1px solid var(--line);border-radius:8px;padding:5px 9px"' + (draft[d.id] > 0 ? '' : 'disabled') + '>' +
          '<span class="muted small">' + (totalW > 0 && draft[d.id] > 0 ? (draft[d.id] / totalW * 100).toFixed(1) + '%' : '--') + '</span></div>').join('') + '</div>' +
        '<div id="tm-err"></div>';
      $$('#layer-root [data-dim-on]', m.mask).forEach(cb => cb.onchange = () => { draft[cb.dataset.dimOn] = cb.checked ? 1 : 0; draw(); });
      $$('#layer-root [data-dim-w]', m.mask).forEach(inp => inp.oninput = () => {
        draft[inp.dataset.dimW] = +inp.value || 0;
        const totalW2 = Object.values(draft).reduce((a, b) => a + b, 0);
        inp.parentElement.children[3].textContent = (totalW2 > 0 && draft[inp.dataset.dimW] > 0) ? (draft[inp.dataset.dimW] / totalW2 * 100).toFixed(1) + '%' : '--';
      });
    };
    draw();
    m.foot.innerHTML = '<button class="btn" id="tm-c">取消</button><button class="btn primary" id="tm-ok">保存</button>';
    $('#tm-c', m.mask).onclick = m.close;
    $('#tm-ok', m.mask).onclick = () => {
      const name = $('#tm-name', m.mask).value.trim();
      const subId = $('#tm-sub', m.mask).value;
      const used = Object.keys(draft).filter(d => draft[d] > 0);
      const err = $('#tm-err', m.mask);
      if (!name) { err.innerHTML = '<div class="field"><div class="err">模板名称不能为空</div></div>'; return; }
      if (!used.length) { err.innerHTML = '<div class="field"><div class="err">模板维度权重非法：至少选择 1 个维度且权重不全为 0（30014）</div></div>'; return; }
      const weights = {};
      used.forEach(d => { weights[d] = draft[d]; });
      if (isNew) { DB.templates.push({ id: DB.uid('tpl'), name, subId, weights, enabled: true }); DB.addLog({ user: ME.user.username, action: '新增面试模板', target: name, detail: Object.keys(weights).length + ' 个维度' }); }
      else { t.name = name; t.subId = subId; t.weights = weights; DB.addLog({ user: ME.user.username, action: '修改面试模板', target: name, detail: '' }); }
      m.close(); toast('已保存，权重已归一化', 'good'); renderTemplates();
    };
  }
  function coverageModal(t) {
    const dims = Object.keys(t.weights);
    const totalW = Object.values(t.weights).reduce((a, b) => a + b, 0);
    let rows = '';
    dims.forEach(d => {
      const cells = [1, 2, 3].map(diff => {
        const n = DB.interviewQuestions.filter(q => q.enabled && q.dimId === d && q.diff === diff).length;
        return '<td class="' + (n < 2 ? 'cov-low' : '') + '">' + n + (n < 2 ? '（偏少）' : '') + '</td>';
      }).join('');
      rows += '<tr><td style="text-align:left">' + esc(DB.dimName(d)) + ' <span class="muted small">' + (t.weights[d] / totalW * 100).toFixed(0) + '%</span></td>' + cells + '</tr>';
    });
    const m = openModal('抽题覆盖度体检 · ' + esc(t.name),
      '<p class="muted small">单元格为该「维度 × 难度」组合下当前可抽的人工题数量；低于 2 的格子在你按该难度发起面试时，大概率触发 AI 补生成（单场上限 ⌈N/3⌉）。</p>' +
      '<table class="cov-table mt12"><thead><tr><th>维度（权重）</th><th>简单</th><th>中等</th><th>困难</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="note info mt12">建议：优先给偏少的格子补录人工题——AI 补生成题不回写题库，持续偏高说明内容供给不足。</div>');
    m.foot.innerHTML = '<button class="btn primary" id="cov-ok">知道了</button>';
    $('#cov-ok', m.mask).onclick = m.close;
  }

  /* ================= 维度字典管理 ================= */
  function renderDims() {
    $('#view').innerHTML =
      '<div class="card"><div class="row between"><h3 style="margin:0">能力维度字典（全局固定一套）</h3>' +
      (can('p902') ? '<button class="btn primary" id="dm-add">' + ic('plus', 14) + '新增维度</button>' : '') + '</div>' +
      '<div class="table-wrap mt12"><table class="grid"><thead><tr><th>维度名称</th><th>被模板使用</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      DB.dimensions.map(d => {
        const used = DB.templates.filter(t => t.weights[d.id] != null).length;
        return '<tr><td><b>' + esc(d.name) + '</b></td><td>' + (used ? '<span class="tag primary">' + used + ' 个模板</span>' : '<span class="muted">未被使用</span>') + '</td>' +
          '<td><button class="switch ' + (d.enabled ? 'on' : '') + '" data-dm-sw="' + d.id + '" ' + (can('p902') ? '' : 'disabled') + '></button></td>' +
          '<td>' + (can('p902') ? '<button class="btn tiny" data-dm-edit="' + d.id + '">编辑</button> <button class="btn tiny danger" data-dm-del="' + d.id + '">删除</button>' : '<span class="muted small">只读</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="muted small mt8">节点只停用不删除；报告保存当次维度快照，字典变更不回写历史报告；默认 6 维度等权。</p></div>';
    const addBtn = $('#dm-add'); if (addBtn) addBtn.onclick = () => dimModal(null);
    $$('#view [data-dm-sw]').forEach(b => b.onclick = () => {
      const d = DB.dimOf(b.dataset.dmSw);
      d.enabled = !d.enabled; toast(d.enabled ? '已启用' : '已停用：不参与新面试，历史报告仍能显示'); renderDims();
    });
    $$('#view [data-dm-edit]').forEach(b => b.onclick = () => dimModal(DB.dimOf(b.dataset.dmEdit)));
    $$('#view [data-dm-del]').forEach(b => b.onclick = () => {
      const d = DB.dimOf(b.dataset.dmDel);
      const used = DB.templates.filter(t => t.weights[d.id] != null).length;
      if (used) {
        const m = openModal('无法删除', '<div class="note danger">「' + esc(d.name) + '」已被 ' + used + ' 个模板使用，删除被阻断（30013）。</div><p class="muted small mt8">请改用「停用」；停用后不参与新面试，历史报告完整保留。</p>');
        m.foot.innerHTML = '<button class="btn" id="dmx1">我知道了</button><button class="btn primary" id="dmx2">改用停用</button>';
        $('#dmx1', m.mask).onclick = m.close;
        $('#dmx2', m.mask).onclick = () => { d.enabled = false; m.close(); toast('已停用'); renderDims(); };
        return;
      }
      confirmDialog({ title: '删除维度？', text: '将逻辑删除「' + esc(d.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.dimensions.splice(DB.dimensions.indexOf(d), 1); toast('已删除'); renderDims(); } });
    });
  }
  function dimModal(d) {
    const isNew = !d;
    const m = openModal(isNew ? '新增能力维度' : '编辑能力维度',
      '<div class="field"><label>维度名称</label><input type="text" id="dm-name" value="' + (d ? esc(d.name) : '') + '"></div>' +
      '<p class="muted small">维度用于面试打分与雷达图，与知识点树是两套体系，不可混用。</p>');
    m.foot.innerHTML = '<button class="btn" id="dmm-c">取消</button><button class="btn primary" id="dmm-ok">保存</button>';
    $('#dmm-c', m.mask).onclick = m.close;
    $('#dmm-ok', m.mask).onclick = () => {
      const name = $('#dm-name', m.mask).value.trim();
      if (!name) { toast('名称不能为空', 'bad'); return; }
      if (isNew) { DB.dimensions.push({ id: DB.uid('d'), name, enabled: true }); DB.addLog({ user: ME.user.username, action: '新增能力维度', target: name, detail: '' }); }
      else d.name = name;
      m.close(); toast('已保存', 'good'); renderDims();
    };
  }

  /* ================= 学员管理（10.12） ================= */
  const sSel = new Set();
  function studentMetrics(s) {
    if (s.id === 's1') {
      return {
        learnedEntries: DB.learnedCountOfStudent(s.id),
        accuracy: DB.accuracyOf(s.id),
        wrongPending: DB.wrongPending().length,
        practiceDays: DB.practiceDays(),
        streakDays: DB.streakDays(),
        interviews: DB.interviewRecords.filter(r => r.studentId === s.id).length,
        todayInitiated: DB.todayLedger(s.id).filter(l => l.status !== '出题失败已退还').length,
        remaining: DB.remainingQuota(s.id)
      };
    }
    return Object.assign({ remaining: Math.max(0, DB.QUOTA_DAILY - DB.otherStudentMetrics[s.id].todayInitiated) }, DB.otherStudentMetrics[s.id]);
  }
  function renderStudents() {
    let kw = renderStudents._kw || '', sf = renderStudents._sf || '';
    const list = DB.students.filter(s =>
      (!kw || s.nickname.includes(kw) || s.phone.includes(kw)) &&
      (sf === '' || String(s.status) === sf));
    $('#view').innerHTML =
      '<div class="card">' +
      '<div class="batch-bar" id="s-batch"><span id="s-batch-n">已选择 0 项</span><span class="grow"></span>' +
      (can('p402') ? '<button class="btn" id="sb-on">批量启用</button><button class="btn danger-ish" id="sb-off">批量禁用</button>' : '') +
      (can('p403') ? '<button class="btn danger-ish" id="sb-del">批量删除</button>' : '') + '</div>' +
      '<div class="toolbar">' +
      '<input type="text" id="s-kw" placeholder="搜索昵称 / 手机号" value="' + esc(kw) + '">' +
      '<select id="s-sf"><option value="">全部状态</option><option value="1" ' + (sf === '1' ? 'selected' : '') + '>已启用</option><option value="0" ' + (sf === '0' ? 'selected' : '') + '>已禁用</option></select>' +
      '<span class="grow"></span>' +
      (can('p402') ? '<button class="btn" id="s-export">' + ic('download', 14) + '导出列表</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      (can('p402') || can('p403') ? '<th style="width:34px"><input type="checkbox" class="checkbox" id="s-all"></th>' : '') +
      '<th>学员</th><th>手机号</th><th>注册时间</th><th>学习天数</th><th>刷题题数</th><th>面试次数</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      (list.length ? list.map(s => {
        const mt = studentMetrics(s);
        return '<tr>' + (can('p402') || can('p403') ? '<td><input type="checkbox" class="checkbox" data-sck="' + s.id + '" ' + (sSel.has(s.id) ? 'checked' : '') + '></td>' : '') +
          '<td><b>' + esc(s.nickname) + '</b></td><td class="mono">' + DB.maskPhone(s.phone) + '</td>' +
          '<td class="muted">' + DB.fmtDate(s.createdAt) + '</td>' +
          '<td>' + mt.practiceDays + ' 天</td>' +
          '<td>' + (s.id === 's1' ? DB.practiceRecords.filter(r => r.qid).length : '<span class="muted" title="其他学员仅有指标快照，未含刷题题数">—</span>') + '</td>' +
          '<td>' + mt.interviews + ' 场</td>' +
          '<td><button class="switch ' + (s.status ? 'on' : '') + '" data-ssw="' + s.id + '" ' + (can('p402') ? '' : 'disabled') + '></button></td>' +
          '<td><button class="btn tiny" data-sview="' + s.id + '">详情</button> ' +
          (can('p402') ? '<button class="btn tiny" data-sreset="' + s.id + '">重置密码</button> ' : '') +
          (can('p403') ? '<button class="btn tiny danger" data-sdel="' + s.id + '">删除</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="empty">没有找到匹配的学员<br><button class="btn" id="s-clear">清空条件</button></td></tr>') +
      '</tbody></table></div>' +
      '<p class="muted small mt8">禁用是唯一封禁手段；删除为逻辑删除，手机号释放、明细保留但解除身份关联；重置密码为随机短密码（兜底路径）。</p></div>';
    if (can('p402') || can('p403')) updateSBatch();
    $('#s-kw').oninput = e => { renderStudents._kw = e.target.value; renderStudents(); refocus('#s-kw'); };
    $('#s-sf').onchange = e => { renderStudents._sf = e.target.value; renderStudents(); };
    const sc = $('#s-clear'); if (sc) sc.onclick = () => { renderStudents._kw = ''; renderStudents._sf = ''; renderStudents(); };
    if (can('p402') || can('p403')) {
      $('#s-all').onchange = e => { list.forEach(s => { if (e.target.checked) sSel.add(s.id); else sSel.delete(s.id); }); renderStudents(); };
      $$('#view [data-sck]').forEach(b => b.onchange = () => { if (b.checked) sSel.add(b.dataset.sck); else sSel.delete(b.dataset.sck); updateSBatch(); });
      const on = $('#sb-on'), off = $('#sb-off'), del = $('#sb-del');
      if (on) on.onclick = () => batchStudents(true);
      if (off) off.onclick = () => batchStudents(false);
      if (del) del.onclick = () => batchStudentsDelete();
      const exp = $('#s-export');
      if (exp) exp.onclick = () => confirmDialog({
        title: '导出学员列表？', text: '同步导出 CSV（上限 1 万行），导出动作将记入操作日志。', okText: '导出',
        onOk: () => {
          downloadCSV('学员列表.csv', [['ID', '昵称', '手机号', '状态', '注册时间']].concat(DB.students.map(s => [s.id, s.nickname, s.phone, s.status ? '启用' : '禁用', DB.fmtDT(s.createdAt)])));
          DB.addLog({ user: ME.user.username, action: '导出', target: '学员列表', detail: '导出 ' + DB.students.length + ' 条学员数据（CSV）' });
          toast('已导出，动作已记入日志', 'good');
        }
      });
      $$('#view [data-ssw]').forEach(b => b.onclick = () => toggleStudent(DB.students.find(s => s.id === b.dataset.ssw)));
      $$('#view [data-sreset]').forEach(b => b.onclick = () => resetStudentPwd(DB.students.find(s => s.id === b.dataset.sreset)));
      $$('#view [data-sdel]').forEach(b => b.onclick = () => deleteStudent(DB.students.find(s => s.id === b.dataset.sdel)));
    }
    $$('#view [data-sview]').forEach(b => b.onclick = () => studentDrawer(DB.students.find(s => s.id === b.dataset.sview)));
  }
  function updateSBatch() {
    const bar = $('#s-batch');
    if (!bar) return;
    bar.classList.toggle('show', sSel.size > 0);
    $('#s-batch-n').textContent = '已选择 ' + sSel.size + ' 项（全选只作用于当前页，跨页保留勾选）';
  }
  function batchStudents(on) {
    if (!sSel.size) { toast('请先勾选学员', 'bad'); return; }
    const names = [...sSel].map(id => { const s = DB.students.find(x => x.id === id); return s ? esc(s.nickname) : ''; }).filter(Boolean);
    confirmDialog({
      title: (on ? '批量启用' : '批量禁用') + ' ' + sSel.size + ' 个学员？',
      text: '所选学员：<small>' + names.join('、') + '</small><br>禁用后该学员不得登录、不得练习、不得发起面试；已有访问令牌立即失效。',
      okText: '确认', danger: !on,
      onOk: () => {
        let n = 0;
        sSel.forEach(id => { const s = DB.students.find(x => x.id === id); if (s && s.status !== (on ? 1 : 0)) { s.status = on ? 1 : 0; n++; } });
        DB.addLog({ user: ME.user.username, action: on ? '批量启用学员' : '批量禁用学员', target: n + ' 个学员', detail: '' });
        sSel.clear(); toast('已处理 ' + n + ' 个学员'); renderStudents();
      }
    });
  }
  function batchStudentsDelete() {
    if (!sSel.size) { toast('请先勾选学员', 'bad'); return; }
    const names = [...sSel].map(id => { const s = DB.students.find(x => x.id === id); return s ? esc(s.nickname) : ''; }).filter(Boolean);
    confirmDialog({
      title: '批量删除 ' + sSel.size + ' 个学员账号？',
      text: '所选学员：<small>' + names.join('、') + '</small><br>逻辑删除：手机号释放、作答与面试明细保留用于群体统计但解除身份关联。<span class="bad">此操作不可恢复。</span>',
      okText: '批量删除', danger: true,
      onOk: () => {
        const n = sSel.size;
        sSel.forEach(id => { const i = DB.students.findIndex(x => x.id === id); if (i >= 0) DB.students.splice(i, 1); });
        DB.addLog({ user: ME.user.username, action: '批量删除学员', target: n + ' 个学员', detail: '逻辑删除，解除身份关联' });
        sSel.clear(); toast('已删除 ' + n + ' 个学员账号'); renderStudents();
      }
    });
  }
  function toggleStudent(s) {
    const on = !s.status;
    confirmDialog({
      title: (on ? '启用' : '禁用') + '学员「' + esc(s.nickname) + '」？',
      text: on ? '该学员将恢复登录与练习能力。' : '禁用后不得登录、不得练习、不得发起面试；其已有访问令牌立即失效。',
      okText: on ? '启用' : '禁用', danger: !on,
      onOk: () => { s.status = on ? 1 : 0; DB.addLog({ user: ME.user.username, action: on ? '启用学员' : '禁用学员', target: s.nickname, detail: DB.maskPhone(s.phone) }); toast('已' + (on ? '启用' : '禁用')); renderStudents(); }
    });
  }
  function resetStudentPwd(s) {
    confirmDialog({
      title: '重置学员「' + esc(s.nickname) + '」的密码？', text: '将生成随机短密码（不得由人输入），作为换号停机等场景的兜底路径；重置后请线下告知本人。', okText: '重置',
      onOk: () => {
        const pwd = randomPwd();
        DB.addLog({ user: ME.user.username, action: '重置密码', target: '学员 / ' + s.nickname, detail: '生成随机短密码（兜底路径）' });
        const m = openModal('重置成功',
          '<div class="note info">新密码：<b class="mono" style="font-size:16px">' + pwd + '</b><br><br>请立即线下告知该学员；系统不保存明文，此弹窗关闭后不再显示。该账号的已有会话已全部失效。</div>');
        m.foot.innerHTML = '<button class="btn primary" id="rp-ok">我已记录</button>';
        $('#rp-ok', m.mask).onclick = m.close;
      }
    });
  }
  function deleteStudent(s) {
    confirmDialog({
      title: '删除学员账号「' + esc(s.nickname) + '」？',
      text: '执行后：账号逻辑删除、手机号视为已释放、作答与面试明细保留用于群体统计但不再关联任何可访问身份。隐私政策须写「保留统计、解除关联」而非「彻底删除」。<span class="bad">此操作不可恢复。</span>',
      okText: '确认删除', danger: true,
      onOk: () => {
        DB.students.splice(DB.students.indexOf(s), 1);
        DB.addLog({ user: ME.user.username, action: '删除学员账号', target: s.nickname, detail: '手机号释放：' + DB.maskPhone(s.phone) });
        toast('账号已删除，手机号已释放', 'good'); renderStudents();
      }
    });
  }
  const teacherNotes = {
    ir1: [{ t: DB.ts(2, 10, 31), author: 'teacher1', text: '系统设计偏弱，建议安排「缓存穿透与雪崩」专项重练后再看一次。' }]
  };
  function studentDrawer(s) {
    $$('.drawer-mask').forEach(x => x.remove());
    $$('.drawer').forEach(x => x.remove());
    const mt = studentMetrics(s);
    const recs = DB.interviewRecords.filter(r => r.studentId === s.id);
    const ledger = DB.ivLedger.filter(l => l.studentId === s.id).sort((a, b) => b.at - a.at);
    const mask = document.createElement('div');
    mask.className = 'drawer-mask';
    const drawer = document.createElement('div');
    drawer.className = 'drawer';
    drawer.innerHTML =
      '<div class="drawer-head"><b>' + esc(s.nickname) + ' <span class="muted small mono">' + DB.maskPhone(s.phone) + '</span></b>' +
      '<span class="tag ' + (s.status ? 'good' : 'bad') + '">' + (s.status ? '启用' : '禁用') + '</span>' +
      '<button class="btn tiny" id="dw-close" style="margin-left:10px">关闭</button></div>' +
      '<div class="drawer-body">' +
      '<div class="card"><h3>资料</h3><div class="rpt-stats">' +
      '<div class="stat-cell"><span class="muted small">邮箱</span><b>' + esc(s.email || '--') + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">性别</span><b>' + esc(s.gender || '--') + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">注册时间</span><b>' + DB.fmtDate(s.createdAt) + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">最后登录</span><b>' + DB.fmtDT(s.lastLogin) + '</b></div></div></div>' +
      '<div class="card"><h3>学习统计（与学员端同源口径）</h3><div class="rpt-stats">' +
      '<div class="stat-cell"><span class="muted small">学习天数</span><b>' + mt.practiceDays + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">已学课程</span><b>' + mt.learnedEntries + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">刷题总数</span><b>' + DB.practiceRecords.length + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">正确率（含重复练习）</span><b>' + (mt.accuracy == null ? '--' : mt.accuracy + '%') + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">累计练习天数</span><b>' + mt.practiceDays + '</b></div>' +
      '<div class="stat-cell"><span class="muted small">连续学习天数</span><b>' + mt.streakDays + '</b></div></div></div>' +
      '<div class="card"><h3>今日面试发起（发起流水是配额唯一事实来源）</h3>' +
      '<div class="note info" style="margin-top:0">今日已发起 <b>' + mt.todayInitiated + '</b> 次 · 剩余 <b>' + mt.remaining + '</b> 次（每日 ' + DB.QUOTA_DAILY + ' 次，上海 0 点重置）</div>' +
      '<div class="table-wrap mt8"><table class="grid"><thead><tr><th>时间</th><th>难度</th><th>题量</th><th>状态</th><th>退还时间</th></tr></thead><tbody>' +
      ledger.map(l => '<tr><td class="muted">' + DB.fmtDT(l.at) + '</td><td>' + DB.DIFFS[l.diff] + '</td><td>' + l.count + '</td>' +
        '<td><span class="tag ' + (l.status === '已完成' ? 'good' : l.status === '进行中' ? 'primary' : 'warn') + '">' + l.status + '</span></td>' +
        '<td class="muted">' + (l.refundedAt ? DB.fmtDT(l.refundedAt) : '--') + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><h3>面试记录（累计 ' + recs.length + ' 次）</h3>' +
      (recs.length ? recs.map(r => '<div class="row between" style="padding:8px 0;border-bottom:1px solid #f0f2f8">' +
        '<div class="row"><span class="score-chip ' + (r.reportReady ? DB.scoreBand(r.totalScore) : 'none') + '">' + (r.reportReady ? r.totalScore.toFixed(1) : '--') + '</span>' +
        '<div><b class="small">' + esc(r.tplName) + '</b><div class="muted small">' + DB.fmtDT(r.at) + ' · ' + r.actual + ' 题 · ' + DB.fmtClock(r.durationSec) + (r.downgraded ? ' · <span class="mid">降级评分</span>' : '') + '</div></div></div>' +
        '<button class="btn tiny" data-rpt="' + r.id + '">' + (r.reportReady ? '查看报告' : '本场报告未生成') + '</button></div>').join('')
        : '<p class="muted small">该学员还没有完成过面试</p>') + '</div>' +
      (can('p403') ? '<div class="card"><h3>账号操作</h3><div class="row"><button class="btn danger" id="dw-del">' + ic('trash', 14) + '删除账号</button>' +
        '<span class="muted small">删除后手机号释放、明细保留用于群体统计但解除身份关联。</span></div></div>' : '') +
      '</div>';
    document.body.appendChild(mask);
    document.body.appendChild(drawer);
    mask.onclick = close;
    $('#dw-close', drawer).onclick = close;
    function close() { mask.remove(); drawer.remove(); }
    $$('[data-rpt]', drawer).forEach(b => b.onclick = () => {
      const rec = DB.interviewRecords.find(r => r.id === b.dataset.rpt);
      reportModalForTeacher(rec, s);
    });
    const delBtn = $('#dw-del', drawer);
    if (delBtn) delBtn.onclick = () => { close(); deleteStudent(s); };
  }
  function reportModalForTeacher(rec, s) {
    const m = openModal('面试报告 · ' + esc(s.nickname) + ' · ' + esc(rec.tplName), '', { wide: true });
    m.body.innerHTML = DB.renderReportHTML(rec, { teacher: true }) +
      '<div class="card" style="margin-top:14px"><h3>跟进备注（仅后台可见，学员不可见；不随报告重生成删除）</h3>' +
      '<div class="tl">' +
      (teacherNotes[rec.id] || []).map(n => '<div class="tl-item"><div>' + esc(n.text) + '</div><div class="m">' + esc(n.author) + ' · ' + DB.fmtDT(n.t) + '</div></div>').join('') +
      ((teacherNotes[rec.id] || []).length ? '' : '<p class="muted small">暂无备注</p>') + '</div>' +
      (can('p1002') ? '<div class="row mt12"><input type="text" id="nt-input" placeholder="写一条跟进备注…" style="flex:1;border:1px solid var(--line);border-radius:9px;padding:8px 11px;font-size:13px">' +
      '<button class="btn primary" id="nt-add">添加</button></div>' : '') + '</div>';
    m.foot.innerHTML = '<button class="btn" id="nt-close">关闭</button>';
    $('#nt-close', m.mask).onclick = m.close;
    const addBtn = $('#nt-add', m.mask);
    if (addBtn) addBtn.onclick = () => {
      const v = $('#nt-input', m.mask).value.trim();
      if (!v) { toast('备注内容不能为空', 'bad'); return; }
      (teacherNotes[rec.id] = teacherNotes[rec.id] || []).unshift({ t: Date.now(), author: ME.user.username, text: v });
      DB.addLog({ user: ME.user.username, action: '写跟进备注', target: '学员 / ' + s.nickname, detail: v.slice(0, 30) });
      m.close(); toast('备注已保存（学员不可见）', 'good'); studentDrawer(s);
    };
  }

  /* ================= 用户管理（10.13） ================= */
  const auSel = new Set();
  function renderAusers() {
    let kw = renderAusers._kw || '', rf = renderAusers._rf || '', sf = renderAusers._sf || '';
    const list = DB.adminUsers.filter(u =>
      (!kw || u.username.includes(kw) || (u.phone || '').includes(kw)) &&
      (!rf || u.roleId === rf) && (sf === '' || String(u.status) === sf));
    $('#view').innerHTML =
      '<div class="card">' +
      '<div class="batch-bar" id="au-batch"><span id="au-batch-n">已选择 0 项</span><span class="grow"></span>' +
      (can('p504') ? '<button class="btn" id="au-on">批量启用</button><button class="btn danger-ish" id="au-off">批量禁用</button>' : '') +
      (can('p503') ? '<button class="btn danger-ish" id="au-del">批量删除</button>' : '') + '</div>' +
      '<div class="toolbar">' +
      '<input type="text" id="au-kw" placeholder="搜索用户名 / 手机号" value="' + esc(kw) + '">' +
      '<select id="au-rf"><option value="">全部角色</option>' + DB.roles.map(r => '<option value="' + r.id + '" ' + (rf === r.id ? 'selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>' +
      '<select id="au-sf"><option value="">全部状态</option><option value="1" ' + (sf === '1' ? 'selected' : '') + '>启用</option><option value="0" ' + (sf === '0' ? 'selected' : '') + '>禁用</option></select>' +
      '<span class="grow"></span>' +
      (can('p502') ? '<button class="btn primary" id="au-add">' + ic('plus', 14) + '新增用户</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      (can('p503') || can('p504') ? '<th style="width:34px"><input type="checkbox" class="checkbox" id="au-all"></th>' : '') +
      '<th>用户</th><th>手机号</th><th>角色</th><th>状态</th><th>最后登录</th><th>操作</th></tr></thead><tbody>' +
      (list.length ? list.map(u => {
        const r = DB.roleOf(u.roleId);
        const builtin = !!u.builtin;
        return '<tr>' + (can('p503') || can('p504') ? '<td><input type="checkbox" class="checkbox" data-auck="' + u.id + '" ' + (auSel.has(u.id) ? 'checked' : '') + ' ' + (builtin ? 'disabled' : '') + '></td>' : '') +
          '<td><b>' + esc(u.username) + '</b><div class="muted small">' + esc(u.name) + '</div>' + (builtin ? ' <span class="tag warn">内置账号</span>' : '') + '</td>' +
          '<td class="mono">' + (u.phone ? DB.maskPhone(u.phone) : '--') + '</td>' +
          '<td><span class="tag ' + (r.code === 'super' ? 'bad' : 'primary') + '">' + esc(r.name) + '</span></td>' +
          '<td><button class="switch ' + (u.status ? 'on' : '') + '" data-au-sw="' + u.id + '" ' + (builtin || !can('p504') ? 'disabled' : '') + '></button></td>' +
          '<td class="muted">' + DB.fmtDT(u.lastLogin) + '</td>' +
          '<td>' + (builtin
            ? '<button class="btn tiny" disabled title="30004：内置账号或超管角色不可操作">重置密码</button> <button class="btn tiny" disabled title="30004">编辑</button>'
            : (can('p503') ? '<button class="btn tiny" data-au-reset="' + u.id + '">重置密码</button> <button class="btn tiny" data-au-edit="' + u.id + '">编辑</button> ' : '') +
              (can('p503') ? '<button class="btn tiny danger" data-au-del="' + u.id + '">删除</button>' : '')) + '</td></tr>';
      }).join('') : '<tr><td colspan="7" class="empty">没有匹配的后台用户</td></tr>') +
      '</tbody></table></div>' +
      '<p class="muted small mt8">超级管理员为内置唯一账号，不可被创建、不可被切换为其他角色（防提权 30004）；重置密码生成随机短密码（默认密码），不由人输入。</p></div>';
    if (can('p503') || can('p504')) updateAuBatch();
    $('#au-kw').oninput = e => { renderAusers._kw = e.target.value; renderAusers(); refocus('#au-kw'); };
    $('#au-rf').onchange = e => { renderAusers._rf = e.target.value; renderAusers(); };
    $('#au-sf').onchange = e => { renderAusers._sf = e.target.value; renderAusers(); };
    const addBtn = $('#au-add'); if (addBtn) addBtn.onclick = () => auserModal(null);
    if (can('p503') || can('p504')) {
      $('#au-all').onchange = e => { list.forEach(u => { if (!u.builtin) { if (e.target.checked) auSel.add(u.id); else auSel.delete(u.id); } }); renderAusers(); };
      $$('#view [data-auck]').forEach(b => b.onchange = () => { if (b.checked) auSel.add(b.dataset.auck); else auSel.delete(b.dataset.auck); updateAuBatch(); });
      const on = $('#au-on'), off = $('#au-off'), del = $('#au-del');
      if (on) on.onclick = () => batchAu(true);
      if (off) off.onclick = () => batchAu(false);
      if (del) del.onclick = () => batchAuDelete();
      $$('#view [data-au-sw]').forEach(b => b.onclick = () => {
        const u = DB.adminUsers.find(x => x.id === b.dataset.auSw);
        if (u.builtin) { toast('内置账号或超管角色不可操作（30004）', 'bad'); return; }
        u.status = u.status ? 0 : 1;
        DB.addLog({ user: ME.user.username, action: u.status ? '启用后台账号' : '禁用后台账号', target: u.username, detail: '' });
        toast(u.status ? '已启用' : '已禁用，其已有会话即时失效'); renderAusers();
      });
      $$('#view [data-au-edit]').forEach(b => b.onclick = () => auserModal(DB.adminUsers.find(x => x.id === b.dataset.auEdit)));
      $$('#view [data-au-reset]').forEach(b => b.onclick = () => {
        const u = DB.adminUsers.find(x => x.id === b.dataset.auReset);
        confirmDialog({
          title: '重置「' + esc(u.name) + '」的后台密码？', text: '将生成随机短密码（默认密码，不由人输入）；重置后请线下告知本人。', okText: '重置',
          onOk: () => {
            const pwd = randomPwd();
            DB.addLog({ user: ME.user.username, action: '重置密码', target: '后台用户 / ' + u.username, detail: '生成随机短密码' });
            const m = openModal('重置成功',
              '<div class="note info">新密码：<b class="mono" style="font-size:16px">' + pwd + '</b><br><br>请立即线下告知该用户；系统不保存明文，此弹窗关闭后不再显示。该账号的已有会话已全部失效。</div>');
            m.foot.innerHTML = '<button class="btn primary" id="rp-ok">我已记录</button>';
            $('#rp-ok', m.mask).onclick = m.close;
          }
        });
      });
      $$('#view [data-au-del]').forEach(b => b.onclick = () => {
        const u = DB.adminUsers.find(x => x.id === b.dataset.auDel);
        confirmDialog({ title: '删除后台用户「' + esc(u.username) + '」？', text: '将逻辑删除该账号。', okText: '删除', danger: true, onOk: () => { DB.adminUsers.splice(DB.adminUsers.indexOf(u), 1); DB.addLog({ user: ME.user.username, action: '删除后台用户', target: u.username, detail: '逻辑删除' }); toast('已删除'); renderAusers(); } });
      });
    }
  }
  function updateAuBatch() {
    const bar = $('#au-batch');
    if (!bar) return;
    bar.classList.toggle('show', auSel.size > 0);
    $('#au-batch-n').textContent = '已选择 ' + auSel.size + ' 项';
  }
  function batchAu(on) {
    if (!auSel.size) { toast('请先勾选用户', 'bad'); return; }
    confirmDialog({ title: (on ? '批量启用' : '批量禁用') + ' ' + auSel.size + ' 个用户？', text: '禁用后其已有会话即时失效。', okText: '确认', danger: !on, onOk: () => {
      let n = 0;
      auSel.forEach(id => { const u = DB.adminUsers.find(x => x.id === id); if (u && !u.builtin && u.status !== (on ? 1 : 0)) { u.status = on ? 1 : 0; n++; } });
      DB.addLog({ user: ME.user.username, action: on ? '批量启用后台账号' : '批量禁用后台账号', target: n + ' 个用户', detail: '' });
      auSel.clear(); toast('已处理 ' + n + ' 个用户'); renderAusers();
    } });
  }
  function batchAuDelete() {
    if (!auSel.size) { toast('请先勾选用户', 'bad'); return; }
    confirmDialog({ title: '批量删除 ' + auSel.size + ' 个用户？', text: '将逻辑删除所选账号（内置超管除外）。', okText: '批量删除', danger: true, onOk: () => {
      const n = auSel.size;
      auSel.forEach(id => { const i = DB.adminUsers.findIndex(x => x.id === id && !x.builtin); if (i >= 0) DB.adminUsers.splice(i, 1); });
      DB.addLog({ user: ME.user.username, action: '批量删除后台用户', target: n + ' 个用户', detail: '逻辑删除' });
      auSel.clear(); toast('已删除 ' + n + ' 个用户'); renderAusers();
    } });
  }
  function auserModal(u) {
    const isNew = !u;
    const m = openModal(isNew ? '新增后台用户' : '编辑后台用户 · ' + esc(u.username),
      '<div class="field-grid">' +
      '<div class="field"><label>用户名（必填）</label><input type="text" id="au-u" value="' + (u ? esc(u.username) : '') + '" ' + (u ? 'disabled' : '') + '></div>' +
      '<div class="field"><label>姓名</label><input type="text" id="au-n" value="' + (u ? esc(u.name) : '') + '"></div></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>手机号</label><input type="tel" id="au-phone" value="' + (u ? esc(u.phone || '') : '') + '"></div>' +
      '<div class="field"><label>邮箱（选填）</label><input type="text" id="au-email" value="' + (u ? esc(u.email || '') : '') + '"></div></div>' +
      '<div class="field"><label>角色</label><select id="au-role" ' + (u && u.builtin ? 'disabled' : '') + '>' +
      DB.roles.filter(r => r.code !== 'super').map(r => '<option value="' + r.id + '" ' + (u && u.roleId === r.id ? 'selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>' +
      (u && u.builtin ? '<p class="muted small mt8">内置超级管理员角色只读（30004 防提权）。</p>' : '') + '</div>' +
      (isNew ? '<div class="field"><label>密码（≥6 位）</label><input type="password" id="au-pwd"></div>' : '') +
      '<label class="check-line"><input type="checkbox" class="checkbox" id="au-status" ' + (!u || u.status ? 'checked' : '') + '>启用</label>');
    m.foot.innerHTML = '<button class="btn" id="aum-c">取消</button><button class="btn primary" id="aum-ok">' + (isNew ? '创建' : '保存') + '</button>';
    $('#aum-c', m.mask).onclick = m.close;
    $('#aum-ok', m.mask).onclick = () => {
      const username = $('#au-u', m.mask).value.trim();
      if (!username) { toast('用户名不能为空', 'bad'); return; }
      if (isNew && DB.adminUsers.some(x => x.username === username)) { toast('用户名已存在（30001）', 'bad'); return; }
      if (isNew && $('#au-pwd', m.mask).value.length < 6) { toast('密码至少 6 位', 'bad'); return; }
      const data = {
        name: $('#au-n', m.mask).value.trim() || username,
        phone: $('#au-phone', m.mask).value.trim(),
        email: $('#au-email', m.mask).value.trim(),
        roleId: u && u.builtin ? u.roleId : $('#au-role', m.mask).value,
        status: $('#au-status', m.mask).checked ? 1 : 0
      };
      if (isNew) {
        DB.adminUsers.push(Object.assign({ id: DB.uid('au'), username, builtin: false, createdAt: Date.now(), lastLogin: null }, data));
        DB.addLog({ user: ME.user.username, action: '新增后台用户', target: username, detail: '角色：' + DB.roleOf(data.roleId).name });
      } else { Object.assign(u, data); DB.addLog({ user: ME.user.username, action: '修改后台用户', target: u.username, detail: '' }); }
      m.close(); toast('已保存', 'good'); renderAusers();
    };
  }

  /* ================= 角色管理（10.14） ================= */
  function renderRoles() {
    $('#view').innerHTML =
      '<div class="row between" style="margin-bottom:14px"><h3 style="margin:0">角色管理（预置四角色 + 可配角色）</h3>' +
      (can('p502') ? '<button class="btn primary" id="rl-add">' + ic('plus', 14) + '新增角色</button>' : '') + '</div>' +
      '<div class="route-grid">' +
      DB.roles.map(r => {
        const userN = DB.adminUsers.filter(u => u.roleId === r.id).length;
        const permN = r.perms === 'ALL' ? 37 : r.perms.length;
        const groupNames = r.perms === 'ALL' ? '全部权限' : [...new Set(r.perms.map(p => { const g = DB.permGroups.find(g => g.items.some(i => i.id === p)); return g ? g.name : ''; }))].filter(Boolean).join(' / ');
        return '<div class="card route-card"><div class="row between"><div><b>' + esc(r.name) + '</b> <span class="tag mono">' + esc(r.code) + '</span>' +
          (r.builtin ? ' <span class="tag warn">预置</span>' : '') + '</div><span class="tag">' + userN + ' 个用户</span></div>' +
          '<div class="muted small mt12">' + esc(r.desc) + '</div>' +
          '<div class="muted small mt8">权限：' + permN + ' 项 · ' + esc(groupNames) + '</div>' +
          '<div class="row mt12" style="gap:6px">' +
          (can('p503') ? '<button class="btn tiny" data-rl-perm="' + r.id + '">编辑权限</button><button class="btn tiny" data-rl-edit="' + r.id + '">编辑</button>' : '') +
          (can('p503') && !r.builtin ? '<button class="btn tiny danger" data-rl-del="' + r.id + '">删除</button>' : '') +
          '</div></div>';
      }).join('') + '</div>';
    const addBtn = $('#rl-add'); if (addBtn) addBtn.onclick = () => roleModal(null);
    $$('#view [data-rl-perm]').forEach(b => b.onclick = () => permModal(DB.roleOf(b.dataset.rlPerm)));
    $$('#view [data-rl-edit]').forEach(b => b.onclick = () => roleModal(DB.roleOf(b.dataset.rlEdit)));
    $$('#view [data-rl-del]').forEach(b => b.onclick = () => {
      const r = DB.roleOf(b.dataset.rlDel);
      const userN = DB.adminUsers.filter(u => u.roleId === r.id).length;
      if (userN) { toast('角色「' + r.name + '」下有 ' + userN + ' 个用户，不可删除（30003）', 'bad'); return; }
      confirmDialog({ title: '删除角色？', text: '将删除自定义角色「' + esc(r.name) + '」。', okText: '删除', danger: true, onOk: () => { DB.roles.splice(DB.roles.indexOf(r), 1); toast('已删除'); renderRoles(); } });
    });
  }
  function roleModal(r) {
    const isNew = !r;
    const m = openModal(isNew ? '新增角色' : '编辑角色 · ' + esc(r.name),
      '<div class="field"><label>角色名称</label><input type="text" id="rl-name" value="' + (r ? esc(r.name) : '') + '"></div>' +
      '<div class="field"><label>角色编码（唯一）</label><input type="text" id="rl-code" value="' + (r ? esc(r.code) : '') + '" ' + (r ? 'disabled' : '') + '></div>' +
      '<div class="field"><label>描述</label><textarea id="rl-desc">' + (r ? esc(r.desc) : '') + '</textarea></div>');
    m.foot.innerHTML = '<button class="btn" id="rlm-c">取消</button><button class="btn primary" id="rlm-ok">保存</button>';
    $('#rlm-c', m.mask).onclick = m.close;
    $('#rlm-ok', m.mask).onclick = () => {
      const name = $('#rl-name', m.mask).value.trim();
      const code = $('#rl-code', m.mask).value.trim();
      if (!name || !code) { toast('名称与编码不能为空', 'bad'); return; }
      if (isNew && DB.roles.some(x => x.code === code)) { toast('编码已存在（30001）', 'bad'); return; }
      if (isNew) { DB.roles.push({ id: DB.uid('role'), name, code, builtin: false, desc: $('#rl-desc', m.mask).value.trim(), perms: [] }); DB.addLog({ user: ME.user.username, action: '新增角色', target: name, detail: '' }); }
      else { r.name = name; r.desc = $('#rl-desc', m.mask).value.trim(); }
      m.close(); toast('已保存', 'good'); renderRoles();
    };
  }
  function permModal(r) {
    const isAll = r.perms === 'ALL';
    const selected = new Set(isAll ? DB.permGroups.flatMap(g => g.items.map(i => i.id)) : r.perms);
    const m = openModal('编辑权限 · ' + esc(r.name), '', { wide: true });
    m.body.innerHTML =
      (isAll ? '<div class="note info">超级管理员拥有全部权限（内置，不可修改）。</div>' : '') +
      '<div class="perm-tree">' +
      DB.permGroups.map(g =>
        '<div class="perm-group"><div class="perm-group-name">' + esc(g.name) + '</div><div class="perm-items">' +
        g.items.map(i => '<label class="check-line"><input type="checkbox" class="checkbox" data-perm="' + i.id + '" ' + (selected.has(i.id) ? 'checked' : '') + ' ' + (isAll ? 'disabled' : '') + '>' + esc(i.name) + '</label>').join('') +
        '</div></div>').join('') + '</div>';
    m.foot.innerHTML = '<button class="btn" id="pm-c">取消</button>' + (isAll ? '' : '<button class="btn primary" id="pm-ok">保存（全量覆盖）</button>');
    $('#pm-c', m.mask).onclick = m.close;
    const ok = $('#pm-ok', m.mask);
    if (ok) ok.onclick = () => {
      const perms = $$('[data-perm]:checked', m.mask).map(c => c.dataset.perm);
      r.perms = perms;
      DB.addLog({ user: ME.user.username, action: '修改角色权限', target: r.name, detail: perms.length + ' 项权限（全量覆盖）' });
      m.close(); toast('权限已保存（全量覆盖）', 'good'); renderRoles();
    };
  }

  /* ================= 操作日志（10.15） ================= */
  function logType(action) {
    if (/登录|登出/.test(action)) return '登录';
    if (/新增|导入|创建|上传/.test(action)) return '新增·创建·上传';
    if (/修改|编辑|审核|写|重新提交/.test(action)) return '修改·编辑';
    if (/删除|清空/.test(action)) return '删除';
    if (/禁用|启用|上架|下架/.test(action)) return '禁用·启用';
    return '其他';
  }
  function renderLogs() {
    let kw = renderLogs._kw || '', af = renderLogs._af || '', d1 = renderLogs._d1 || '', d2 = renderLogs._d2 || '';
    const list = DB.opLogs.filter(l =>
      (!kw || (l.target + l.detail + l.user).includes(kw)) &&
      (!af || logType(l.action) === af) &&
      (!d1 || DB.fmtDate(l.t) >= d1) && (!d2 || DB.fmtDate(l.t) <= d2));
    $('#view').innerHTML =
      '<div class="card"><div class="toolbar">' +
      '<input type="text" id="l-kw" placeholder="搜索用户 / 操作 / 目标" value="' + esc(kw) + '">' +
      '<select id="l-af"><option value="">全部类型</option>' + ['登录', '新增·创建·上传', '修改·编辑', '删除', '禁用·启用', '其他'].map(t => '<option ' + (af === t ? 'selected' : '') + '>' + t + '</option>').join('') + '</select>' +
      '<input type="date" id="l-d1" value="' + d1 + '" style="border:1px solid var(--line);border-radius:9px;padding:6px 10px;font-size:13px">' +
      '<span class="muted small">至</span>' +
      '<input type="date" id="l-d2" value="' + d2 + '" style="border:1px solid var(--line);border-radius:9px;padding:6px 10px;font-size:13px">' +
      '<span class="grow"></span>' +
      '<button class="btn" id="l-export">' + ic('download', 14) + '导出日志</button>' +
      (can('p601') ? '<button class="btn danger" id="l-clear">' + ic('trash', 14) + '清空日志</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th>用户</th><th>操作</th><th>目标</th><th>IP地址</th><th>时间</th></tr></thead><tbody>' +
      (list.length ? list.map((l, i) => '<tr data-log="' + i + '" style="cursor:pointer"><td>' + esc(l.user) + '</td><td><span class="tag ' + (LOG_TAG_CLS[logType(l.action)] || '') + '">' + esc(l.action) + '</span></td>' +
        '<td>' + esc(l.target) + '</td><td class="mono muted">' + esc(l.ip) + '</td><td class="muted mono">' + DB.fmtDT(l.t) + '</td></tr>').join('')
        : '<tr><td colspan="5" class="empty">没有匹配的日志</td></tr>') +
      '</tbody></table></div>' +
      '<p class="muted small mt8">记录后台全部写操作（含审核、上下架、重置密码、删除）、登录登出与四类导出动作；不记老师查看报告。清空日志为物理删除（唯一例外）。</p></div>';
    $('#l-kw').oninput = e => { renderLogs._kw = e.target.value; renderLogs(); refocus('#l-kw'); };
    $('#l-af').onchange = e => { renderLogs._af = e.target.value; renderLogs(); };
    $('#l-d1').onchange = e => { renderLogs._d1 = e.target.value; renderLogs(); };
    $('#l-d2').onchange = e => { renderLogs._d2 = e.target.value; renderLogs(); };
    $('#l-export').onclick = () => {
      downloadCSV('操作日志.csv', [['时间', '用户', '操作', '目标', 'IP', '详情']].concat(DB.opLogs.map(l => [DB.fmtDT(l.t), l.user, l.action, l.target, l.ip, l.detail])));
      DB.addLog({ user: ME.user.username, action: '导出', target: '操作日志', detail: '导出 ' + DB.opLogs.length + ' 条日志（CSV）' });
      toast('已导出（导出动作本身也进了日志）', 'good');
      renderLogs();
    };
    const clearBtn = $('#l-clear');
    if (clearBtn) clearBtn.onclick = () => confirmDialog({
      title: '清空全部操作日志？', text: '这是物理删除（全站唯一的物理删除例外），<span class="bad">此操作不可恢复</span>。建议先导出备份。', okText: '清空日志', danger: true,
      onOk: () => { DB.opLogs.length = 0; toast('日志已清空（物理删除）', 'good'); renderLogs(); }
    });
    $$('#view [data-log]').forEach(tr => tr.onclick = () => {
      const l = list[+tr.dataset.log];
      const m = openModal('日志详情',
        '<div class="rpt-stats">' +
        '<div class="stat-cell"><span class="muted small">用户</span><b>' + esc(l.user) + '</b></div>' +
        '<div class="stat-cell"><span class="muted small">操作</span><b>' + esc(l.action) + '</b></div>' +
        '<div class="stat-cell"><span class="muted small">IP</span><b class="mono">' + esc(l.ip) + '</b></div>' +
        '<div class="stat-cell"><span class="muted small">时间</span><b>' + DB.fmtDT(l.t) + '</b></div></div>' +
        '<div class="analysis-box mt12"><div class="lb">目标</div>' + esc(l.target) + '</div>' +
        '<div class="analysis-box mt8"><div class="lb">详情</div>' + esc(l.detail) + '</div>');
      m.foot.innerHTML = '<button class="btn primary" id="lg-close">关闭</button>';
      $('#lg-close', m.mask).onclick = m.close;
    });
  }

  /* ================= 系统设置（10.16） ================= */
  function renderSettings() {
    const s = DB.settings;
    $('#view').innerHTML =
      '<div class="card" style="max-width:640px"><h3>基本信息设置</h3>' +
      '<div class="field"><label>平台名称（必填，显示在浏览器标题与 Logo 旁）</label><input type="text" id="st-name" value="' + esc(s.platformName) + '"></div>' +
      '<div class="field"><label>平台描述</label><textarea id="st-desc">' + esc(s.platformDesc) + '</textarea></div>' +
      '<div class="field-grid">' +
      '<div class="field"><label>Logo（建议 256×256）</label><input type="file" id="st-logo" accept="image/*"><div id="st-logo-prev" class="mt8"></div></div>' +
      '<div class="field"><label>默认头像（用户未设置头像时显示）</label><input type="file" id="st-avatar" accept="image/*"><div id="st-avatar-prev" class="mt8"></div></div></div>' +
      '<div class="row mt16"><button class="btn" id="st-reset">重置（恢复默认值）</button><button class="btn primary" id="st-save">保存设置</button></div></div>';
    const bindImg = (inputId, prevId, key) => {
      $(inputId).onchange = e => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => { $(prevId).innerHTML = '<img src="' + reader.result + '" style="width:64px;height:64px;border-radius:10px;object-fit:cover">'; $(prevId).dataset.src = reader.result; };
        reader.readAsDataURL(f);
      };
    };
    bindImg('#st-logo', '#st-logo-prev', 'logo');
    bindImg('#st-avatar', '#st-avatar-prev', 'defaultAvatar');
    $('#st-save').onclick = () => {
      const name = $('#st-name').value.trim();
      if (!name) { toast('平台名称不能为空', 'bad'); return; }
      s.platformName = name;
      s.platformDesc = $('#st-desc').value.trim();
      const lp = $('#st-logo-prev').dataset.src; if (lp) s.logo = lp;
      const ap = $('#st-avatar-prev').dataset.src; if (ap) s.defaultAvatar = ap;
      DB.addLog({ user: ME.user.username, action: '修改系统设置', target: '基本信息', detail: '平台名称：' + name });
      $('.brand-name').textContent = name;
      toast('设置已保存', 'good');
    };
    $('#st-reset').onclick = () => confirmDialog({
      title: '恢复默认值？', text: '将恢复平台名称、描述、Logo 与默认头像的默认值。', okText: '重置', danger: true,
      onOk: () => {
        s.platformName = '轻悦智学平台'; s.platformDesc = '机构自用学员平台：看路线 · 刷题 · AI 模拟面试'; s.logo = ''; s.defaultAvatar = '';
        $('.brand-name').textContent = s.platformName;
        toast('已恢复默认值'); renderSettings();
      }
    });
  }

  /* ---------------- 启动 ---------------- */
  const PAGES = {
    dashboard: renderDashboard, subject: renderSubject, courses: renderCourses, routes: renderRoutes,
    qbank: renderQbank, ibank: renderIbank, kptree: renderKptree, templates: renderTemplates,
    dims: renderDims, students: renderStudents, ausers: renderAusers, roles: renderRoles, logs: renderLogs, settings: renderSettings
  };
  renderLogin();
})();
