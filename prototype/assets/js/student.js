/* 轻悦智学平台 —— 学员端原型逻辑（第 34 轮合并反转版，桌面布局，纯前端模拟） */
(function () {
  'use strict';
  const DB = window.DB;
  const esc = DB.esc;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------------- 图标 ---------------- */
  const P = {
    home: '<path d="M4 11.2 12 4.5l8 6.7"/><path d="M6 10v9.5h4.6v-5h2.8v5H18V10"/>',
    route: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
    quiz: '<path d="M5 19h3L19.5 7.5a2.1 2.1 0 0 0-3-3L5 16v3Z"/><path d="M13.5 6.5 17 10"/>',
    chat: '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9.5h8M8 12.5h5"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1-3.6 3.8-5.4 7-5.4S18 16.4 19 20"/>',
    back: '<path d="M14.5 5 8 12l6.5 7"/>',
    right: '<path d="M9.5 5 16 12l-6.5 7"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>',
    warn: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17.2v.4"/>',
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>',
    send: '<path d="M4 12 20 4l-4.5 16-4-6.5L4 12Z"/>',
    doc: '<path d="M7 3.5h7L18.5 8v12.5H7z"/><path d="M14 3.5V8h4.5"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    edit: '<path d="M5 19h3L19.5 7.5a2.1 2.1 0 0 0-3-3L5 16v3Z"/>',
    book: '<path d="M5 4.5h6.5a2.5 2.5 0 0 1 0 14H5Z"/><path d="M19 4.5h-6.5"/>',
    logout: '<path d="M14 8V5.5h-8.5v13H14V16"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
    refresh: '<path d="M5 12a7 7 0 0 1 12.5-4.3M19 12a7 7 0 0 1-12.5 4.3"/><path d="M17.5 3.5v4.2h-4.2M6.5 20.5v-4.2h4.2"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3"/>',
    volume: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
    volumeOff: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z"/><path d="M16 9.5 21 14.5M21 9.5 16 14.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    bolt: '<path d="M13 3 5 13.5h5L11 21l8-10.5h-5L13 3Z"/>',
    trophy: '<path d="M7 4.5h10v4a5 5 0 0 1-10 0v-4Z"/><path d="M7 5.5H4.5v1.5A3 3 0 0 0 7.5 10M17 5.5h2.5v1.5a3 3 0 0 1-3 3M12 13.5V17M8.5 20h7M10 17h4"/>'
  };
  const ic = (name, size) => '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + P[name] + '</svg>';

  /* ---------------- Toast / Modal ---------------- */
  let toastTimer = null;
  function toast(msg, type) {
    /* 右上角单例：新 toast 顶掉旧的（云枢式） */
    const root = $('#toast-root');
    root.innerHTML = '';
    if (toastTimer) clearTimeout(toastTimer);
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    root.appendChild(el);
    toastTimer = setTimeout(() => { el.remove(); toastTimer = null; }, 2600);
  }
  function openModal(html, opts) {
    opts = opts || {};
    const root = $('#modal-root');
    root.innerHTML = '<div class="mask"></div>' + (opts.center
      ? '<div class="sheet center-sheet">' + html + '</div>'
      : '<div class="sheet"><button class="sheet-close" data-x="close">&times;</button>' + html + '</div>');
    root.classList.add('show');
    $('.mask', root).onclick = () => closeModal();
    const c = $('[data-x=close]', root);
    if (c) c.onclick = () => closeModal();
    return opts.center ? $('.center-sheet', root) : $('.sheet', root);
  }
  function closeModal() { const root = $('#modal-root'); root.classList.remove('show'); root.innerHTML = ''; }
  function confirmDialog(o) {
    const sheet = openModal(
      '<div class="sheet-title">' + o.title + '</div><p class="muted small" style="margin-top:6px">' + o.text + '</p>' +
      '<div class="sheet-actions"><button class="btn" data-x="c">取消</button><button class="btn ' + (o.danger ? 'danger-solid' : 'primary') + '" data-x="ok">' + (o.okText || '确定') + '</button></div>',
      { center: true });
    $('[data-x=c]', sheet).onclick = closeModal;
    $('[data-x=ok]', sheet).onclick = () => { closeModal(); o.onOk && o.onOk(); };
  }

  /* ---------------- 认证 ---------------- */
  const AUTH = { ok: false, guest: false, user: null };
  const LS = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
    del: k => localStorage.removeItem(k)
  };
  const THIRD_PARTIES = [{ key: 'wx', name: '微信' }, { key: 'qq', name: 'QQ' }, { key: 'gh', name: 'GitHub' }];

  /* 第三方登录绑定规则（结论 115）：首绑 → 绑定已有手机号账号或注册新账号 */
  function thirdPartyModal(party, afterLogin) {
    const sheet = openModal(
      '<div class="sheet-title">' + party.name + ' 授权（模拟）</div>' +
      '<p class="sheet-sub">原型环境不调用真实开放平台；模拟返回 openid：' + DB.uid('op_') + '</p>' +
      '<div class="note info">该 ' + party.name + ' 身份尚未绑定任何账号。请选择：绑定已有手机号账号，或以第三方身份注册新账号（注册仍须填写手机号并验证）。</div>' +
      '<div id="tp-bind" style="display:none;margin-top:12px">' +
      '<div class="field"><label>要绑定的手机号</label><input type="tel" id="tp-phone" maxlength="11" value="' + (AUTH.user ? esc(AUTH.user.phone) : '') + '"></div>' +
      '<div class="field"><label>验证码</label><div class="input-wrap"><input type="tel" id="tp-code" maxlength="6" placeholder="6 位验证码"><button class="suffix-btn" id="tp-send">获取验证码</button></div></div>' +
      '<button class="btn primary block" id="tp-bind-ok">确认绑定并登录</button></div>' +
      '<div class="sheet-actions" id="tp-choices"><button class="btn" id="tp-reg">注册新账号</button><button class="btn primary" id="tp-bindold">绑定已有账号</button></div>');
    $('#tp-reg', sheet).onclick = () => { closeModal(); go('/register'); };
    $('#tp-bindold', sheet).onclick = () => {
      $('#tp-choices', sheet).style.display = 'none';
      $('#tp-bind', sheet).style.display = 'block';
      const phoneInput = $('#tp-phone', sheet);
      if (phoneInput && !phoneInput.value) phoneInput.value = '';
      bindSend($('#tp-send', sheet), () => $('#tp-phone', sheet).value, 60);
    };
    const ok = $('#tp-bind-ok', sheet);
    if (ok) ok.onclick = () => {
      const phone = $('#tp-phone', sheet).value.trim();
      if (!/^1[3-9]\d{9}$/.test(phone)) { toast('手机号格式不正确', 'bad'); return; }
      if (!/^\d{6}$/.test($('#tp-code', sheet).value)) { toast('验证码错误或已失效（20002）', 'bad'); return; }
      DB.student.bindings[party.key] = DB.uid('op_');
      closeModal();
      toast('绑定成功，已通过 ' + party.name + ' 免密登录', 'good');
      afterLogin && afterLogin();
    };
  }
  function bindSend(btn, getPhone, sec) {
    let left = 0;
    btn.onclick = () => {
      if (left > 0) return;
      const phone = (getPhone() || '').trim();
      if (!/^1[3-9]\d{9}$/.test(phone)) { toast('请先输入正确的手机号', 'bad'); return; }
      left = sec;
      toast('验证码已发送（演示环境不会真实发送）');
      btn.disabled = true;
      const tick = setInterval(() => {
        left--;
        btn.textContent = left > 0 ? left + 's 后重发' : '获取验证码';
        if (left <= 0) { clearInterval(tick); btn.disabled = false; }
      }, 1000);
    };
  }

  /* ---------------- 路由 ---------------- */
  const GUARDED = ['/practice', '/wrongbook', '/drill', '/interview', '/session', '/generating', '/report', '/records', '/profile', '/study'];
  const AUTH_PATHS = ['/login', '/register', '/forgot'];
  const TABS = [
    { path: '/home', name: '首页', icon: 'home' },
    { path: '/route', name: '学习路线', icon: 'route' },
    { path: '/quiz', name: '题库', icon: 'quiz' },
    { path: '/interview', name: 'AI 面试', icon: 'chat' },
    { path: '/profile', name: '我的', icon: 'user' }
  ];
  let timers = [];
  function clearTimers() { timers.forEach(t => clearInterval(t)); timers = []; }

  function parseHash() {
    const h = (location.hash || '#/home').replace(/^#/, '');
    const [path, qs] = h.split('?');
    const params = {};
    if (qs) qs.split('&').forEach(p => { const [k, v] = p.split('='); params[k] = decodeURIComponent(v || ''); });
    return { path: path || '/home', params };
  }
  function go(path) { location.hash = path; }

  function renderSidebar(activePath) {
    const bar = $('#sidebar');
    if (!AUTH.ok && !AUTH.guest) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    const u = AUTH.user || { nickname: '游客' };
    bar.innerHTML =
      '<div class="brand"><span class="logo">轻</span>' + esc(DB.settings.platformName) + '</div>' +
      '<nav class="s-nav">' + TABS.map(t => {
        const on = activePath === t.path || (t.path === '/quiz' && (activePath.startsWith('/stage') || activePath.startsWith('/practice'))) || (t.path === '/route' && activePath.startsWith('/route')) || (t.path === '/interview' && (activePath.startsWith('/session') || activePath === '/report' || activePath === '/generating'));
        return '<button class="' + (on ? 'active' : '') + '" data-nav="' + t.path + '">' + ic(t.icon, 19) + '<span>' + t.name + '</span></button>';
      }).join('') + '</nav>' +
      '<div class="s-user"><b>' + esc(u.nickname) + '</b>' +
      '<span class="muted small">' + (AUTH.guest ? '游客模式' : DB.maskPhone(u.phone)) + '</span>' +
      (AUTH.ok ? '<button class="btn tiny" data-act="logout">退出登录</button>' : '<button class="btn tiny" data-nav="/login">登录 / 注册</button>') + '</div>';
    const lo = $('[data-act=logout]', bar);
    if (lo) lo.onclick = () => confirmDialog({ title: '退出登录？', text: '退出后需要重新登录；进行中的面试与练习进度保存在本机。', okText: '退出', danger: true, onOk: doLogout });
  }

  function renderTopbar(o) {
    const tb = $('#topbar');
    if (!o) { tb.style.display = 'none'; return; }
    tb.style.display = 'flex';
    $('#tb-left').innerHTML = o.back ? '<button class="tb-back" data-nav="' + o.back + '">' + ic('back', 18) + '返回</button>' : '';
    $('#tb-title').innerHTML = o.title || '';
    $('#tb-right').innerHTML = o.right || '';
  }

  function navigate() {
    clearTimers();
    closeModal();
    const sp = $('#session-page');
    if (sp) sp.remove();
    const { path, params } = parseHash();
    const publicOk = !AUTH.ok && !AUTH.guest;
    if (publicOk && !AUTH_PATHS.includes(path)) { go('/login'); return; }
    if (AUTH.guest && GUARDED.includes(path)) { toast('该功能需要登录后使用', 'bad'); go('/login'); return; }
    const fn = ROUTES[path];
    if (!fn) { go('/home'); return; }
    fn(params);
    if (path !== '/session') {
      const isAuth = AUTH_PATHS.includes(path);
      document.body.classList.toggle('auth-mode', isAuth && !AUTH.ok && !AUTH.guest);
      $('#sidebar').style.display = isAuth ? 'none' : 'flex';
      $('#page').classList.toggle('auth-center', isAuth);
      if (!isAuth) renderSidebar(path);
    }
    window.scrollTo(0, 0);
  }

  /* ---------------- 登录 / 注册 / 找回 ---------------- */
  const loginTry = { count: 0 };
  function authBrandHTML(sub, feats, steps) {
    return '<div class="auth-brand"><div class="ab-glow"></div>' +
      '<div class="ab-logo">' + ic('book', 34) + '</div>' +
      '<div class="ab-name">' + esc(DB.settings.platformName) + '</div>' +
      '<div class="ab-sub">' + sub + '</div>' +
      (steps
        ? '<ol class="ab-steps">' + steps.map((s, i) => '<li><span class="n">' + (i + 1) + '</span>' + esc(s) + '</li>').join('') + '</ol>'
        : '<ul class="ab-feats">' + feats.map(f => '<li>' + ic(f.ic, 16) + '<span>' + esc(f.text) + '</span></li>').join('') + '</ul>') +
      '</div>';
  }
  function renderLogin() {
    renderTopbar(null);
    $('#page').innerHTML =
      '<div class="auth-split">' +
      authBrandHTML('看路线 · 刷题 · AI 模拟面试', [
        { ic: 'quiz', text: '四题型刷题 · 即时判分 · 错题自动归集' },
        { ic: 'chat', text: '逐题对话 AI 模拟面试 · 六维能力报告' },
        { ic: 'route', text: '9 大学科方向 · 真实 B 站课程路线' },
        { ic: 'target', text: '错题本与专项重练 · 弱项精准补强' }
      ]) +
      '<div class="auth-form-area"><div class="auth-form-box">' +
      '<div class="card login-card">' +
      '<div class="seg" id="login-seg"><button data-tab="pwd" class="active">账号密码登录</button><button data-tab="code">验证码登录</button></div>' +
      '<div id="login-body"></div>' +
      '<label class="agree"><input type="checkbox" class="checkbox" id="remember" checked><span>记住登录状态（2 小时内免登录）</span></label>' +
      '<button class="btn primary block big" id="btn-login" style="margin-top:10px">登 录</button>' +
      '<div class="row between mt12"><button class="tb-link" data-nav="/register">注册新账号</button><button class="tb-link" data-nav="/forgot">忘记密码</button></div>' +
      '<div class="tp-row"><span class="muted small">第三方登录</span><div class="tp-btns">' +
      THIRD_PARTIES.map(p => '<button class="btn tiny" data-tp="' + p.key + '">' + p.name + '</button>').join('') + '</div></div>' +
      '</div>' +
      '<button class="btn ghost block" data-nav="/home" id="btn-guest">先逛逛（游客可看结构，不可看题目）</button>' +
      '<p class="muted small center mt12">演示账号：13800008000 · 初始密码 123456（改密后请用新密码）· 验证码任意 6 位</p>' +
      '</div></div></div>';
    let mode = 'pwd';
    const savedPwd = LS.get('qy_pwd') || '123456';
    /* 全角字符转半角并去首尾空格：避免中文输入法/复制粘贴导致的「密码正确却登录失败」 */
    const normInput = s => String(s || '').replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).trim();
    const body = $('#login-body');
    const bindEnter = () => {
      $$('#login-body input').forEach(el => el.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); $('#btn-login').click(); }
      }));
    };
    const draw = () => {
      if (mode === 'pwd') {
        body.innerHTML =
          '<div class="field"><label>手机号 / 邮箱</label><input type="text" id="lg-phone" placeholder="手机号或邮箱（邮箱无验证通道，已知限制）"></div>' +
          '<div class="field"><label>密码</label><input type="password" id="lg-pwd" placeholder="请输入密码"></div>';
      } else {
        body.innerHTML =
          '<div class="field"><label>手机号</label><input type="tel" id="lg-phone" maxlength="11" placeholder="请输入手机号"></div>' +
          '<div class="field"><label>验证码</label><div class="input-wrap"><input type="tel" id="lg-code" maxlength="6" placeholder="6 位验证码"><button class="suffix-btn" id="lg-send">获取验证码</button></div></div>';
        bindSend($('#lg-send'), () => $('#lg-phone').value, 60);
      }
      bindEnter();
    };
    draw();
    $$('#login-seg button').forEach(b => b.onclick = () => {
      mode = b.dataset.tab;
      $$('#login-seg button').forEach(x => x.classList.toggle('active', x === b));
      draw();
    });
    $('#btn-login').onclick = () => {
      const account = normInput($('#lg-phone').value);
      if (mode === 'pwd') {
        const pwd = normInput($('#lg-pwd').value);
        loginTry.count++;
        if ((account !== DB.student.phone && account !== DB.student.email) || pwd !== savedPwd) {
          if (loginTry.count >= 5) { toast('密码连续错误 5 次，账号已锁定 5 分钟（20004）', 'bad'); loginTry.count = 0; return; }
          toast('账号或密码错误（20003），还可尝试 ' + (5 - loginTry.count) + ' 次', 'bad'); return;
        }
      } else {
        if (!/^1[3-9]\d{9}$/.test(account)) { toast('手机号格式不正确', 'bad'); return; }
        if (!/^\d{6}$/.test($('#lg-code').value)) { toast('验证码错误或已失效（20002）', 'bad'); return; }
      }
      doLogin(false);
    };
    $$('[data-tp]').forEach(b => b.onclick = () => {
      const party = THIRD_PARTIES.find(p => p.key === b.dataset.tp);
      if (DB.student.bindings[party.key]) { doLogin(false); toast('已通过 ' + party.name + ' 免密登录（已绑定）', 'good'); return; }
      thirdPartyModal(party, () => doLogin(false));
    });
  }
  function doLogin(guest) {
    AUTH.ok = !guest; AUTH.guest = guest; AUTH.user = DB.student;
    loginTry.count = 0;
    if (!guest && !LS.get('qy_guide_done')) { showGuide(); }
    else go('/home');
    if (guest) go('/home');
  }

  function renderRegister() {
    renderTopbar({ title: '注册学员账号', back: '/login' });
    $('#page').innerHTML =
      '<div class="auth-split">' +
      authBrandHTML('创建你的学员账号', null, ['创建账号 · 手机号注册', '完善资料 · 选择技术方向', '开始训练 · 刷题与 AI 面试']) +
      '<div class="auth-form-area"><div class="auth-form-box">' +
      '<div class="card login-card">' +
      '<div class="field"><label>手机号</label><input type="tel" id="rg-phone" maxlength="11" placeholder="11 位手机号"><div class="err" id="e-phone">手机号格式不正确</div></div>' +
      '<div class="field"><label>验证码</label><div class="input-wrap"><input type="tel" id="rg-code" maxlength="6" placeholder="6 位验证码"><button class="suffix-btn" id="rg-send">获取验证码</button></div><div class="err" id="e-code">请输入 6 位验证码</div></div>' +
      '<div class="field"><label>设置密码（6–20 位）</label><input type="password" id="rg-pwd" placeholder="6–20 位"><div class="strength" id="rg-strength"><i></i><i></i><i></i><span id="rg-strength-t"></span></div><div class="err" id="e-pwd">密码长度需为 6–20 位</div></div>' +
      '<div class="field"><label>确认密码</label><input type="password" id="rg-pwd2" placeholder="再次输入密码"><div class="err" id="e-pwd2">两次输入的密码不一致</div></div>' +
      '<label class="agree"><input type="checkbox" class="checkbox" id="rg-agree"><span>我已阅读并同意<a data-doc="user">《用户协议》</a>和<a data-doc="privacy">《隐私政策》</a></span></label>' +
      '<div class="err" id="e-agree" style="color:var(--bad);font-size:12px;display:none;margin:-2px 0 8px 25px">必须勾选协议后才能提交</div>' +
      '<button class="btn primary block big" id="rg-submit">注 册</button>' +
      '</div>' +
      '<p class="muted small center mt12">注册成功后将引导你完善资料并选择技术方向。</p>' +
      '</div></div></div>';
    bindSend($('#rg-send'), () => $('#rg-phone').value, 60);
    $('#rg-pwd').oninput = e => {
      const v = e.target.value;
      let s = 0;
      if (v.length >= 6) s++;
      if (/[a-zA-Z]/.test(v) && /\d/.test(v)) s++;
      if (v.length >= 10 && /[^a-zA-Z0-9]/.test(v)) s++;
      $('#rg-strength').className = 'strength s' + s;
      $('#rg-strength-t').textContent = s === 0 ? '' : ['弱', '中', '强'][s - 1];
    };
    $('#rg-submit').onclick = () => {
      let ok = true;
      const mark = (id, bad) => { $(id).style.display = bad ? 'block' : 'none'; if (bad) ok = false; };
      mark('#e-phone', !/^1[3-9]\d{9}$/.test($('#rg-phone').value.trim()));
      mark('#e-code', !/^\d{6}$/.test($('#rg-code').value));
      mark('#e-pwd', $('#rg-pwd').value.length < 6 || $('#rg-pwd').value.length > 20);
      mark('#e-pwd2', $('#rg-pwd2').value !== $('#rg-pwd').value);
      const agree = $('#rg-agree').checked;
      $('#e-agree').style.display = agree ? 'none' : 'block';
      if (!agree) ok = false;
      if (!ok) { toast('请修正标红的错误（已一次返回全部错误）', 'bad'); return; }
      toast('注册成功，请登录；登录后可完善资料并选择技术方向', 'good');
      go('/login');
    };
  }

  function renderForgot() {
    renderTopbar({ title: '找回密码', back: '/login' });
    const state = { step: 1, phone: '' };
    const draw = () => {
      let inner = '';
      if (state.step === 1) {
        inner = '<div class="guide-steps"><i class="on"></i><i></i><i></i></div>' +
          '<div class="sheet-sub">第一步 · 验证手机</div>' +
          '<div class="field"><label>手机号</label><input type="tel" id="fw-phone" maxlength="11"></div>' +
          '<div class="field"><label>验证码</label><div class="input-wrap"><input type="tel" id="fw-code" maxlength="6"><button class="suffix-btn" id="fw-send">获取验证码</button></div></div>' +
          '<button class="btn primary block" id="fw-next">下一步</button>';
      } else if (state.step === 2) {
        inner = '<div class="guide-steps"><i class="on"></i><i class="on"></i><i></i></div>' +
          '<div class="sheet-sub">第二步 · 重置密码（手机号 ' + DB.maskPhone(state.phone) + '）</div>' +
          '<div class="field"><label>新密码（至少 6 位）</label><input type="password" id="fw-pwd"></div>' +
          '<div class="field"><label>确认新密码</label><input type="password" id="fw-pwd2"></div>' +
          '<button class="btn primary block" id="fw-done">完成</button>';
      } else {
        inner = '<div class="guide-steps"><i class="on"></i><i class="on"></i><i class="on"></i></div>' +
          '<div class="guide-body"><h4>密码已重置</h4><p>请使用新密码重新登录。后台超管重置密码作为兜底路径仍可用。</p></div>' +
          '<button class="btn primary block mt16" data-nav="/login">返回登录</button>';
      }
      $('#page').innerHTML =
        '<div class="auth-split">' +
        authBrandHTML('找回你的账号密码', null, ['验证手机 · 短信验证码确认身份', '重置密码 · 设置至少 6 位新密码', '完成 · 用新密码重新登录']) +
        '<div class="auth-form-area"><div class="auth-form-box"><div class="card login-card">' + inner + '</div></div></div></div>';
      if (state.step === 1) {
        bindSend($('#fw-send'), () => $('#fw-phone').value, 60);
        $('#fw-next').onclick = () => {
          const phone = $('#fw-phone').value.trim();
          if (!/^1[3-9]\d{9}$/.test(phone)) { toast('手机号格式不正确', 'bad'); return; }
          if (!/^\d{6}$/.test($('#fw-code').value)) { toast('验证码错误或已失效（20002）', 'bad'); return; }
          state.phone = phone; state.step = 2; draw();
        };
      } else if (state.step === 2) {
        $('#fw-done').onclick = () => {
          const p1 = $('#fw-pwd').value, p2 = $('#fw-pwd2').value;
          if (p1.length < 6) { toast('新密码至少 6 位', 'bad'); return; }
          if (p1 !== p2) { toast('两次输入的密码不一致', 'bad'); return; }
          state.step = 3; draw();
        };
      }
    };
    draw();
  }

  function showDoc(kind) {
    const isUser = kind === 'user';
    openModal(
      '<div class="sheet-title">' + (isUser ? '用户协议（示意）' : '隐私政策（示意）') + '</div>' +
      '<div class="doc-text">' +
      (isUser
        ? '<h4>1. 服务说明</h4><p>轻悦智学平台为机构自用学员平台，提供学习路线、刷题与 AI 模拟面试服务。</p><h4>2. 账号规范</h4><p>账号仅限本人使用；连续多次密码错误将临时锁定。</p><h4>3. 面试数据</h4><p>你发起的 AI 面试问答内容会被保存，供生成报告与机构老师跟进使用。</p>'
        : '<h4>1. 采集范围</h4><p>手机号、邮箱、性别、昵称、头像、练习与面试数据、第三方身份标识。</p><h4>2. 数据边界</h4><p>机构老师可查看全部学员的面试报告与作答内容；跳转 B 站的行为仅记录次数，不进任何统计指标。</p><h4>3. 删除</h4><p>账号删除由机构在后台执行；删除后手机号释放，明细数据保留用于群体统计但不再关联任何可访问身份。</p><h4>4. 手机号持有</h4><p>请确保注册手机号为本人持续持有。</p>') +
      '</div><button class="btn primary block mt12" data-x="close2">我知道了</button>');
    $('[data-x=close2]').onclick = closeModal;
  }

  /* ---------------- 首次三步引导 ---------------- */
  function showGuide() {
    let step = 1;
    const sheet = openModal('', {});
    const draw = () => {
      const xc = sheet.querySelector('.sheet-close');
      if (xc) xc.style.visibility = step === 3 ? 'hidden' : 'visible';
      let body = '';
      if (step === 1) {
        body = '<div class="guide-body"><div class="big-ic">' + ic('route', 30) + '</div><h4>第 1 步 · 选择你的技术方向</h4><p>方向决定了学习路线、刷题范围与面试模板</p>' +
          '<div class="guide-kp-card">' + esc(DB.subOf(DB.student.rememberedSub).icon + ' ' + DB.subOf(DB.student.rememberedSub).name) + '</div>' +
          '<p class="muted small mt8">平台预置 9 个学科，一期内容以 Java 后端为主，你的选择会被记住</p></div>' +
          '<button class="btn primary block mt16" id="g-next">就选它，下一步</button>';
      } else if (step === 2) {
        body = '<div class="guide-body"><div class="big-ic">' + ic('quiz', 30) + '</div><h4>第 2 步 · 开始刷题</h4><p>按阶段顺序或随机练习，每题即时判分，错题自动进入错题本</p></div>' +
          '<button class="btn primary block mt16" id="g-quiz">去刷题</button>' +
          '<button class="btn ghost block mt8" id="g-skip2">稍后再说</button>';
      } else {
        body = '<div class="guide-body"><div class="big-ic">' + ic('chat', 30) + '</div><h4>第 3 步 · 用 AI 面试检验自己</h4><p>逐题对话式模拟面试，支持语音作答与播报，结束后生成维度报告</p><p class="muted small mt8">每日 5 次，单题 5 分钟，题量自选</p></div>' +
          '<button class="btn primary block mt16" id="g-iv">去 AI 面试</button>' +
          '<button class="btn ghost block mt8" id="g-skip3">以后再说</button>';
      }
      sheet.innerHTML = '<div class="guide-steps">' + [1, 2, 3].map(i => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div>' + body;
      const finish = target => { LS.set('qy_guide_done', true); closeModal(); if (target) go(target); };
      const n = $('#g-next', sheet); if (n) n.onclick = () => { step = 2; draw(); };
      const q = $('#g-quiz', sheet); if (q) q.onclick = () => finish('/quiz');
      const s2 = $('#g-skip2', sheet); if (s2) s2.onclick = () => { step = 3; draw(); };
      const iv = $('#g-iv', sheet); if (iv) iv.onclick = () => finish('/interview');
      const s3 = $('#g-skip3', sheet); if (s3) s3.onclick = () => finish('/home');
      const x = $('.sheet-close', sheet); if (x) x.onclick = () => { LS.set('qy_guide_done', true); closeModal(); };
    };
    draw();
  }

  /* ================= 首页（3.9 照云枢恢复） ================= */
  function countUp() {
    $$('[data-count]').forEach(el => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const t0 = performance.now();
      const tick = now => {
        const p = Math.min(1, (now - t0) / 900);
        const v = Math.round(target * (1 - Math.pow(1 - p, 3)) * 10) / 10;
        el.textContent = v + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  function renderHome() {
    renderTopbar(null);
    const ivCount = DB.interviewRecords.filter(r => r.reportReady).length;
    const streak = DB.streakDays();
    const acc = DB.accuracyOf('s1');
    const today = DB.last7Days().slice(-1)[0];
    const savedPr = LS.get('qy_practice');
    $('#page').innerHTML =
      '<div class="hero">' +
      '<h1>' + esc(DB.settings.platformName) + '</h1>' +
      '<div class="h-sub">' + esc(DB.settings.platformDesc) + '</div>' +
      '<div class="h-btns"><button class="btn light" data-nav="/quiz">海量题库</button><button class="btn light" data-nav="/interview">开始 AI 面试</button></div>' +
      '<div class="h-stats">' +
      '<div><b data-count="' + DB.interviewQuestions.length + '">0</b><span>精选面试题</span></div>' +
      '<div><b data-count="' + DB.students.length + '">0</b><span>注册学员</span></div>' +
      '<div><b data-count="' + ivCount + '">0</b><span>AI 面试次数</span></div>' +
      '<div><b data-count="98" data-suffix="%">0</b><span>好评率（占位）</span></div>' +
      '</div></div>' +
      '<h3 class="sec-title">快速开始</h3>' +
      '<div class="quick-grid4">' +
      '<button class="quick-card" id="qk-random"><span class="ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('bolt', 20) + '</span><div class="t">随机练习 10 题</div><div class="d">打乱顺序 · 即时判分</div></button>' +
      '<button class="quick-card" data-nav="/interview"><span class="ic" style="background:#f3e8ff;color:#9333ea">' + ic('chat', 20) + '</span><div class="t">开始 AI 面试</div><div class="d">逐题对话 · 维度报告</div></button>' +
      '<button class="quick-card" id="qk-resume"><span class="ic" style="background:#fff3e0;color:var(--mid)">' + ic('play', 20) + '</span><div class="t">' + (savedPr ? '继续上次练习' : '继续上次学习') + '</div><div class="d">' + (savedPr ? '已完成 ' + Object.keys(savedPr.results).length + '/' + savedPr.pool.length + ' 题' : '本地存档续做') + '</div></button>' +
      '<button class="quick-card" data-nav="/route"><span class="ic" style="background:#e7f7ec;color:var(--good)">' + ic('route', 20) + '</span><div class="t">规划学习路线</div><div class="d">学科 → 路线 → 课程</div></button>' +
      '</div>' +
      '<h3 class="sec-title">核心功能</h3>' +
      '<div class="quick-grid4">' +
      '<button class="quick-card" data-nav="/quiz"><span class="ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('quiz', 20) + '</span><div class="t">海量题库</div><div class="d">四种题型 · 顺序 / 随机</div></button>' +
      '<button class="quick-card" data-nav="/interview"><span class="ic" style="background:#f3e8ff;color:#9333ea">' + ic('chat', 20) + '</span><div class="t">AI 模拟面试</div><div class="d">语音作答 · 实时评分</div></button>' +
      '<button class="quick-card" data-nav="/quiz"><span class="ic" style="background:#fff3e0;color:var(--mid)">' + ic('edit', 20) + '</span><div class="t">刷题练习</div><div class="d">错题归集 · 专项重练</div></button>' +
      '<button class="quick-card" data-nav="/route"><span class="ic" style="background:#e7f7ec;color:var(--good)">' + ic('route', 20) + '</span><div class="t">学习路线</div><div class="d">跳转 B 站 · 已学勾选</div></button>' +
      '</div>' +
      '<div class="home-two">' +
      '<div class="card"><h3>学习统计</h3><div class="ov-grid" style="grid-template-columns:1fr 1fr 1fr">' +
      '<div><b>' + streak + '</b><span>连续学习天数</span></div>' +
      '<div><b>' + (acc == null ? '--' : acc + '%') + '</b><span>练习正确率</span></div>' +
      '<div><b>' + DB.practiceRecords.length + '</b><span>总练习数</span></div></div>' +
      '<button class="btn tiny" data-nav="/study" style="margin-top:10px">查看全部</button></div>' +
      '<div class="card"><h3>近 7 天练习</h3><div class="chart7">' + DB.last7Days().map(d =>
        '<div class="col' + (d.today ? ' today' : '') + '"><span class="v">' + (d.count || '') + '</span><div class="bar" style="height:' + Math.round(d.count / Math.max(1, Math.max(...DB.last7Days().map(x => x.count))) * 72 + 3) + 'px"></div><span class="v">' + d.label + '</span></div>').join('') + '</div>' +
      '<div class="muted small mt8">今日已刷 ' + today.count + ' 题</div></div>' +
      '</div>' +
      '<h3 class="sec-title">热门阶段</h3>' +
      '<div class="stage-hot">' +
      DB.stagesOf('sub1').map(s => '<button class="hot-card" data-nav="/stage?id=' + s.id + '"><div class="t">' + esc(s.name) + '</div><div class="d"><span class="tag primary">' + DB.publishedQuestionsOfStage(s.id).length + ' 道已上架题目</span><span class="muted">点击进入练习</span></div><span class="go-ic">' + ic('right', 16) + '</span></button>').join('') +
      '</div>' +
      '<div class="card iv-intro"><div class="iv-intro-l"><h3>AI 模拟面试</h3>' +
      '<ul class="sell-list"><li>' + ic('check', 14) + '智能出题：按维度权重抽题，不足 AI 补生成</li><li>' + ic('check', 14) + '实时评分：逐题 0–10 分，支持语音作答</li><li>' + ic('check', 14) + '面试报告：六维雷达 + 逐题点评</li><li>' + ic('check', 14) + '海量知识：弱项直通专项重练</li></ul>' +
      '<button class="btn primary" data-nav="/interview">立即体验</button></div>' +
      '<div class="iv-demo"><div class="demo-b ai">你好，我是 AI 面试官。请介绍一下你最有参与感的项目。</div><div class="demo-b me">我负责订单模块，最大的困难是超卖问题……</div><div class="demo-b ai">回答不错。追问一下：如果让你重构它，你会优先改哪一块？</div></div></div>' +
      '<footer class="site-footer">' +
      '<div class="f-col"><b>产品</b><a data-nav="/route">学习路线</a><a data-nav="/quiz">题库</a><a data-nav="/interview">AI 面试</a></div>' +
      '<div class="f-col"><b>支持</b><a data-ph>帮助中心</a><a data-ph>意见反馈</a><a data-ph>联系我们</a></div>' +
      '<div class="f-col"><b>关于</b><a data-ph>关于我们</a><a data-doc="user">用户协议</a><a data-doc="privacy">隐私政策</a></div>' +
      '<div class="f-copy">© 2026 ' + esc(DB.settings.platformName) + ' · 机构自用学员平台 · <a href="../admin/index.html" target="_blank">管理后台</a></div>' +
      '</footer>';
    countUp();
    $('#qk-random').onclick = () => {
      const pool = DB.shuffle(DB.questions.filter(q => q.state === 'published' && DB.stageOf(q.stageId).subId === 'sub1').map(q => q.id)).slice(0, 10);
      startPractice({ kind: 'stage', key: 'random', title: '随机练习', pool, order: 'random' });
      go('/practice');
    };
    $('#qk-resume').onclick = () => {
      if (savedPr) go('/practice?resume=1');
      else { toast('没有进行中的练习，先去题库选一个阶段吧'); go('/quiz'); }
    };
    $$('[data-ph]').forEach(a => a.onclick = () => toast('占位链接（本期不开发对应页面，照云枢）'));
  }

  /* ================= 学习路线（学科 → 路线 → 课程，结论 109） ================= */
  let routeSub = 'sub1';
  function subjectNavHTML(active) {
    return '<nav class="sub-nav">' + DB.subjects.filter(s => s.enabled).map(s =>
      '<button class="' + (s.id === active ? 'on' : '') + '" data-sub="' + s.id + '"><span class="s-ic">' + s.icon + '</span><span class="grow">' + esc(s.name) + '</span></button>').join('') + '</nav>';
  }
  function bindSubjectNav(onPick) {
    $$('#page [data-sub]').forEach(b => b.onclick = () => onPick(b.dataset.sub));
  }
  function renderRoute(params) {
    if (params && params.id) { renderRouteDetail(params); return; }
    if (params && params.sub) routeSub = params.sub;
    renderTopbar({ title: '学习路线' });
    const cur = DB.subOf(routeSub);
    const main =
      '<div class="card route-head"><div class="route-icon">' + cur.icon + '</div>' +
      '<div class="grow"><b>' + esc(cur.name) + '</b><div class="muted small mt8">' + esc(cur.desc) + '</div></div>' +
      '<span class="tag primary">' + DB.routesOf(routeSub).length + ' 条路线</span></div>' +
      '<p class="muted small" style="margin:2px 2px 14px">已学按「路线-课程引用」计：同一门课被两条路线各引用时各计一次。</p>' +
      (DB.routesOf(routeSub).length ? DB.routesOf(routeSub).map(r => {
        const refs = DB.routeRefsOf(r.id);
        const learnedN = AUTH.ok ? DB.learnedCountOfRoute(AUTH.user.id, r.id) : null;
        return '<div class="card route-item"><div class="row">' +
          '<div class="route-icon">' + r.icon + '</div>' +
          '<div class="grow"><div class="row"><b style="font-size:15.5px">' + esc(r.name) + '</b><span class="tag ' + (r.status ? 'good' : 'off') + '">' + (r.status ? '启用' : '禁用') + '</span></div>' +
          '<div class="muted small mt8">' + esc(r.desc) + '</div>' +
          '<div class="muted small mt8">适合学历：' + esc(r.edu) + ' · 共 ' + refs.length + ' 门课程 · 总时长 ' + totalDuration(refs) + '</div></div>' +
          '<div style="text-align:center">' +
          (learnedN == null ? '' : '<div class="fact" style="min-width:90px"><b>' + learnedN + '/' + refs.length + '</b><span>已学课程</span></div>') +
          '<button class="btn primary mt12" data-nav="/route?id=' + r.id + '&sub=' + routeSub + '">查看课程</button></div>' +
          '</div>' +
          '<div class="route-prev mt12">' + refs.slice(0, 4).map(ref => '<span class="tag">' + esc(DB.courseOf(ref.courseId).title) + '</span>').join('') + (refs.length > 4 ? '<span class="tag">…共 ' + refs.length + ' 门</span>' : '') + '</div></div>';
      }).join('') : '<div class="card center" style="padding:40px"><div class="muted">' + cur.icon + ' 该学科内容建设中，敬请期待</div></div>');
    $('#page').innerHTML = '<div class="sub-layout">' + subjectNavHTML(routeSub) + '<div class="sub-main">' + main + '</div></div>';
    bindSubjectNav(sub => { routeSub = sub; renderRoute({ sub }); });
  }
  function fmtViews(v) { return v == null ? '—' : v >= 10000 ? (v / 10000).toFixed(1) + '万' : String(v); }
  function fmtDuration(d) { const m = /^(\d+):(\d+)$/.exec(d || ''); return m ? (+m[1]) + ' 小时' + (+m[2] ? ' ' + (+m[2]) + ' 分' : '') : (d || '—'); }
  function totalDuration(refs) {
    let mins = 0;
    refs.forEach(ref => {
      const d = DB.courseOf(ref.courseId).duration || '';
      const m = /^(\d+):(\d+)$/.exec(d);
      if (m) mins += (+m[1]) * 60 + (+m[2]);
    });
    return mins >= 60 ? Math.floor(mins / 60) + ' 小时' + (mins % 60 ? ' ' + (mins % 60) + ' 分' : '') : mins + ' 分钟';
  }
  function renderRouteDetail(params) {
    const r = DB.routeOf(params.id);
    if (!r) { go('/route'); return; }
    routeSub = r.subId;
    renderTopbar({ title: esc(r.name), back: '/route?sub=' + r.subId });
    const refs = DB.routeRefsOf(r.id);
    const learnedN = AUTH.ok ? DB.learnedCountOfRoute(AUTH.user.id, r.id) : 0;
    const main =
      '<div class="card"><div class="row">' +
      '<div class="route-icon big">' + r.icon + '</div>' +
      '<div class="grow"><b style="font-size:17px">' + esc(r.name) + '</b>' +
      '<div class="muted small mt8">' + esc(DB.subOf(r.subId).name) + ' · 适合学历：' + esc(r.edu) + '</div>' +
      '<div class="muted small mt8">' + esc(r.desc) + '</div></div>' +
      (refs.length ? '<div class="fact"><b>' + learnedN + '/' + refs.length + '</b><span>已学课程</span></div>' : '') +
      '</div></div>' +
      '<div class="card"><h3>课程（' + refs.length + '）</h3>' +
      (refs.length ? refs.map(ref => {
        const c = DB.courseOf(ref.courseId);
        const isLearned = AUTH.ok && DB.learned.some(l => l.studentId === AUTH.user.id && l.routeId === r.id && l.courseId === c.id);
        const jumps = AUTH.ok ? DB.jumpLog.filter(j => j.studentId === AUTH.user.id && j.courseId === c.id).length : 0;
        return '<div class="course-row">' +
          '<span class="course-no">' + ref.order + '</span>' +
          '<div class="course-cover" style="background:linear-gradient(135deg,hsl(' + c.hue + ',70%,55%),hsl(' + (c.hue + 30) + ',70%,42%))">' + ic('play', 22) + '</div>' +
          '<div class="course-info"><div class="t">' + esc(c.title) + (c.broken ? '<span class="tag warn">该链接可能已失效</span>' : '') + '</div>' +
          '<div class="d">' + esc(c.intro) + '</div>' +
          '<div class="meta"><span class="bv-badge" data-bv="' + c.id + '">' + esc(DB.bvidOf(c.url)) + '</span>' +
          '<span>' + fmtDuration(c.duration) + '</span>' +
          '<span>播放 ' + fmtViews(c.views) + '</span>' +
          (jumps ? '<span>你点开过 ' + jumps + ' 次</span>' : '') + '</div></div>' +
          '<div class="course-learn">' +
          (AUTH.ok ? '<input type="checkbox" class="checkbox" data-learn="' + c.id + '" ' + (isLearned ? 'checked' : '') + '>' : '') +
          '<span>' + (AUTH.ok ? '已学' : '') + '</span></div>' +
          '<button class="btn tiny bilibili" data-jump="' + c.id + '">▶ 去B站学习</button>' +
          '</div>';
      }).join('') : '<p class="muted small">该路线暂未关联课程</p>') +
      '</div>';
    $('#page').innerHTML = '<div class="sub-layout">' + subjectNavHTML(r.subId) + '<div class="sub-main">' + main + '</div></div>';
    bindSubjectNav(sub => { routeSub = sub; renderRoute({ sub }); });
    $$('#page [data-learn]').forEach(cb => cb.onchange = () => {
      const courseId = cb.dataset.learn;
      const idx = DB.learned.findIndex(l => l.studentId === AUTH.user.id && l.routeId === r.id && l.courseId === courseId);
      if (cb.checked && idx < 0) DB.learned.push({ studentId: AUTH.user.id, routeId: r.id, courseId, at: Date.now() });
      if (!cb.checked && idx >= 0) DB.learned.splice(idx, 1);
      toast(cb.checked ? '已标记为已学（可随时取消，仅作计数）' : '已取消勾选，从计数中扣除');
    });
    $$('#page [data-jump]').forEach(btn => btn.onclick = () => {
      const c = DB.courseOf(btn.dataset.jump);
      const recordJump = () => {
        if (AUTH.ok) {
          const today = DB.dayKey(Date.now());
          const rows = DB.jumpLog.filter(j => j.studentId === AUTH.user.id && j.courseId === c.id && DB.dayKey(j.t) === today);
          DB.jumpLog.unshift({ studentId: AUTH.user.id, routeId: r.id, courseId: c.id, t: Date.now(), nth: rows.length + 1 });
          toast('已记录本次跳转流水（不进任何统计指标）');
        }
        window.open(c.url, '_blank', 'noopener');
      };
      if (c.broken) {
        openModal(
          '<div class="sheet-title">该链接可能已失效</div>' +
          '<p class="muted small">' + esc(c.title) + '</p>' +
          '<div class="note info">' + esc(c.url) + '</div>' +
          '<div class="note warn">后台已标记该链接可能失效，仍可尝试跳转。</div>' +
          '<div class="sheet-actions"><button class="btn" data-x="c">取消</button><button class="btn primary" id="jump-go">仍要跳转</button></div>');
        $('[data-x=c]').onclick = closeModal;
        $('#jump-go').onclick = () => { closeModal(); recordJump(); };
        return;
      }
      recordJump();
    });
    $$('#page [data-bv]').forEach(a => {
      a.onclick = e => {
        e.stopPropagation();
        const c = DB.courseOf(a.dataset.bv);
        window.open(c.url, '_blank', 'noopener');
      };
    });
  }

  /* ================= 题库中心（学科 → 阶段 → 题目） ================= */
  let quizSub = 'sub1';
  /* 课程核心知识点标签（题库页课程模块展示用） */
  const COURSE_KP = {
    co1: ['Java 语法', '面向对象', '常用 API', '集合入门', '算法训练'], co2: ['ArrayList', 'HashMap', 'ConcurrentHashMap', '源码剖析'],
    co9: ['分支策略', '常用命令', '团队协作', '版本回退'], co3: ['线程与锁', '线程池', 'JUC', '并发容器', 'CAS'],
    co4: ['内存区域', '垃圾回收', 'GC 调优', '常用参数'], co5: ['SQL 基础', '事务', '索引原理', '执行计划', '优化'],
    co6: ['数据结构', '持久化', '缓存三大问题', '分布式锁'], co7: ['IOC / AOP', '事务', 'SpringBoot', 'Vue3 联动'],
    co10: ['需求分析', '表结构设计', '接口实现', '上线流程'], co8: ['TCP/IP', 'HTTP', 'HTTPS', '面试考点'],
    co11: ['核心语法', '数据结构', '函数', '面向对象'], co12: ['AI 应用', '项目开发', '全流程', '实战'],
    co13: ['LangChain', 'Agent', 'RAG 入门', '链路编排'], co14: ['提示词工程', '向量检索', 'RAG 实战', 'LangChain'],
    co15: ['Tensor 操作', '自动求导', 'DataLoader', '训练三件套', 'GPU 加速'], co16: ['Self-Attention', '位置编码', 'Huggingface', 'LoRA 微调', '评测'],
    co17: ['节点与话题', '通信机制', '机器人开发', '仿真'], co18: ['模仿学习', '最优控制', '策略梯度', '机器人模拟'],
    co19: ['强化学习', 'reward 设计', '收敛与调参', '进阶'], co20: ['指针', '内存管理', '结构体', '文件操作', '嵌入式规范'],
    co21: ['GPIO / 定时器', '中断 NVIC', 'UART / I2C', '低功耗'], co22: ['测试理论', '用例设计', 'Web/App 手工测试', 'AI 测试提效'],
    co23: ['元素定位', '显式等待', '框架封装', '实战案例'], co24: ['fixture', '参数化', '插件', '项目实战'],
    co25: ['接口自动化', '断言体系', '框架进阶'], co26: ['操作系统', '网络基础', 'Shell 入门', '云底座'],
    co27: ['AI 运维', '企业实战', '上云部署', '监控'], co28: ['文生图原理', '采样器', '提示词结构', 'LoRA 用法'],
    co29: ['节点式工作流', 'ControlNet', '局部重绘', '批量出图'], co30: ['在线出图', '模型选型', '商业规范', '版权合规'],
    co31: ['剧本创作', '人物生成', '关键帧', '成片流程'], co32: ['剧本到画面', '电影级质感', '全流程'],
    co33: ['AI 动漫', '剪映落地', '成片技巧'],
    co34: ['vLLM', '推理加速', '模型量化', '本地部署'], co35: ['相机模型', '特征点', '位姿估计', '建图'],
    co36: ['任务调度', '队列与信号量', 'FreeRTOS', 'STM32 实战'], co37: ['镜像与容器', '自定义镜像', 'DockerCompose', '项目部署'],
    co38: ['Midjourney', '提示词参数', '商业变现', '插画海报'], co39: ['剪辑基础', '字幕特效', '转场运镜', '成片输出']
  };
  /* 配套练习题规划数（已规划的课程；未列出的显示「规划中」） */
  const COURSE_PLAN = { co15: 8, co16: 10, co14: 12, co28: 8, co29: 8, co30: 10, co1: 8, co2: 8, co9: 6, co3: 10, co4: 10, co5: 10, co6: 8, co7: 10, co10: 12, co8: 8 };
  /* 推荐实战项目（演示数据）：[名称, 难度1-5, 周期, 描述] */
  const PROJECTS = {
    sub1: [['SpringBoot 博客系统', 3, '2 周', '从建表到上线的完整 Web 项目，交付可访问部署'], ['秒杀系统设计与压测', 4, '2 周', '超卖防治方案 + 压测对比报告']],
    sub2: [['个人知识库问答助手', 3, '2 周', '用 RAG 搭建带引用来源的问答 Demo，交付可演示链接与技术文档'], ['智能体工作流编排', 4, '2 周', '用 Dify/LangChain 编排多步骤 Agent，交付工作流文件']],
    sub3: [['个人知识库问答助手', 3, '2 周', '用 RAG 搭建带引用来源的知识库问答 Demo，交付可演示链接 + 技术文档'], ['垂直领域小模型微调', 4, '3 周', 'LoRA 微调一个领域问答模型，交付评测对比报告']],
    sub4: [['ROS 导航小车仿真', 3, '2 周', '在 Gazebo 完成建图、导航与避障，交付录屏与参数包'], ['机械臂抓取实验', 4, '3 周', '视觉定位 + 运动规划完成抓取，交付成功率数据']],
    sub5: [['环境监测物联网节点', 2, '1 周', '低功耗采集 + 无线上报，交付功耗预算表'], ['平衡车 PID 调参', 3, '2 周', '直立控制与轨迹跟踪，交付调参记录']],
    sub6: [['开源项目自动化测试', 3, '2 周', 'Pytest + 接口自动化，交付接入 CI 的用例仓库'], ['AI 应用评测方案', 4, '2 周', '为一个 LLM 应用设计评测集与评分标准']],
    sub7: [['个人云服务器运维实践', 2, '1 周', '部署监控告警与备份演练，交付运维手册'], ['故障应急演练', 3, '1 周', '按 runbook 完成一次故障演练与复盘报告']],
    sub8: [['电商商品图 AI 生产线', 3, '1 周', '商品换背景/打光批量出图，交付 20 张成图 + 工作流文件'], ['个人 IP 形象设计', 2, '1 周', 'LoRA 训练专属风格，交付一套形象图 + 使用规范']],
    sub9: [['60 秒 AI 短剧', 2, '1 周', '从剧本到成片完整产出，发布并记录数据表现'], ['跨镜头角色一致性专题', 3, '2 周', '用参考图/LoRA 实现跨镜头一致的角色形象']]
  };
  function renderQuizHub() {
    if (parseHash().params.sub) quizSub = parseHash().params.sub;
    renderTopbar({ title: '题库' });
    const mas = DB.masteryOf();
    const sub = DB.subOf(quizSub);
    const stages = DB.stagesOf(quizSub);
    const courses = DB.coursesOf(quizSub);
    const routes = DB.routesOf(quizSub);
    const qCount = DB.questionsOfSubject(quizSub).length;
    const stagesHtml = stages.length ? stages.map(s => {
      const pub = DB.publishedQuestionsOfStage(s.id).length;
      const answered = DB.practiceRecords.filter(r => { const q = DB.questionOf(r.qid); return q && q.stageId === s.id; }).length;
      const planned = s.planned || 0;
      const isPlanned = planned > 0 && pub === 0;
      return '<div class="stage-card' + (isPlanned ? ' disabled' : '') + '"><div class="quiz-hub-row">' +
        '<div class="idx">' + s.order + '</div>' +
        '<div class="grow"><div class="qhr-title">' + esc(s.name) +
        (isPlanned ? '<span class="tag warn" style="margin-left:10px">录入中</span><span class="tag" style="margin-left:6px">规划 ' + planned + ' 题</span>' : '') + '</div>' +
        '<div class="qhr-sub">' + (isPlanned ? esc(s.planNote || '题目规划中') : '已上架 ' + pub + ' 题 · 累计作答 ' + answered + ' 次') + '</div></div>' +
        '<div class="qhr-btns">' +
        '<button class="btn" data-nav="/stage?id=' + s.id + '" ' + (isPlanned ? 'disabled' : '') + '>浏览题目</button>' +
        '<button class="btn primary" data-practice="' + s.id + '" ' + (pub ? '' : 'disabled') + '>' + (isPlanned ? '暂未开放' : '开始练习') + '</button>' +
        '</div></div></div>';
    }).join('') : '<div class="empty-note">' + sub.icon + ' 该学科的练习阶段与题目正在规划中，先通过下方课程预习。</div>';

    /* 📺 配套课程学习模块 */
    const coursesHtml = courses.length ? '<h3 class="sec-title">📺 配套课程学习</h3><div class="course-mini-grid">' +
      courses.map(c => {
        const kps = COURSE_KP[c.id] || [];
        return '<div class="course-mini">' +
          '<div class="cm-top"><div class="cm-cover" style="background:linear-gradient(135deg,hsl(' + c.hue + ',70%,55%),hsl(' + (c.hue + 30) + ',70%,42%))">' + ic('play', 20) + '</div>' +
          '<div class="cm-head"><div class="cm-title">' + esc(c.title) + '</div>' +
          '<div class="cm-meta"><span class="bv-badge" data-bv="' + c.id + '">' + esc(DB.bvidOf(c.url)) + '</span><span>' + fmtDuration(c.duration) + '</span>' + (c.views ? '<span>' + fmtViews(c.views) + ' 播放</span>' : '') + '</div></div></div>' +
          (kps.length ? '<div class="cm-kps">' + kps.map(k => '<span class="tag">' + esc(k) + '</span>').join('') + '</div>' : '') +
          '<div class="cm-plan">' + (COURSE_PLAN[c.id] ? '配套练习题 ' + COURSE_PLAN[c.id] + ' 题 · 四题型即时判分' : '配套练习题规划中，上架后开放') + '</div>' +
          '<button class="btn tiny bilibili" data-jump="' + c.id + '">▶ 去B站学习</button>' +
          '</div>';
      }).join('') + '</div>' +
      '<p class="muted small" style="margin:8px 2px 0">配套练习题由机构在后台题库录入，走「新增 → 待审核 → 上架」流程后对学员可见；上架前练习按钮置灰。</p>' : '';

    /* 🚀 推荐实战项目（横向滚动） */
    const projs = PROJECTS[quizSub] || [];
    const projHtml = projs.length ? '<h3 class="sec-title">🚀 推荐实战项目</h3><div class="proj-scroll">' +
      projs.map(p => '<div class="proj-card"><div class="row between"><b>' + esc(p[0]) + '</b><span class="tag primary">周期 ' + p[2] + '</span></div>' +
        '<div class="stars" title="难度 ' + p[1] + '/5">' + '★'.repeat(p[1]) + '<i>' + '★'.repeat(5 - p[1]) + '</i></div>' +
        '<div class="muted small mt8">' + esc(p[3]) + '</div></div>').join('') + '</div>' : '';

    /* 🗺️ 学习路线图（横向步骤条） */
    const mapHtml = routes.length ? '<h3 class="sec-title">🗺️ 学习路线图</h3>' + routes.map(r => {
      const refs = DB.routeRefsOf(r.id);
      const learnedSet = AUTH.ok ? new Set(DB.learned.filter(l => l.studentId === AUTH.user.id && l.routeId === r.id).map(l => l.courseId)) : new Set();
      return '<div class="card route-map"><div class="row between" style="margin-bottom:10px"><b>' + r.icon + ' ' + esc(r.name) + '</b>' +
        '<span class="muted small">共 ' + refs.length + ' 门 · 总时长 ' + totalDuration(refs) + '</span></div>' +
        '<div class="rm-steps">' + refs.map((ref, i) => {
          const c = DB.courseOf(ref.courseId);
          const done = learnedSet.has(c.id);
          return '<button class="rm-step' + (done ? ' done' : '') + '" data-nav="/route?id=' + r.id + '&sub=' + quizSub + '">' +
            '<span class="n">' + (done ? '✓' : i + 1) + '</span><span class="t">' + esc(c.title) + '</span><span class="d">' + fmtDuration(c.duration) + '</span></button>' +
            (i < refs.length - 1 ? '<span class="rm-arrow">→</span>' : '');
        }).join('') + '</div></div>';
    }).join('') : '';

    /* 🏆 本周榜单 | 📡 学科动态（双栏） */
    const board = DB.students.filter(s => DB.otherStudentMetrics[s.id])
      .map(s => Object.assign({ name: s.nickname }, DB.otherStudentMetrics[s.id]))
      .sort((a, b) => b.practiceDays - a.practiceDays).slice(0, 3);
    const medals = ['🥇', '🥈', '🥉'];
    const stageName = stages.length ? stages[0].name : sub.name;
    const courseName = courses.length ? courses[0].title : sub.name;
    const feed = [
      { who: '陈晨', act: '完成了「' + stageName + '」阶段练习', meta: '判对 8/10', t: '10 分钟前' },
      { who: '王同学', act: '学完了「' + courseName.slice(0, 16) + '…」', meta: '已标记已学', t: '1 小时前' },
      { who: '李跳跳', act: '向「' + stageName + '」发起专项重练', meta: '10 题', t: '昨天' }
    ];
    const boardHtml = '<h3 class="sec-title">🏆 本周榜单 · 📡 学科动态</h3><div class="lb-grid">' +
      '<div class="card lb-card"><h4>本周练习榜 <span class="tag">Top3</span></h4>' +
      (board.length ? board.map((b, i) => '<div class="lb-row"><span class="medal">' + medals[i] + '</span><span class="lb-name">' + esc(b.name) + '</span><span class="muted small">练习 ' + b.practiceDays + ' 天 · ' + b.accuracy + '% 正确率</span></div>').join('') : '<p class="muted small">暂无榜单数据</p>') +
      '</div>' +
      '<div class="card lb-card"><h4>学科动态 <span class="tag warn">演示数据</span></h4>' +
      feed.map(f => '<div class="feed-row"><span class="avatar-mini">' + f.who[0] + '</span><div class="grow"><b>' + esc(f.who) + '</b> <span class="small">' + esc(f.act) + '</span><div class="muted small">' + esc(f.meta) + '</div></div><span class="muted small feed-t">' + f.t + '</span></div>').join('') +
      '<p class="muted small" style="margin:6px 0 0">还没有同学在这个学科留下足迹？来当第一个 🏃</p>' +
      '</div></div>';

    const publishedSum = stages.reduce((a, x) => a + DB.publishedQuestionsOfStage(x.id).length, 0);
    const plannedTotal = stages.reduce((a, x) => a + (x.planned || 0), 0);
    const denom = plannedTotal || publishedSum;
    const pct = denom ? Math.round(publishedSum / denom * 100) : 100;
    const buildHtml = pct < 100
      ? '<div class="card build-card"><div class="row between" style="margin-bottom:8px"><span class="small">题库建设进度 <b>' + pct + '%</b> · ' + publishedSum + '/' + denom + ' 题</span><span class="muted small">配套题目陆续上架中</span></div>' +
        '<div class="quiz-bar" style="max-width:none;--sc:#7a5cff"><i style="width:' + pct + '%"></i></div></div>'
      : '';

    const main =
      '<div class="card route-head"><div class="route-icon">' + sub.icon + '</div>' +
      '<div class="grow"><b>' + esc(sub.name) + '</b><div class="muted small mt8">' + esc(sub.desc) + '</div></div>' +
      '<div class="facts" style="max-width:380px">' +
      '<button class="fact fact-btn" data-scroll="#sec-courses" title="查看配套课程"><b>' + courses.length + '</b><span>课程</span></button>' +
      '<button class="fact fact-btn" data-scroll="#sec-stages" title="查看阶段"><b>' + stages.length + '</b><span>阶段</span></button>' +
      '<button class="fact fact-btn" data-scroll="#sec-stages" title="查看建设进度"><b>' + publishedSum + '/' + denom + '</b><span>已上架题</span></button>' +
      '</div></div>' +
      buildHtml +
      '<p class="muted small" style="margin:2px 2px 14px">只有「已上架」的题目可被练习抽到；阶段是练习与统计的唯一作用域。</p>' +
      '<div id="sec-stages" class="stages-wrap">' + stagesHtml + '</div>' +
      '<div id="sec-courses">' + coursesHtml + '</div>' + projHtml + mapHtml + boardHtml +
      '<div class="card" style="margin-top:16px"><div class="wb-entry">' +
      '<div class="ic">' + ic('warn') + '</div>' +
      '<div class="grow"><b>错题本</b><div class="muted small mt8">待复习 ' + DB.wrongPending().length + ' 条 · 已掌握 ' + DB.wrongMastered().length + ' 条 · 掌握率 ' + (mas ? mas.rate + '%' : '--') + '</div></div>' +
      '<button class="btn" data-nav="/wrongbook">进入</button></div></div>' +
      '<div class="card"><div class="drill-entry">' +
      '<div class="ic">' + ic('target') + '</div>' +
      '<div class="grow"><b>专项重练</b><div class="muted small mt8">选一个知识点 · 按错题优先抽题 · 单次上限 ' + DB.DRILL_MAX + ' 题</div></div>' +
      '<button class="btn" data-nav="/drill">发起</button></div></div>' +
      '<div class="page-deco"></div>';
    $('#page').innerHTML = '<div class="sub-layout">' + subjectNavHTML(quizSub) + '<div class="sub-main">' + main + '</div></div>';
    bindSubjectNav(sub2 => { quizSub = sub2; renderQuizHub(); });
    $$('#page [data-practice]').forEach(b => b.onclick = () => openModeModal(b.dataset.practice));
    $$('#page [data-scroll]').forEach(b => b.onclick = () => {
      const el = document.querySelector(b.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $$('#page [data-bv]').forEach(a => a.onclick = e => {
      e.stopPropagation();
      window.open(DB.courseOf(a.dataset.bv).url, '_blank', 'noopener');
    });
    $$('#page [data-jump]').forEach(btn => btn.onclick = () => {
      const c = DB.courseOf(btn.dataset.jump);
      window.open(c.url, '_blank', 'noopener');
      toast('已在新标签页打开，学习进度请在「学习路线」页勾选');
    });
  }

  function renderStage(params) {
    const s = DB.stageOf(params.id);
    if (!s) { go('/quiz'); return; }
    const sub = DB.subOf(s.subId);
    renderTopbar({ title: esc(s.name), back: '/quiz?sub=' + s.subId });
    const qs = DB.questionsOfStage(s.id);
    const answered = DB.practiceRecords.filter(r => { const q = DB.questionOf(r.qid); return q && q.stageId === s.id; });
    const acc = answered.length ? Math.round(answered.filter(r => r.correct).length / answered.length * 1000) / 10 : null;
    const stWrong = DB.wrongItems().filter(w => { const q = DB.questionOf(w.qid); return q && q.stageId === s.id; });
    const stMas = stWrong.length ? Math.round(stWrong.filter(w => w.status === 'mastered').length / stWrong.length * 1000) / 10 : null;
    $('#page').innerHTML =
      '<div class="crumb-bar"><button class="tb-link" data-nav="/quiz?sub=' + s.subId + '">‹ 返回阶段列表</button>' +
      '<span class="crumb">' + sub.icon + ' ' + esc(sub.name) + '<i>/</i><b>' + esc(s.name) + '</b></span></div>' +
      '<div class="card"><div class="row between">' +
      '<div class="facts" style="flex:1">' +
      '<div class="fact"><b>' + (acc == null ? '--' : acc + '%') + '</b><span>练习正确率</span></div>' +
      '<div class="fact"><b>' + (stMas == null ? '--' : stMas + '%') + '</b><span>错题掌握率</span></div>' +
      '<div class="fact"><b>' + answered.length + '</b><span>累计作答</span></div>' +
      '<div class="fact"><b>' + DB.publishedQuestionsOfStage(s.id).length + '</b><span>已上架题目</span></div>' +
      '</div>' +
      '<button class="btn primary" data-open-practice="' + s.id + '" ' + (DB.publishedQuestionsOfStage(s.id).length ? '' : 'disabled') + '>开始练习</button>' +
      '</div>' +
      '<div class="facts-note">练习正确率含重复练习，不等于一次通过率；只有已上架的题目可被抽到。</div></div>' +
      '<div class="card"><h3>题目浏览（' + qs.length + '）</h3>' +
      (qs.length ? qs.map((q, i) =>
        '<div class="q-card"><div class="row between"><span class="stem"><span class="q-no">' + (i + 1) + '</span>' + esc(q.stem) + '</span>' +
        '<span class="tag ' + DB.stateClass(q.state) + '">' + DB.Q_STATES[q.state] + '</span></div>' +
        '<div class="wb-meta"><span class="tag primary">' + DB.TYPES[q.type] + '</span>' +
        '<span class="tag ' + DB.diffClass(q.diff) + '">' + DB.DIFFS[q.diff] + '</span>' +
        q.kpIds.map(k => '<span class="tag">' + esc(DB.kpName(k)) + '</span>').join('') +
        q.tags.map(t => '<span class="tag gen">' + esc(t) + '</span>').join('') + '</div></div>').join('')
        : '<p class="muted small">该阶段题目正在录入中</p>') +
      '</div>';
    const btn = $('[data-open-practice]');
    if (btn) btn.onclick = () => openModeModal(s.id);
  }

  /* ================= 练习 v2（模式弹窗 / 左面板 / 答题卡 / 计时器 / 本地存档，结论 119） ================= */
  let PR = null;
  const PR_LS = 'qy_practice';
  function prSave() {
    if (PR && !PR.finished) LS.set(PR_LS, { kind: PR.kind, key: PR.key, title: PR.title, order: PR.order, pool: PR.pool, idx: PR.idx, results: PR.results, drafts: PR.drafts, elapsed: PR.elapsed, banner: PR.banner });
  }
  function prLoad() { return LS.get(PR_LS); }
  function prClear() { LS.del(PR_LS); }

  function openModeModal(stageId) {
    const saved = prLoad();
    if (saved && saved.key === 'stage:' + stageId) { promptResume(saved); return; }
    const sheet = openModal(
      '<div class="sheet-title">选择练习模式</div>' +
      '<p class="sheet-sub">' + esc(DB.stageOf(stageId).name) + ' · 共 ' + DB.publishedQuestionsOfStage(stageId).length + ' 道已上架题目</p>' +
      '<button class="mode-card" data-mode="seq"><span class="ic">' + ic('list', 20) + '</span><div><b>顺序练习</b><div class="muted small">按题库顺序逐题作答</div></div></button>' +
      '<button class="mode-card" data-mode="random"><span class="ic">' + ic('refresh', 20) + '</span><div><b>随机练习</b><div class="muted small">打乱题目顺序作答</div></div></button>',
      { center: true });
    $$('[data-mode]', sheet).forEach(b => b.onclick = () => {
      closeModal();
      startPractice({
        kind: 'stage', key: 'stage:' + stageId, title: DB.stageOf(stageId).name,
        pool: DB.publishedQuestionsOfStage(stageId).map(q => q.id), order: b.dataset.mode
      });
      go('/practice');
    });
    const x = $('.sheet-close', sheet);
    if (x) x.onclick = () => { closeModal(); go('/quiz'); };
  }
  function promptResume(saved) {
    const sheet = openModal(
      '<div class="sheet-title">检测到未完成的练习</div>' +
      '<p class="muted small">已完成 ' + Object.keys(saved.results).length + '/' + saved.pool.length + ' 题 · 已用时 ' + DB.fmtClock(saved.elapsed) + '。是否继续？</p>' +
      '<div class="sheet-actions"><button class="btn" id="pr-restart">重新开始</button><button class="btn primary" id="pr-continue">继续</button></div>',
      { center: true });
    $('#pr-restart', sheet).onclick = () => { prClear(); closeModal(); openModeModal(saved.key.replace('stage:', '')); };
    $('#pr-continue', sheet).onclick = () => {
      closeModal();
      PR = { kind: saved.kind, key: saved.key, title: saved.title, order: saved.order, pool: saved.pool, idx: saved.idx, results: saved.results || {}, drafts: saved.drafts || {}, elapsed: saved.elapsed || 0, banner: saved.banner || null, finished: false };
      go('/practice');
    };
  }

  function startPractice(spec) {
    PR = {
      kind: spec.kind, key: spec.key, title: spec.title, order: spec.order || 'seq',
      pool: spec.pool.slice(), idx: 0, results: {}, drafts: {}, elapsed: 0,
      banner: spec.banner || null, finished: false, qStart: Date.now()
    };
    if (PR.order === 'random') PR.pool = DB.shuffle(PR.pool);
    prSave();
  }

  function renderPractice(params) {
    if (params && params.resume) {
      const saved = prLoad();
      if (saved) {
        PR = { kind: saved.kind, key: saved.key, title: saved.title, order: saved.order, pool: saved.pool, idx: saved.idx, results: saved.results || {}, drafts: saved.drafts || {}, elapsed: saved.elapsed || 0, banner: saved.banner || null, finished: false };
      }
    }
    if (!PR) { go('/quiz'); return; }
    renderTopbar({ title: '练习', back: PR.kind === 'stage' ? '/quiz' : (PR.kind === 'drill' ? '/drill' : '/wrongbook') });

    if (PR.finished) {
      const n = Object.keys(PR.results).length;
      const ok = Object.values(PR.results).filter(r => r.correct).length;
      $('#page').innerHTML = '<div class="card session-summary">' +
        '<div class="num">' + n + '</div><div class="muted">本次有效作答</div>' +
        '<div class="row mt16" style="justify-content:center;gap:22px"><div><b class="good">' + ok + '</b><div class="muted small">判对</div></div>' +
        '<div><b class="bad">' + (n - ok) + '</b><div class="muted small">判错/有遗漏</div></div>' +
        '<div><b>' + DB.fmtClock(PR.elapsed) + '</b><div class="muted small">用时</div></div></div>' +
        '<p class="muted small mt16">已批改的作答已逐题计入记录；同一题换一次练习可重做。</p>' +
        '<div class="quiz-actions"><button class="btn" id="pr-again">再练一组</button><button class="btn primary" id="pr-back">返回</button></div></div>';
      $('#pr-again').onclick = () => { restartSame(); };
      $('#pr-back').onclick = () => { go(PR.kind === 'drill' ? '/drill' : PR.kind === 'redo' ? '/wrongbook' : '/quiz'); };
      return;
    }

    const q = DB.questionOf(PR.pool[PR.idx]);
    const res = PR.results[q.id];
    const total = PR.pool.length;
    let h = '<div class="practice-wrap">';
    /* 左侧面板 */
    h += '<div class="pr-left">' +
      '<div class="pr-title">' + esc(PR.title) + '</div>' +
      '<div class="q-progress"><div class="bar"><i style="width:' + ((PR.idx + 1) / total * 100) + '%"></i></div><span>' + (PR.idx + 1) + '/' + total + '</span></div>' +
      '<div class="pr-timer">' + ic('clock', 15) + '<b id="pr-timer">' + DB.fmtClock(PR.elapsed) + '</b></div>' +
      '<div class="ac-label muted small">答题卡（点击跳题）</div>' +
      '<div class="ac-grid">' + PR.pool.map((qid, i) => {
        const r = PR.results[qid];
        let cls = '';
        if (i === PR.idx) cls = 'cur';
        else if (r) cls = r.correct ? 'ok' : 'no';
        return '<button class="ac-cell ' + cls + '" data-ac="' + i + '">' + (i + 1) + '</button>';
      }).join('') + '</div>' +
      '<button class="btn danger block" id="pr-end">结束练习</button>' +
      '<p class="muted small mt8 center">← 上一题 · → 下一题 · Enter 提交 · ? 快捷键</p>' +
      '</div>';
    /* 答题区 */
    h += '<div class="pr-main"><div class="card">';
    if (PR.banner) h += '<div class="note warn">' + esc(PR.banner) + '</div>';
    h += '<div class="q-type-row"><span class="tag primary">' + DB.TYPES[q.type] + '</span>' +
      '<span class="tag ' + DB.diffClass(q.diff) + '">' + DB.DIFFS[q.diff] + '</span>' +
      q.kpIds.map(k => '<span class="tag">' + esc(DB.kpName(k)) + '</span>').join('') +
      q.tags.map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>';
    h += '<div class="q-stem">' + esc(q.stem) + '</div>';
    if (q.type === 'short') {
      h += '<div class="short-area"><textarea id="short-input" placeholder="按要点作答，结构建议：定义 → 展开 → 例子">' + esc(PR.drafts[q.id] || '') + '</textarea></div>' +
        '<div class="short-hint">提交后由 AI 按得分点判分（0–10 分，≥6 记为判对）</div>';
      if (!res) h += '<button class="btn primary" id="pr-submit">提交答案</button>';
    } else {
      const isMulti = q.type === 'multiple';
      h += q.options.map((o, i) => {
        let cls = '';
        if (res) {
          const isCorrect = isMulti ? q.answer.includes(i) : q.answer === i;
          const isMine = isMulti ? (res.ans || []).includes(i) : res.ans === i;
          if (isCorrect) cls = 'correct'; else if (isMine) cls = 'wrong';
        } else if (isMulti ? (PR.drafts[q.id + '_m'] || []).includes(i) : PR.drafts[q.id] === i) cls = 'selected';
        return '<button class="option ' + cls + '" data-opt="' + i + '" ' + (res ? 'disabled' : '') + '><span class="opt-idx">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></button>';
      }).join('');
      if (!res) h += '<button class="btn primary mt12" id="pr-submit">提交答案</button>';
    }
    if (res) h += buildResultHTML(q, res);
    h += '<div class="pr-ops">' +
      '<button class="btn" id="pr-prev" ' + (PR.idx === 0 ? 'disabled' : '') + '>上一题</button>' +
      '<button class="btn" id="pr-showana" ' + (res ? '' : 'disabled title="作答后展示解析"') + '>查看解析</button>' +
      '<button class="btn primary" id="pr-next">' + (PR.idx + 1 >= total ? '完成' : '下一题') + '</button></div>';
    h += '</div></div></div>';
    $('#page').innerHTML = h;

    /* 事件绑定 */
    $$('#page [data-opt]').forEach(btn => btn.onclick = () => {
      const i = +btn.dataset.opt;
      if (q.type === 'multiple') {
        const arr = PR.drafts[q.id + '_m'] || (PR.drafts[q.id + '_m'] = []);
        const p = arr.indexOf(i);
        if (p >= 0) arr.splice(p, 1); else arr.push(i);
      } else PR.drafts[q.id] = i;
      prSave();
      renderPractice();
    });
    const ta = $('#short-input');
    if (ta) ta.oninput = e => { PR.drafts[q.id] = e.target.value; prSave(); };
    const submit = $('#pr-submit');
    if (submit) submit.onclick = () => prSubmit(q);
    const showAna = $('#pr-showana');
    if (showAna) showAna.onclick = () => {
      const box = $('#pr-ana');
      if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
    };
    $('#pr-prev').onclick = () => { if (PR.idx > 0) { PR.idx--; PR.qStart = Date.now(); prSave(); renderPractice(); } };
    $('#pr-next').onclick = () => {
      if (PR.idx + 1 >= PR.pool.length) finishPractice();
      else { PR.idx++; PR.qStart = Date.now(); prSave(); renderPractice(); }
    };
    $('#pr-end').onclick = () => {
      const shortPendingIdx = PR.pool.map((qid, i) => ({ qid, i }))
        .filter(x => { const qq = DB.questionOf(x.qid); return qq && qq.type === 'short' && !PR.results[x.qid]; });
      if (shortPendingIdx.length) {
        toast('还有 ' + shortPendingIdx.length + ' 道简答题未提交，已定位到第一道', 'bad');
        PR.idx = shortPendingIdx[0].i; prSave(); renderPractice();
        return;
      }
      confirmDialog({
        title: '结束本次练习？', text: '已提交的作答已计入记录，未作答题目不计。', okText: '结束练习', danger: true,
        onOk: () => finishPractice()
      });
    };
    $$('[data-ac]').forEach(b => b.onclick = () => { PR.idx = +b.dataset.ac; prSave(); renderPractice(); });

    startPracticeTimer();
  }
  let prTimerStarted = false;
  function startPracticeTimer() {
    if (prTimerStarted) return;
    prTimerStarted = true;
    timers.push(setInterval(() => {
      if (!PR || PR.finished || parseHash().path !== '/practice') return;
      PR.elapsed++;
      const el = $('#pr-timer');
      if (el) el.textContent = DB.fmtClock(PR.elapsed);
      if (PR.elapsed % 5 === 0) prSave();
    }, 1000));
  }
  function prSubmit(q) {
    if (q.type === 'short') {
      const text = (PR.drafts[q.id] || '').trim();
      if (!text) { toast('请先作答', 'bad'); return; }
      const panel = $('#pr-ana');
      if (panel) panel.outerHTML = '<div id="pr-ana" class="ai-judging"><div class="spin-inline"></div>正在按得分点判分…</div>';
      setTimeout(() => {
        const aiRes = DB.scoreShortAnswer(q, text);
        const dur = Math.max(1, Math.round((Date.now() - PR.qStart) / 1000));
        const r = DB.recordPractice(q.id, aiRes.passed, dur, text, aiRes.hit < aiRes.total);
        PR.results[q.id] = { correct: aiRes.passed, score: aiRes.score, lastAnswer: text, missed: aiRes.hit < aiRes.total, aiRes };
        if (r.masteredNow) toast('连续答对 3 次，该错题已自动标记为已掌握', 'good');
        prSave();
        renderPractice();
      }, 1400);
      return;
    }
    const ans = q.type === 'multiple' ? (PR.drafts[q.id + '_m'] || []) : PR.drafts[q.id];
    if (ans == null || (q.type === 'multiple' && !ans.length)) { toast('请先选择答案', 'bad'); return; }
    const correct = DB.judgeObjective(q, ans);
    const lastAnswer = DB.answerText(q, ans);
    const r = DB.recordPractice(q.id, correct, Math.max(1, Math.round((Date.now() - PR.qStart) / 1000)), lastAnswer, false);
    PR.results[q.id] = { correct, ans, lastAnswer, missed: false };
    if (r.masteredNow) toast('连续答对 3 次，该错题已自动标记为已掌握', 'good');
    prSave();
    renderPractice();
  }
  function buildResultHTML(q, res) {
    let h = '';
    if (q.type === 'short') {
      const ai = res.aiRes;
      h += '<div id="pr-ana" class="score-panel" style="margin-top:12px">' +
        '<div class="score-line"><span class="num ' + DB.scoreBand(ai.score) + '">' + ai.score + '</span><div><b>/ 10 分</b>' +
        '<div class="sub">' + (ai.passed ? '≥6 记为判对' : '未达到 6 分判对线') + ' · 命中得分点 ' + ai.hit + '/' + ai.total + '</div></div></div>' +
        '<div class="pt-hit">' + ai.per.map(p =>
          '<div class="pt ' + (p.hit ? '' : 'miss-t') + '"><span class="dot ' + (p.hit ? 'hit' : 'miss') + '">' + (p.hit ? '✓' : '×') + '</span><span>' + esc(p.text) + '</span></div>').join('') +
        '</div><div class="analysis-box mt8"><div class="lb">AI 点评' + (ai.degraded ? '（降级：关键词命中判分）' : '') + '</div>' + esc(ai.comment) + '</div></div>' +
        '<div class="analysis-box" style="margin-top:10px"><div class="lb">参考答案</div>' + esc(q.refAnswer) + '</div>' +
        (res.missed ? '<div class="note warn small">存在未命中要点，本题已加入错题本（判对与入本是两条独立规则）。</div>' : '');
      return h;
    }
    h += '<div id="pr-ana" style="margin-top:14px">' +
      '<div class="result-banner ' + (res.correct ? 'ok' : 'no') + '">' + (res.correct ? ic('check', 18) : ic('x', 18)) + (res.correct ? '回答正确' : '回答错误') + '</div>' +
      (res.correct ? '' : '<div class="note danger">你的答案：' + esc(res.lastAnswer) + '</div>') +
      '<div class="analysis-box"><div class="lb">正确答案</div>' + esc(DB.correctText(q)) + '</div>' +
      '<div class="analysis-box"><div class="lb">解析</div>' + esc(q.analysis) + '</div></div>';
    if (!res.correct && q.type === 'multiple') h += '<div class="note info small">多选题完全匹配才算正确，漏选与多选都不给分。</div>';
    return h;
  }
  function finishPractice() {
    PR.finished = true;
    prClear();
    renderPractice();
  }
  function restartSame() {
    const spec = { kind: PR.kind, key: PR.key, title: PR.title, order: PR.order, pool: PR.kind === 'stage' && PR.key.startsWith('stage:') ? DB.publishedQuestionsOfStage(PR.key.replace('stage:', '')).map(q => q.id) : PR.pool, banner: null };
    startPractice(spec);
    renderPractice();
  }

  /* 快捷键（E1）：← 上一题 → 下一题 Enter 提交/下一题 ? 快捷键面板 */
  document.addEventListener('keydown', e => {
    if (!PR || parseHash().path !== '/practice' || $('#modal-root').classList.contains('show')) return;
    const typing = e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT';
    if (e.key === '?' && !typing) {
      openModal('<div class="sheet-title">练习快捷键</div><div class="doc-text"><p><b>←</b> 上一题</p><p><b>→</b> 下一题</p><p><b>Enter</b> 提交答案 / 进入下一题</p><p><b>?</b> 显示本面板</p></div><button class="btn primary block mt12" data-x="close2">知道了</button>');
      $('[data-x=close2]').onclick = closeModal;
      e.preventDefault();
      return;
    }
    if (typing) return;
    if (e.key === 'ArrowLeft') { const b = $('#pr-prev'); if (b && !b.disabled) b.click(); }
    else if (e.key === 'ArrowRight') { const b = $('#pr-next'); if (b) b.click(); }
    else if (e.key === 'Enter') {
      const q = DB.questionOf(PR.pool[PR.idx]);
      if (PR.results[q.id]) { const b = $('#pr-next'); if (b) b.click(); }
      else { const b = $('#pr-submit'); if (b) b.click(); }
    }
  });

  /* ================= 错题本 v2（筛选排序 + 批量，结论 118） ================= */
  const wb2 = { status: '', cat: '', time: '', sort: 'recent', sel: new Set() };
  function renderWrongbook() {
    renderTopbar({ title: '错题本', back: '/quiz' });
    const all = DB.wrongItems();
    const pending = DB.wrongPending();
    const mastered = DB.wrongMastered();
    const mas = DB.masteryOf();
    let list = all.filter(w => {
      const q = DB.questionOf(w.qid);
      if (!q) return false;
      if (wb2.status === 'pending' && w.status !== 'pending') return false;
      if (wb2.status === 'mastered' && w.status !== 'mastered') return false;
      if (wb2.cat && !q.kpIds.some(k => DB.catOf(k) && DB.catOf(k).id === wb2.cat)) return false;
      if (wb2.time === '7' && Date.now() - w.lastWrongAt > 7 * DB.DAY) return false;
      if (wb2.time === '30' && Date.now() - w.lastWrongAt > 30 * DB.DAY) return false;
      return true;
    });
    list.sort((a, b) => wb2.sort === 'count' ? b.errorCount - a.errorCount : b.lastWrongAt - a.lastWrongAt);
    const top3 = [...pending].sort((a, b) => b.errorCount - a.errorCount).slice(0, 3);
    const cats = [...new Set(all.flatMap(w => { const q = DB.questionOf(w.qid); return q ? q.kpIds.map(k => DB.catOf(k)).filter(Boolean).map(c => c.id) : []; }))];
    let h = '';
    h += '<div class="wb-stats">' +
      '<div class="card"><b>' + all.length + '</b><span>错题总数</span></div>' +
      '<div class="card"><b>' + pending.length + '</b><span>待复习</span></div>' +
      '<div class="card"><b>' + mastered.length + '</b><span>已掌握</span></div>' +
      '<div class="card"><b>' + (mas ? mas.rate + '%' : '--') + '</b><span>掌握率（手动' + (mas ? mas.manual : 0) + '/自动' + (mas ? mas.auto : 0) + '）</span></div></div>';
    if (top3.length) h += '<div class="pin-head"><div class="t">' + ic('clock', 14) + ' 今天先练这几个（高频错题 Top3）</div><div class="sub">错误次数最多的前 ' + top3.length + ' 道待复习错题</div></div>';
    h += '<div class="toolbar"><div class="seg small" style="margin:0">' +
      [['', '全部'], ['pending', '待复习'], ['mastered', '已掌握']].map(x => '<button class="' + (wb2.status === x[0] ? 'active' : '') + '" data-wst="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<select id="wb-cat"><option value="">全部分类</option>' + cats.map(c => '<option value="' + c + '" ' + (wb2.cat === c ? 'selected' : '') + '>' + esc(DB.catName(c)) + '</option>').join('') + '</select>' +
      '<select id="wb-time"><option value="">全部时间</option><option value="7" ' + (wb2.time === '7' ? 'selected' : '') + '>近 7 天</option><option value="30" ' + (wb2.time === '30' ? 'selected' : '') + '>近 30 天</option></select>' +
      '<select id="wb-sort"><option value="recent" ' + (wb2.sort === 'recent' ? 'selected' : '') + '>最近答错优先</option><option value="count" ' + (wb2.sort === 'count' ? 'selected' : '') + '>错误次数优先</option></select>' +
      '<span class="grow"></span>' +
      '<button class="btn primary" id="wb-redoall" ' + (pending.some(w => { const q = DB.questionOf(w.qid); return q && q.state === 'published'; }) ? '' : 'disabled') + '>重做待复习</button></div>';
    if (!all.length) {
      h += '<div class="card center" style="padding:36px 16px"><div class="muted">还没有错题，说明这一阶段你答得不错</div><button class="btn primary mt16" data-nav="/quiz">去练习</button></div>';
      $('#page').innerHTML = h;
      bindWbFilters();
      return;
    }
    h += '<div class="card">';
    if (!list.length) {
      h += '<p class="muted small center" style="padding:14px 0">没有符合条件的错题</p>';
    } else {
      list.forEach(w => {
        const q = DB.questionOf(w.qid);
        const lv = DB.wrongLevel(w);
        const catNames = [...new Set(q.kpIds.map(k => DB.catName(k)))].join(' / ');
        const impCls = w.status === 'mastered' ? ' wb-mastered-imp' : w.errorCount >= 3 ? ' lv-high-imp' : w.errorCount === 2 ? ' lv-mid-imp' : '';
        h += '<div class="wb-item' + impCls + '"><div class="row">' +
          '<input type="checkbox" class="checkbox" data-wsel="' + w.qid + '" ' + (wb2.sel.has(w.qid) ? 'checked' : '') + '>' +
          '<div class="grow"><div class="row between"><span class="stem">' + esc(q.stem) + '</span><span class="lv ' + lv.cls + '">' + lv.text + '</span></div>' +
          '<div class="wb-meta"><span>' + DB.TYPES[q.type] + '</span><span>' + esc(catNames || '未分类') + '</span>' +
          '<span>' + DB.fmtDate(w.lastWrongAt) + '</span><span>错 ' + w.errorCount + ' 次</span>' +
          '<span class="streak-dots">' + [0, 1, 2].map(i => '<i class="' + (i < w.streak ? 'on' : '') + '"></i>').join('') + '<b style="margin-left:4px">已纠正 ' + w.streak + '/3 次</b></span>' +
          '<span class="tag ' + (w.status === 'mastered' ? 'good' : 'warn') + '">' + (w.status === 'mastered' ? '已掌握（' + (w.source === 'auto' ? '自动' : '手动') + '）' : '待复习') + '</span></div>' +
          '<div class="wb-meta"><span>你的答案：' + esc(w.lastAnswer || '（空）') + '</span></div>' +
          '<div class="wb-meta"><span>正确答案：' + esc((DB.correctText(q) || '').slice(0, 60)) + '</span></div>' +
          '<div class="wb-actions">' +
          '<button class="btn tiny primary" data-redo="' + w.qid + '" ' + (q.state === 'published' ? '' : 'disabled title="已下架/驳回的题目不可练习"') + '>重新做题</button>' +
          (w.status === 'pending' ? '<button class="btn tiny" data-master="' + w.qid + '">标记已掌握</button>' : '') +
          '<button class="btn tiny danger" data-remove="' + w.qid + '">移除错题</button>' +
          '</div></div></div></div>';
      });
    }
    h += '</div>';
    h += '<div class="batch-bar" id="wb-batch"><span id="wb-batch-n">已选择 0 项</span><span class="grow"></span>' +
      '<button class="btn" id="wb-bm">批量标记已掌握</button><button class="btn" id="wb-br">批量移除</button><button class="btn" id="wb-bc">取消选择</button></div>';
    $('#page').innerHTML = h;
    bindWbFilters();
    $$('#page [data-wsel]').forEach(b => b.onchange = () => {
      if (b.checked) wb2.sel.add(b.dataset.wsel); else wb2.sel.delete(b.dataset.wsel);
      updateWbBatch();
    });
    const bm = $('#wb-bm'), br = $('#wb-br'), bc = $('#wb-bc');
    if (bm) bm.onclick = () => {
      if (!wb2.sel.size) { toast('请先勾选错题', 'bad'); return; }
      confirmDialog({
        title: '批量标记 ' + wb2.sel.size + ' 道错题为已掌握？', text: '来源将记为「手动」；掌握率旁会标注手动占比。', okText: '确认',
        onOk: () => {
          wb2.sel.forEach(qid => { const w = DB.wrongbook.find(x => x.qid === qid && !x.removed); if (w) { w.status = 'mastered'; w.source = 'manual'; } });
          toast('已批量标记 ' + wb2.sel.size + ' 道（手动来源）', 'good');
          wb2.sel.clear(); renderWrongbook();
        }
      });
    };
    if (br) br.onclick = () => {
      if (!wb2.sel.size) { toast('请先勾选错题', 'bad'); return; }
      confirmDialog({
        title: '批量移除 ' + wb2.sel.size + ' 道错题？', text: '移除为逻辑删除；同一题再次答错时将复用原记录。', okText: '批量移除', danger: true,
        onOk: () => {
          wb2.sel.forEach(qid => { const w = DB.wrongbook.find(x => x.qid === qid && !x.removed); if (w) w.removed = true; });
          toast('已移除 ' + wb2.sel.size + ' 道'); wb2.sel.clear(); renderWrongbook();
        }
      });
    };
    if (bc) bc.onclick = () => { wb2.sel.clear(); renderWrongbook(); };
    $$('#page [data-redo]').forEach(b => b.onclick = () => {
      startPractice({ kind: 'redo', key: 'redo', title: '错题重做', pool: [b.dataset.redo] });
      go('/practice');
    });
    $$('#page [data-master]').forEach(b => b.onclick = () => {
      const w = DB.wrongbook.find(x => x.qid === b.dataset.master && !x.removed);
      if (!w) return;
      w.status = 'mastered'; w.source = 'manual';
      toast('已标记为已掌握（手动来源）', 'good');
      renderWrongbook();
    });
    $$('#page [data-remove]').forEach(b => b.onclick = () => confirmDialog({
      title: '移除这道错题？', text: '移除为逻辑删除；同一题再次答错时将复用原记录。', okText: '移除', danger: true,
      onOk: () => { const w = DB.wrongbook.find(x => x.qid === b.dataset.remove && !x.removed); if (w) w.removed = true; toast('已移除'); renderWrongbook(); }
    }));
    const redoAll = $('#wb-redoall');
    if (redoAll) redoAll.onclick = () => {
      const pool = pending.filter(w => { const q = DB.questionOf(w.qid); return q && q.state === 'published'; }).map(w => w.qid);
      startPractice({ kind: 'redo', key: 'redo', title: '错题重做', pool });
      go('/practice');
    };
    updateWbBatch();
  }
  function updateWbBatch() {
    const bar = $('#wb-batch');
    if (!bar) return;
    bar.classList.toggle('show', wb2.sel.size > 0);
    $('#wb-batch-n').textContent = '已选择 ' + wb2.sel.size + ' 项（跨页保留勾选，全选仅作用于当前页）';
  }
  function bindWbFilters() {
    $$('#page [data-wst]').forEach(b => b.onclick = () => { wb2.status = b.dataset.wst; renderWrongbook(); });
    const c = $('#wb-cat'); if (c) c.onchange = e => { wb2.cat = e.target.value; renderWrongbook(); };
    const t = $('#wb-time'); if (t) t.onchange = e => { wb2.time = e.target.value; renderWrongbook(); };
    const s = $('#wb-sort'); if (s) s.onchange = e => { wb2.sort = e.target.value; renderWrongbook(); };
  }

  /* ================= 专项重练 ================= */
  function renderDrill(params) {
    renderTopbar({ title: '专项重练', back: '/quiz' });
    let sel = params && params.kp ? params.kp : (renderDrill._kp || null);
    let preview = null;
    if (sel) preview = DB.buildDrillPool(sel);
    const cats = DB.kpCategories.filter(c => c.enabled);
    $('#page').innerHTML =
      '<div class="note info">抽题规则：先抽该知识点的待复习错题（按最后错误时间倒序）→ 不足补该知识点未做过的题 → 仍不足才补充你已答对过的题（会明确告知）。单次上限 ' + DB.DRILL_MAX + ' 题。</div>' +
      cats.map(c =>
        '<div class="kp-select-group"><div class="cat">' + esc(c.name) + '</div><div class="kp-grid">' +
        DB.knowledgePoints.filter(k => k.catId === c.id && k.enabled).map(k =>
          '<button class="kp-cell ' + (sel === k.id ? 'on' : '') + '" data-selkp="' + k.id + '">' + esc(k.name) + '</button>').join('') +
        '</div></div>').join('') +
      (sel ? '<div class="card drill-preview" id="drill-preview"></div>' : '');
    $$('#page [data-selkp]').forEach(b => b.onclick = () => { renderDrill._kp = b.dataset.selkp; renderDrill({ kp: b.dataset.selkp }); });
    const pv = $('#drill-preview');
    if (pv && preview) {
      const wrongN = preview.pool.filter(id => DB.wrongPending().some(w => w.qid === id)).length;
      const freshN = preview.pool.length - wrongN - preview.usedRedo;
      pv.innerHTML = '<div class="row between"><b>' + esc(DB.kpName(sel)) + '</b><span class="tag primary">本次 ' + preview.pool.length + ' 题</span></div>' +
        (preview.pool.length
          ? '<div class="line"><span>抽题构成</span><span class="muted">待复习错题 ' + wrongN + ' · 未做新题 ' + freshN + ' · 已答对补位 ' + preview.usedRedo + '</span></div>' +
          (preview.usedRedo ? '<div class="note warn small">本次包含你已答对过的题目：该知识点下错题与未做题不足 ' + DB.DRILL_MAX + ' 题，已按规则补充。</div>' : '') +
          '<button class="btn primary block mt12" id="drill-go">开始重练</button>'
          : '<div class="note warn small">该知识点下既没有你的错题，也没有未做过的新题（20012）。</div><button class="btn block mt12" disabled>无题可抽</button>');
      const goBtn = $('#drill-go');
      if (goBtn) goBtn.onclick = () => {
        startPractice({ kind: 'drill', key: 'drill:' + sel, title: '专项重练 · ' + DB.kpName(sel), pool: preview.pool, banner: preview.usedRedo ? '本次包含你已答对过的题目：该知识点下错题与未做题不足，已按规则补充。纠正计数正常累计。' : null });
        go('/practice');
      };
    }
  }

  /* ================= AI 面试配置（学科 → 模板，结论 121） ================= */
  const IV_LS_KEY = 'qy_iv_session';
  function ivSave() { if (IV) LS.set(IV_LS_KEY, IV); }
  function ivLoad() { return LS.get(IV_LS_KEY); }
  function ivClear() { LS.del(IV_LS_KEY); IV = null; }
  function renderIvConfig() {
    renderTopbar({ title: 'AI 面试' });
    let sub = renderIvConfig._sub || DB.student.rememberedSub;
    const tplList = DB.templates.filter(t => t.enabled && t.subId === sub);
    const tpl = tplList[0] || null;
    const remain = DB.remainingQuota(AUTH.user.id);
    const saved = ivLoad();
    $('#page').innerHTML =
      (saved && saved.phase !== 'ended' ? '<div class="note warn">检测到未完成的面试（已完成 ' + saved.queue.filter(q => q.done).length + '/' + saved.cfg.count + ' 题），发起新面试将重新扣一次配额且不退还。</div>' : '') +
      '<div class="card"><h3>技术方向（默认记住上次选择）</h3><div class="kp-grid" style="grid-template-columns:repeat(3,1fr)">' +
      DB.subjects.map(s => '<button class="kp-cell sub-cell ' + (sub === s.id ? 'on' : '') + '" data-sub="' + s.id + '">' + s.icon + ' ' + esc(s.name) + '</button>').join('') + '</div></div>' +
      '<div class="card"><h3>面试模板</h3>' +
      (tpl
        ? '<button class="tpl-card on"><span class="ic">' + ic('doc', 22) + '</span>' +
        '<div class="grow"><div class="t">' + esc(tpl.name) + '</div><div class="d">方向：' + esc(DB.subOf(sub).name) + ' · ' + Object.keys(tpl.weights).length + ' 个维度等权</div></div>' +
        '<span class="radio"></span></button>'
        : '<div class="note warn" style="margin-top:0">该学科暂无启用模板，内容建设中（模板由机构配置：关联学科 + 维度权重 + 抽题范围）。</div>') +
      '</div>' +
      '<div class="card"><h3>面试难度</h3><div class="seg" id="iv-diff">' +
      [[1, '简单 · 基础面试'], [2, '中等 · 进阶面试'], [3, '困难 · 高级面试']].map(x =>
        '<button data-d="' + x[0] + '" class="' + ((renderIvConfig._diff || 2) === x[0] ? 'active' : '') + '">' + x[1] + '</button>').join('') + '</div>' +
      '<p class="muted small mt8">简单适合初学者摸底；中等适合有一定基础；困难适合冲刺大厂。</p></div>' +
      '<div class="card"><h3>题目数量</h3><div class="seg" id="iv-count">' +
      [3, 5, 8, 10, 15].map(n => '<button data-n="' + n + '" class="' + ((renderIvConfig._n || 10) === n ? 'active' : '') + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="card"><div class="quota-line"><span>今日剩余次数</span><b>' + remain + ' / ' + DB.QUOTA_DAILY + '</b></div>' +
      '<p class="muted small mt12">每日 5 次，次日 0 点重置（以上海时区为界）；发起即扣，仅出题失败自动退还；单题回答限时 5 分钟。</p></div>' +
      '<button class="btn primary block big" id="iv-start" ' + (remain <= 0 || !tpl ? 'disabled' : '') + '>' +
      (remain <= 0 ? '今日配额已用完（20007）' : !tpl ? '该学科暂无可用模板' : '开始 AI 面试') + '</button>';
    if (!renderIvConfig._diff) renderIvConfig._diff = 2;
    $$('#page [data-sub]').forEach(b => b.onclick = () => {
      DB.student.rememberedSub = b.dataset.sub;
      renderIvConfig._sub = b.dataset.sub;
      renderIvConfig();
    });
    $$('#iv-diff button').forEach(b => b.onclick = () => {
      renderIvConfig._diff = +b.dataset.d;
      $$('#iv-diff button').forEach(x => x.classList.toggle('active', x === b));
    });
    $$('#iv-count button').forEach(b => b.onclick = () => {
      renderIvConfig._n = +b.dataset.n;
      $$('#iv-count button').forEach(x => x.classList.toggle('active', x === b));
    });
    $('#iv-start').onclick = () => {
      const savedS = ivLoad();
      if (savedS && savedS.phase !== 'ended') {
        confirmDialog({
          title: '重新开始面试？', text: '未完成的面试不会生成报告，配额不退还；重新开始将再消耗一次今日配额。', okText: '重新开始', danger: true,
          onOk: () => { ivClear(); doStartInterview(); }
        });
        return;
      }
      doStartInterview();
    };
  }
  function doStartInterview() {
    const sub = renderIvConfig._sub || DB.student.rememberedSub;
    const diff = renderIvConfig._diff || 2;
    const count = renderIvConfig._n || 10;
    const tpl = DB.templates.filter(t => t.enabled && t.subId === sub)[0];
    const res = DB.buildInterviewQueue(tpl.id, diff, count);
    if (res.fail) {
      DB.ivLedger.push({ id: DB.uid('fl'), studentId: AUTH.user.id, tplId: tpl.id, subId: sub, diff, count, at: Date.now(), status: '出题失败已退还', refundedAt: Date.now() });
      $('#page').innerHTML = '<div class="card start-fail">' +
        '<div class="code">错误码 ' + res.fail.code + '</div>' +
        '<h3 style="justify-content:center">本场无法开始</h3>' +
        '<p class="muted small">' + res.fail.message + '：模板 × 难度 × 维度组合下的人工题与 AI 补生成均不足（补生成上限 ⌈N/3⌉）。</p>' +
        '<div class="note good">本次配额已自动退还，今日剩余 ' + DB.remainingQuota(AUTH.user.id) + ' 次。</div>' +
        '<button class="btn primary block mt16" data-nav="/interview">返回配置</button></div>';
      return;
    }
    DB.ivLedger.push({ id: DB.uid('fl'), studentId: AUTH.user.id, tplId: tpl.id, subId: sub, diff, count, at: Date.now(), status: '进行中', refundedAt: null });
    IV = {
      id: DB.uid('iv'), studentId: AUTH.user.id,
      cfg: { tplId: tpl.id, tplName: tpl.name, subName: DB.subOf(sub).name, diff, count },
      queue: res.queue.map(it => ({ q: it.q, aiGen: it.aiGen, score: null, comment: '', chain: [], done: false, unanswered: false })),
      cur: 0, msgs: [], elapsed: 0, questionLeft: DB.IV_TIMEOUT,
      phase: 'asking', downgraded: false, tts: true, startedAt: Date.now()
    };
    ivSave();
    go('/session');
  }

  /* ================= AI 面试会话（语音 / 播报 / 网络状态 / 打字机，结论 112/122） ================= */
  let IV = null;
  function renderIvSession() {
    if (!IV) { go('/interview'); return; }
    renderTopbar(null);
    $('#page').innerHTML = '';
    const root = document.createElement('div');
    root.id = 'session-page';
    root.innerHTML =
      '<div class="iv-topbar">' +
      '<button class="tb-back" id="iv-exit">' + ic('x', 16) + '退出</button>' +
      '<div class="t">' + esc(IV.cfg.tplName) + ' · ' + esc(IV.cfg.subName) + ' · ' + DB.DIFFS[IV.cfg.diff] + '</div>' +
      '<span class="net"><span class="net-dot" id="iv-net-dot"></span><span id="iv-net-t">在线</span></span>' +
      '<div class="timer">' + ic('clock', 13) + '<b id="iv-total">00:00</b><span class="qt" id="iv-qleft"></span></div>' +
      '<span class="tag primary" id="iv-prog"></span>' +
      '<button class="tb-link" id="iv-tts">' + ic('volume', 16) + '播报开</button>' +
      '<button class="tb-link" id="iv-list">题目面板</button>' +
      '<button class="btn tiny danger" id="iv-end">结束面试</button>' +
      '</div>' +
      '<div class="iv-progress-panel" id="iv-ppanel"></div>' +
      '<div class="session-body">' +
      '<div class="chat-col"><div id="chat-area"></div>' +
      '<div id="iv-input-bar"><div class="hint">Enter 发送 · Shift+Enter 换行 · 空内容不发送 · 本题限时 5 分钟</div>' +
      '<div class="inputrow"><button class="voice-btn" id="iv-mic" title="语音输入">' + ic('mic', 18) + '</button>' +
      '<textarea id="iv-textarea" rows="1" placeholder="输入你的回答，或点击麦克风语音输入…"></textarea><button id="iv-send">发送</button></div></div></div>' +
      '<div id="iv-drawer"><div class="panel" id="iv-panel"></div></div>' +
      '</div>';
    document.body.appendChild(root);

    $('#iv-exit').onclick = () => confirmDialog({
      title: '退出面试？', text: '退出后进度保存在本机，可下次继续；本场配额已消耗，不退还。', okText: '退出并保存',
      onOk: () => { ivSave(); stopIvTimers(); root.remove(); go('/interview'); }
    });
    $('#iv-end').onclick = () => {
      const done = IV.queue.filter(q => q.done).length;
      if (!done) {
        confirmDialog({ title: '结束面试？', text: '尚未作答任何题目，结束将不生成报告，本场配额不退还。', okText: '仍要结束', danger: true, onOk: () => { ivClear(); stopIvTimers(); root.remove(); go('/interview'); } });
      } else {
        confirmDialog({ title: '结束面试并生成报告？', text: '未作答的题目不会计入报告；本次配额不退还。', okText: '结束并生成报告', danger: true, onOk: () => { IV.queue = IV.queue.filter(q => q.done); stopIvTimers(); root.remove(); go('/generating'); } });
      }
    };
    $('#iv-tts').onclick = () => {
      IV.tts = !IV.tts;
      $('#iv-tts').innerHTML = ic(IV.tts ? 'volume' : 'volumeOff', 16) + (IV.tts ? '播报开' : '播报关');
      toast(IV.tts ? '语音播报已开启（AI 消息自动朗读）' : '语音播报已关闭');
      ivSave();
    };
    $('#iv-list').onclick = () => {
      const dr = $('#iv-drawer');
      dr.classList.toggle('collapsed');
      if (!dr.classList.contains('collapsed')) openIvDrawer();
    };
    $('#iv-mic').onclick = ivVoice;
    const ta = $('#iv-textarea');
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#iv-send').click(); }
    });
    ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(96, ta.scrollHeight) + 'px'; };
    $('#iv-send').onclick = ivOnSend;
    window.addEventListener('online', updateIvNet);
    window.addEventListener('offline', updateIvNet);

    renderIvMessages();
    updateIvHeader();
    updateIvNet();
    startIvTimers(root);
    openIvDrawer();
    if (IV.phase === 'asking' && !IV.msgs.length) ivAskQuestion();
    else if (IV.phase === 'asking') ivAskQuestion(true);
    if (IV.queue.every(q => q.done)) IV.phase = 'ended';
  }
  function updateIvNet() {
    const dot = $('#iv-net-dot'), t = $('#iv-net-t');
    if (!dot) return;
    const on = navigator.onLine;
    dot.classList.toggle('off', !on);
    t.textContent = on ? '在线' : '离线';
  }
  function ivVoice() {
    const mic = $('#iv-mic');
    const ta = $('#iv-textarea');
    if (mic.disabled || !IV) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) { ivVoiceReal(SR, mic, ta); return; }
    /* 降级：模拟识别（带录音视觉态） */
    mic.disabled = true;
    mic.classList.add('recording');
    ta.classList.add('recording');
    setTimeout(() => {
      mic.disabled = false;
      mic.classList.remove('recording');
      ta.classList.remove('recording');
      const cur = IV.queue[IV.cur];
      const canned = '（模拟识别）' + (cur ? '关于' + DB.dimName(cur.q.dimId) + '，我认为需要从机制、实践和例子三个层面说明：先讲清楚核心概念，再结合我在项目中的实际做法……' : '……');
      ta.value = (ta.value ? ta.value + ' ' : '') + canned;
      ta.dispatchEvent(new Event('input'));
      toast('当前浏览器不支持语音识别，已降级为模拟识别（演示数据，可编辑后发送）');
    }, 1600);
  }
  function ivVoiceReal(SR, mic, ta) {
    let rec;
    try { rec = new SR(); } catch (e) { toast('语音识别初始化失败', 'bad'); return; }
    rec.lang = 'zh-CN';
    rec.interimResults = true;
    rec.continuous = false;
    const base = ta.value;
    mic.classList.add('recording');
    ta.classList.add('recording');
    rec.onresult = e => {
      let txt = '';
      for (let i = 0; i < e.results.length; i++) if (e.results[i][0]) txt += e.results[i][0].transcript;
      ta.value = (base ? base + ' ' : '') + txt;
      ta.dispatchEvent(new Event('input'));
    };
    rec.onerror = e => {
      mic.classList.remove('recording');
      ta.classList.remove('recording');
      toast(e.error === 'not-allowed' ? '请授权麦克风权限后重试' : '语音识别出错（' + e.error + '）', 'bad');
    };
    rec.onend = () => {
      mic.classList.remove('recording');
      ta.classList.remove('recording');
      toast('语音识别完成', 'good');
    };
    try { rec.start(); toast('正在聆听，再次点击或停顿即结束…'); } catch (e) { mic.classList.remove('recording'); ta.classList.remove('recording'); }
  }
  function ivSpeak(m) {
    if (!IV.tts || !window.speechSynthesis || !m.text) return;
    try {
      const u = new SpeechSynthesisUtterance(m.text.slice(0, 120));
      u.lang = 'zh-CN';
      window.speechSynthesis.speak(u);
    } catch (e) { /* 原型环境忽略 */ }
  }
  function typewriter(el, text) {
    let i = 0;
    el.textContent = '';
    const t = setInterval(() => {
      i += 2;
      el.textContent = text.slice(0, i);
      const area = $('#chat-area');
      if (area) area.scrollTop = area.scrollHeight;
      if (i >= text.length) clearInterval(t);
    }, 18);
  }

  function startIvTimers(root) {
    timers.push(setInterval(() => {
      if (!document.body.contains(root) || !IV) return;
      IV.elapsed++;
      IV.questionLeft--;
      updateIvHeader();
      ivSave();
      if (IV.questionLeft <= 0 && IV.phase !== 'ended' && !(IV.queue[IV.cur] && IV.queue[IV.cur].done)) ivTimeout();
    }, 1000));
  }
  function stopIvTimers() { timers.forEach(t => clearInterval(t)); timers = []; }

  function updateIvHeader() {
    if (!IV) return;
    const total = $('#iv-total'), qleft = $('#iv-qleft'), prog = $('#iv-prog'), pp = $('#iv-ppanel');
    if (total) total.textContent = DB.fmtClock(IV.elapsed);
    const cur = IV.queue[IV.cur];
    if (qleft) {
      if (cur && !cur.done && IV.phase !== 'ended') {
        qleft.textContent = '本题 ' + DB.fmtClock(IV.questionLeft);
        qleft.classList.toggle('danger', IV.questionLeft < 60);
      } else qleft.textContent = '';
    }
    if (prog) prog.textContent = '题目 ' + Math.min(IV.cur + 1, IV.queue.length) + '/' + IV.queue.length;
    if (pp) {
      const done = IV.queue.filter(q => q.done);
      const avg = done.length ? (done.reduce((s, q) => s + (q.score || 0), 0) / done.length).toFixed(1) : '--';
      pp.innerHTML =
        '<span>答题进度 <b>' + done.length + '/' + IV.queue.length + '</b></span>' +
        '<div class="bar" style="flex:1;max-width:220px;height:6px;background:#e6eaf4;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:' + (done.length / IV.queue.length * 100) + '%;background:var(--primary)"></i></div>' +
        '<span>平均分 <b>' + avg + '</b></span><span>已用时间 <b>' + DB.fmtClock(IV.elapsed) + '</b></span>' +
        '<span class="tag ' + DB.diffClass(IV.cfg.diff) + '">' + DB.DIFFS[IV.cfg.diff] + '</span>';
    }
  }

  function pushMsg(m) {
    m.t = Date.now();
    IV.msgs.push(m);
    renderIvMessages();
    ivSave();
    if (m.role === 'ai' && m.text) {
      const bubbles = $$('#chat-area .msg.ai .bubble');
      const last = bubbles[bubbles.length - 1];
      if (last) { typewriter(last.querySelector('.btxt') || last, m.text); ivSpeak(m); }
    }
  }
  const fmtMsgTime = t => { const d = new Date(t || Date.now()); return DB.pad2(d.getHours()) + ':' + DB.pad2(d.getMinutes()); };
  function renderIvMessages() {
    const area = $('#chat-area');
    if (!area || !IV) return;
    const meta = m => '<span class="msg-meta">' + fmtMsgTime(m.t) + '</span>';
    area.innerHTML = IV.msgs.map((m, i) => {
      if (m.score != null) {
        return '<div class="msg ai"><div class="avatar">AI</div><div class="bubble score-bubble"><span class="sc ' + DB.scoreBand(m.score) + '">' + m.score + '</span><span>/ 10</span>' + meta(m) + '</div></div>' +
          (m.text ? '<div class="msg ai"><div class="avatar"></div><div class="bubble"><span class="btxt">' + esc(m.text) + '</span><button class="replay" data-speak="' + i + '">' + ic('volume', 12) + ' 重播朗读</button>' + meta(m) + '</div></div>' : '');
      }
      return '<div class="msg ' + m.role + '"><div class="avatar">' + (m.role === 'ai' ? 'AI' : '我') + '</div><div class="bubble">' + (m.sub ? '<span class="q-no">' + esc(m.sub) + '</span>' : '') + '<span class="btxt">' + esc(m.text) + '</span>' + meta(m) + '</div></div>';
    }).join('');
    $$('[data-speak]', area).forEach(b => b.onclick = () => ivSpeak(IV.msgs[+b.dataset.speak]));
    area.scrollTop = area.scrollHeight;
  }

  function ivAskQuestion(isResume) {
    const cur = IV.queue[IV.cur];
    if (!cur) return;
    if (!isResume) IV.questionLeft = DB.IV_TIMEOUT;
    IV.phase = 'asking';
    pushMsg({ role: 'ai', text: cur.q.stem, sub: '第 ' + (IV.cur + 1) + ' 题 · ' + DB.dimName(cur.q.dimId) + (cur.aiGen ? ' · AI 补生成' : '') + ' · 单题限时 5 分钟' });
    IV.phase = 'awaiting';
    ivSave();
    updateIvHeader();
  }
  function ivOnSend() {
    const ta = $('#iv-textarea');
    const text = ta.value.trim();
    if (!text) return;
    ta.value = ''; ta.style.height = 'auto';
    pushMsg({ role: 'me', text });
    const cur = IV.queue[IV.cur];
    cur.chain.push(text);
    IV.phase = 'analyzing';
    const area = $('#chat-area');
    const think = document.createElement('div');
    think.className = 'msg ai';
    think.innerHTML = '<div class="avatar">AI</div><div class="bubble">AI 面试官正在分析你的回答…<div class="thinking"><i></i><i></i><i></i></div></div>';
    area.appendChild(think);
    area.scrollTop = area.scrollHeight;
    setTimeout(() => {
      if (!IV || !document.body.contains($('#chat-area'))) return;
      think.remove();
      ivAnalyze(cur, text);
    }, 1100);
  }
  function ivAnalyze(cur, text) {
    const res = DB.scoreInterviewAnswer(cur.q, text);
    cur.chainScores = cur.chainScores || [];
    cur.chainScores.push(res.score);
    cur.comment = res.comment;
    const followups = cur.q.followups || [];
    if (cur.chain.length <= followups.length && followups.length) {
      IV.phase = 'followup';
      pushMsg({ role: 'ai', text: followups[cur.chain.length - 1], sub: '追问 · 不占题量，得分并入主题目' });
      ivSave(); updateIvHeader();
      return;
    }
    cur.score = Math.round(cur.chainScores.reduce((s, x) => s + x, 0) / cur.chainScores.length);
    cur.done = true;
    IV.phase = 'scored';
    pushMsg({ role: 'ai', score: cur.score });
    pushMsg({ role: 'ai', text: cur.comment + (cur.aiGen ? '（本题由 AI 现场补生成，仅本场有效）' : '') });
    ivSave();
    setTimeout(() => ivAdvance(), 900);
  }
  function ivTimeout() {
    const cur = IV.queue[IV.cur];
    if (!cur || cur.done) return;
    cur.unanswered = true; cur.score = 0; cur.done = true;
    IV.phase = 'scored';
    pushMsg({ role: 'ai', text: '本题已超过 5 分钟未作答，记 0 分并计入平均分，我们继续下一题。', sub: '超时' });
    pushMsg({ role: 'ai', score: 0 });
    ivSave();
    setTimeout(() => ivAdvance(), 1100);
  }
  function ivAdvance() {
    if (!IV) return;
    IV.cur++;
    if (IV.cur >= IV.queue.length) {
      IV.phase = 'ended';
      pushMsg({ role: 'ai', text: '本场面试到此结束，感谢你的作答。正在为你生成报告…' });
      ivSave();
      setTimeout(() => { stopIvTimers(); go('/generating'); }, 1400);
      return;
    }
    updateIvHeader();
    ivAskQuestion();
  }
  function openIvDrawer() {
    const dr = $('#iv-drawer');
    if (!dr || !IV) return;
    const done = IV.queue.filter(q => q.done);
    const avg = done.length ? (done.reduce((s, q) => s + (q.score || 0), 0) / done.length).toFixed(1) : '--';
    dr.querySelector('#iv-panel').innerHTML =
      '<h4>面试题目列表</h4>' +
      '<div class="iv-stat-grid"><div><b>' + done.length + '</b><span>已答</span></div><div><b>' + IV.queue.length + '</b><span>总题数</span></div><div><b>' + avg + '</b><span>平均分</span></div></div>' +
      '<div class="iv-q-list">' + IV.queue.map((it, i) =>
        '<button class="iv-q ' + (i === IV.cur ? 'cur' : '') + '" data-q="' + i + '"><span class="no">' + (i + 1) + '</span>' +
        '<span class="nm">' + esc(it.q.stem.replace('【AI 补生成】', '')) + '</span>' +
        (it.done ? '<span class="score-chip ' + DB.scoreBand(it.score) + '">' + it.score + '</span>' : '<span class="score-chip none">--</span>') + '</button>').join('') +
      '</div>' +
      '<p class="muted small mt12">点击已答题可回看该题的得分与你的回答。</p>';
    dr.classList.remove('collapsed');
    $$('#iv-panel [data-q]').forEach(b => b.onclick = () => {
      const it = IV.queue[+b.dataset.q];
      if (!it.done) { toast('该题尚未完成'); return; }
      openModal('<div class="sheet-title">第 ' + (+b.dataset.q + 1) + ' 题 · ' + DB.dimName(it.q.dimId) + '</div>' +
        '<p class="small" style="font-weight:600;margin:6px 0">' + esc(it.q.stem) + '</p>' +
        '<div class="row" style="gap:8px;margin-bottom:8px"><span class="score-chip ' + DB.scoreBand(it.score) + '">' + it.score + ' / 10</span>' + (it.unanswered ? '<span class="tag bad">超时未作答</span>' : '') + (it.aiGen ? '<span class="tag gen">AI 补生成</span>' : '') + '</div>' +
        (it.chain.length ? '<div class="replay-list">' + it.chain.map((c, i2) => '<div class="replay-item me"><div class="who">' + (i2 === 0 ? '你的回答' : '追问回答 ' + i2) + '</div><div class="txt">' + esc(c) + '</div></div>').join('') + '</div>' : '') +
        '<p class="muted small mt8">' + esc(it.comment || '') + '</p>' +
        '<button class="btn block mt12" data-x="close2">关闭</button>');
      $('[data-x=close2]').onclick = closeModal;
    });
  }

  /* ================= 报告生成 / 报告（含重新生成，结论 114） ================= */
  function renderGenerating() {
    renderTopbar(null);
    $('#page').innerHTML = '<div class="card gen-wait"><div class="ring-spin"></div><div class="t">正在生成报告…</div>' +
      '<div class="d">正在综合逐题评分与 6 个维度计算结果，通常需要十几秒（演示约 2 秒）。<br>报告同步生成、不做轮询任务。</div></div>';
    setTimeout(() => {
      if (!IV) { go('/records'); return; }
      const rec = DB.buildReportFromSession(IV);
      ivClear();
      go('/report?id=' + rec.id);
    }, 2000);
  }
  function renderIvReport(params) {
    const rec = DB.interviewRecords.find(r => r.id === params.id);
    if (!rec) { go('/records'); return; }
    renderTopbar({ title: '面试报告', back: '/records' });
    $('#page').innerHTML = DB.renderReportHTML(rec, {});
    /* 综合评分圆环描边入场动画 */
    const ring = $('#page .ring-wrap circle:nth-of-type(2)');
    if (ring) {
      const target = ring.getAttribute('stroke-dashoffset');
      const c = ring.getAttribute('stroke-dasharray');
      ring.style.transition = 'none';
      ring.setAttribute('stroke-dashoffset', c);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ring.style.transition = 'stroke-dashoffset 1s cubic-bezier(.3,.7,.3,1)';
        ring.setAttribute('stroke-dashoffset', target);
      }));
    }
    bindReportActions(rec);
  }
  function bindReportActions(rec) {
    $$('#page [data-act]').forEach(b => b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'drill-kp') { go('/drill?kp=' + b.dataset.kp); }
      else if (act === 'rpt-records') { go('/records'); }
      else if (act === 'rpt-again') { go('/interview'); }
      else if (act === 'rpt-replay') {
        const list = rec.transcript && rec.transcript.length ? rec.transcript :
          rec.questions.map(q => ({ role: 'ai', text: q.stem })).flatMap((m, i) => [m, { role: 'me', text: rec.questions[i].studentAnswer || '（未作答）' }]);
        openModal('<div class="sheet-title">面试回放</div><p class="sheet-sub">本场问答记录（题干为当次快照）</p><div class="replay-list">' +
          list.map(m => '<div class="replay-item ' + (m.role === 'me' ? 'me' : '') + '"><div class="who">' + (m.role === 'me' ? '我' : '面试官') + '</div><div class="txt">' + esc(m.text) + '</div></div>').join('') +
          '</div><button class="btn block mt12" data-x="close2">关闭</button>');
        $('[data-x=close2]').onclick = closeModal;
      } else if (act === 'rpt-regen') {
        confirmDialog({
          title: '重新生成报告？', text: '将按本场已落库的逐题评分重新汇总生成，覆盖式替换原报告；老师跟进备注为独立数据，不受影响。', okText: '重新生成',
          onOk: () => {
            toast('正在重新生成报告…');
            setTimeout(() => { DB.regenerateReport(rec); toast('报告已重新生成（覆盖原报告）', 'good'); renderIvReport({ id: rec.id }); }, 1500);
          }
        });
      }
    });
  }

  /* ================= 面试记录 ================= */
  function renderRecords() {
    renderTopbar({ title: '面试记录', back: '/profile' });
    const recs = DB.interviewRecords.filter(r => r.studentId === AUTH.user.id);
    const total = recs.length;
    const avg = total ? (recs.reduce((s, r) => s + r.totalScore, 0) / total).toFixed(1) : '--';
    const best = total ? Math.max(...recs.map(r => r.totalScore)) : '--';
    const dur = recs.reduce((s, r) => s + r.durationSec, 0);
    const sameTpl = recs.filter(r => r.reportReady).sort((a, b) => a.at - b.at);
    $('#page').innerHTML =
      '<div class="rec-stats">' +
      '<div class="card"><b>' + total + '</b><span>面试总次数</span></div>' +
      '<div class="card"><b>' + avg + '</b><span>平均分数（跨模板粗略汇总）</span></div>' +
      '<div class="card"><b>' + best + '</b><span>最高分数</span></div>' +
      '<div class="card"><b>' + DB.fmtClock(dur) + '</b><span>累计时长</span></div></div>' +
      (sameTpl.length >= 2 ? '<div class="card"><h3>同模板成绩走势</h3><div class="sparkline">' +
        sameTpl.map(r => '<div class="pt"><b class="small">' + r.totalScore.toFixed(1) + '</b><div class="bar" style="height:' + (r.totalScore * 4) + 'px"></div><span>' + DB.fmtMD(r.at).slice(0, 5) + '</span></div>').join('') +
        '</div><div class="trend-note">趋势对比仅同模板成绩可比，跨模板显示「暂无可比记录」</div></div>' : '') +
      '<div class="card">' +
      (total ? recs.map(r =>
        '<div class="rec-item" style="cursor:default">' +
        '<div class="rec-score ' + (r.reportReady ? DB.scoreBand(r.totalScore) : 'none') + '" data-rec="' + r.id + '" style="cursor:pointer">' + (r.reportReady ? r.totalScore.toFixed(1) : '--') + '<span>分</span></div>' +
        '<div class="rec-info" data-rec="' + r.id + '" style="cursor:pointer"><div class="t">' + esc(r.tplName) + (r.downgraded ? '<span class="tag warn">降级评分</span>' : '') + (r.aiGenCount ? '<span class="tag gen">AI 补生成 ' + r.aiGenCount + ' 题</span>' : '') + '</div>' +
        '<div class="m">' + DB.fmtDT(r.at) + ' · ' + esc(r.subName) + ' · ' + DB.DIFFS[r.diff] + ' · ' + r.actual + '/' + r.planned + ' 题 · ' + DB.fmtClock(r.durationSec) + '</div></div>' +
        '<div class="row" style="gap:6px">' +
        (r.reportReady ? '<button class="btn tiny primary" data-rec="' + r.id + '">查看报告</button>' : '<button class="btn tiny warn" data-gen="' + r.id + '">生成报告</button>') +
        '<button class="btn tiny" data-again="1">再来一次</button></div>' +
        '</div>').join('') : '<div class="center" style="padding:30px 0"><div class="muted">还没有完成过面试</div><button class="btn primary mt16" data-nav="/interview">开始第一场面试</button></div>') +
      '</div>';
    $$('[data-rec]').forEach(el => el.onclick = () => { go('/report?id=' + el.dataset.rec); });
    $$('[data-gen]').forEach(b => b.onclick = () => {
      const rec = DB.interviewRecords.find(r => r.id === b.dataset.gen);
      confirmDialog({
        title: '生成本场报告？', text: '该场面试记录与逐题评分已落库，因生成失败暂缺报告。此操作属于首次生成，不是重新生成。', okText: '生成报告',
        onOk: () => {
          toast('正在生成报告…');
          setTimeout(() => { DB.buildReportFromRecord(rec); toast('报告已生成', 'good'); go('/report?id=' + rec.id); }, 1800);
        }
      });
    });
    $$('[data-again]').forEach(b => b.onclick = () => { go('/interview'); });
  }

  /* ================= 我的 ================= */
  function renderProfile() {
    renderTopbar({ title: '我的' });
    const u = AUTH.user;
    const avatar = u.avatar
      ? '<div class="avatar-block"><img src="' + u.avatar + '" alt=""></div>'
      : '<div class="avatar-block">' + esc(u.nickname.slice(0, 1)) + '</div>';
    $('#page').innerHTML =
      '<div class="profile-head">' + avatar +
      '<div class="grow"><b style="font-size:17px">' + esc(u.nickname) + '</b>' +
      '<div class="muted small mt8">' + DB.maskPhone(u.phone) + (u.email ? ' · ' + esc(u.email) : '') + ' · ' + esc(u.gender) + '</div></div>' +
      '<button class="btn tiny" id="pf-edit">编辑资料</button></div>' +
      '<div class="menu-group">' +
      '<button class="menu-item" data-nav="/study"><span class="mi-ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('book', 17) + '</span>学习记录<span class="val muted small">跳转流水 · 已学课程 · 练习概览</span>' + ic('right', 16) + '</button>' +
      '<button class="menu-item" data-nav="/records"><span class="mi-ic" style="background:#f3e8ff;color:#9333ea">' + ic('doc', 17) + '</span>面试记录<span class="val muted small">' + DB.interviewRecords.length + ' 场</span>' + ic('right', 16) + '</button>' +
      '<button class="menu-item" data-nav="/wrongbook"><span class="mi-ic" style="background:var(--danger-bg);color:var(--bad)">' + ic('warn', 17) + '</span>错题本<span class="val muted small">待复习 ' + DB.wrongPending().length + '</span>' + ic('right', 16) + '</button>' +
      '</div>' +
      '<div class="menu-group">' +
      '<button class="menu-item" id="pf-phone"><span class="mi-ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('lock', 17) + '</span>更换手机号<span class="val">' + DB.maskPhone(u.phone) + '</span>' + ic('right', 16) + '</button>' +
      '<button class="menu-item" id="pf-pwd"><span class="mi-ic" style="background:#fff3e0;color:var(--mid)">' + ic('edit', 17) + '</span>修改密码<span class="val muted small">需校验旧密码</span>' + ic('right', 16) + '</button>' +
      '<button class="menu-item" id="pf-agree"><span class="mi-ic" style="background:#f0f2f8;color:var(--muted)">' + ic('doc', 17) + '</span>用户协议</button>' +
      '<button class="menu-item" id="pf-privacy"><span class="mi-ic" style="background:#f0f2f8;color:var(--muted)">' + ic('doc', 17) + '</span>隐私政策</button>' +
      '</div>' +
      '<div class="menu-group">' +
      THIRD_PARTIES.map(p => {
        const bound = !!u.bindings[p.key];
        return '<div class="menu-item" style="cursor:default"><span class="mi-ic" style="background:#eef1f8;color:#414958">' + ic('user', 17) + '</span>' + p.name +
          '<span class="val muted small">' + (bound ? '已绑定' : '未绑定') + '</span>' +
          '<button class="btn tiny ' + (bound ? 'danger' : 'primary') + '" data-bind="' + p.key + '" style="margin-left:8px">' + (bound ? '解绑' : '绑定') + '</button></div>';
      }).join('') +
      '</div>' +
      '<button class="btn danger block" id="pf-logout">退出登录</button>';
    $('#pf-edit').onclick = () => {
      const sheet = openModal('<div class="sheet-title">编辑资料</div>' +
        '<div class="field"><label>昵称（必填）</label><input type="text" id="pf-nick" maxlength="12" value="' + esc(u.nickname) + '"></div>' +
        '<div class="field"><label>邮箱（可编辑；无验证通道，已知限制照云枢保留）</label><input type="text" id="pf-email" value="' + esc(u.email || '') + '"></div>' +
        '<div class="field"><label>性别</label><div class="row" style="gap:14px">' +
        ['男', '女', '保密'].map(g => '<label class="check-line"><input type="radio" name="pf-gender" class="checkbox" value="' + g + '" ' + (u.gender === g ? 'checked' : '') + '>' + g + '</label>').join('') + '</div></div>' +
        '<div class="field"><label>头像（JPG/PNG，建议 200×200，只校验不裁剪）</label><input type="file" id="pf-avatar" accept="image/jpeg,image/png"></div>' +
        '<div id="pf-avatar-preview"></div>' +
        '<div class="sheet-actions"><button class="btn" data-x="c">取消</button><button class="btn primary" id="pf-save">保存</button></div>');
      $('[data-x=c]', sheet).onclick = closeModal;
      $('#pf-avatar').onchange = e => {
        const f = e.target.files[0];
        if (!f) return;
        if (!['image/jpeg', 'image/png'].includes(f.type)) { toast('仅支持 JPG/PNG（10008）', 'bad'); return; }
        if (f.size > 2 * 1024 * 1024) { toast('文件过大（10008）', 'bad'); return; }
        const reader = new FileReader();
        reader.onload = () => { $('#pf-avatar-preview', sheet).innerHTML = '<div class="avatar-block" style="margin:4px auto"><img src="' + reader.result + '"></div>'; $('#pf-avatar-preview', sheet).dataset.src = reader.result; };
        reader.readAsDataURL(f);
      };
      $('#pf-save', sheet).onclick = () => {
        const nick = $('#pf-nick', sheet).value.trim();
        if (!nick) { toast('昵称不能为空', 'bad'); return; }
        u.nickname = nick;
        u.email = $('#pf-email', sheet).value.trim();
        const g = $('input[name=pf-gender]:checked', sheet);
        if (g) u.gender = g.value;
        const src = $('#pf-avatar-preview', sheet).dataset.src;
        if (src) u.avatar = src;
        closeModal(); toast('已保存', 'good'); renderProfile();
      };
    };
    $('#pf-phone').onclick = () => {
      const sheet = openModal('<div class="sheet-title">更换手机号</div>' +
        '<p class="sheet-sub">需旧号与新号双重验证码确认；改绑成功后当前登录立即失效，需重新登录。</p>' +
        '<div class="field"><label>当前手机号 ' + DB.maskPhone(u.phone) + ' 的验证码</label><div class="input-wrap"><input type="tel" id="mb-old" maxlength="6" placeholder="6 位验证码"><button class="suffix-btn" id="mb-old-send">获取验证码</button></div></div>' +
        '<div class="field"><label>新手机号</label><input type="tel" id="mb-new" maxlength="11" placeholder="11 位手机号"></div>' +
        '<div class="field"><label>新手机号验证码</label><div class="input-wrap"><input type="tel" id="mb-new-code" maxlength="6" placeholder="6 位验证码"><button class="suffix-btn" id="mb-new-send">获取验证码</button></div></div>' +
        '<div class="sheet-actions"><button class="btn" data-x="c">取消</button><button class="btn primary" id="mb-ok">确认改绑</button></div>');
      $('[data-x=c]', sheet).onclick = closeModal;
      bindSend($('#mb-old-send', sheet), () => u.phone, 60);
      bindSend($('#mb-new-send', sheet), () => $('#mb-new', sheet).value, 60);
      $('#mb-ok', sheet).onclick = () => {
        const nw = $('#mb-new', sheet).value.trim();
        if (!/^1[3-9]\d{9}$/.test(nw)) { toast('新手机号格式不正确', 'bad'); return; }
        if (!/^\d{6}$/.test($('#mb-old', sheet).value) || !/^\d{6}$/.test($('#mb-new-code', sheet).value)) { toast('请填写两个验证码', 'bad'); return; }
        closeModal();
        confirmDialog({
          title: '改绑成功', text: '手机号已更新为 ' + DB.maskPhone(nw) + '。该账号所有已有访问令牌已立即失效，请重新登录。', okText: '重新登录',
          onOk: () => { u.phone = nw; doLogout(); }
        });
      };
    };
    $('#pf-pwd').onclick = () => {
      const sheet = openModal('<div class="sheet-title">修改密码</div>' +
        '<div class="field"><label>旧密码</label><input type="password" id="pw-old" placeholder="必须校验旧密码"><div class="err" id="pw-old-err">旧密码错误（20003）</div></div>' +
        '<div class="field"><label>新密码（6–20 位）</label><input type="password" id="pw-new"><div class="err" id="pw-new-err">密码长度需为 6–20 位</div></div>' +
        '<div class="field"><label>确认新密码</label><input type="password" id="pw-new2"><div class="err" id="pw-new2-err">两次输入不一致</div></div>' +
        '<div class="sheet-actions"><button class="btn" data-x="c">取消</button><button class="btn primary" id="pw-ok">确认修改</button></div>');
      $('[data-x=c]', sheet).onclick = closeModal;
      $('#pw-old-err', sheet).style.display = 'none';
      const savedPwd = LS.get('qy_pwd') || '123456';
      const normInput = s => String(s || '').replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).trim();
      $('#pw-ok', sheet).onclick = () => {
        let ok = true;
        const oldOk = normInput($('#pw-old', sheet).value) === savedPwd;
        $('#pw-old-err', sheet).style.display = oldOk ? 'none' : 'block';
        if (!oldOk) ok = false;
        const nOk = $('#pw-new', sheet).value.length >= 6 && $('#pw-new', sheet).value.length <= 20;
        $('#pw-new-err', sheet).style.display = nOk ? 'none' : 'block';
        if (!nOk) ok = false;
        const sOk = $('#pw-new', sheet).value === $('#pw-new2', sheet).value;
        $('#pw-new2-err', sheet).style.display = sOk ? 'none' : 'block';
        if (!sOk) ok = false;
        if (!ok) return;
        LS.set('qy_pwd', $('#pw-new', sheet).value);
        closeModal();
        confirmDialog({ title: '修改成功', text: '改密成功后，该账号已有的访问令牌已全部立即失效，请重新登录。', okText: '重新登录', onOk: doLogout });
      };
    };
    $('#pf-agree').onclick = () => showDoc('user');
    $('#pf-privacy').onclick = () => showDoc('privacy');
    $$('[data-bind]').forEach(b => b.onclick = () => {
      const party = THIRD_PARTIES.find(p => p.key === b.dataset.bind);
      if (u.bindings[party.key]) {
        confirmDialog({ title: '解绑 ' + party.name + '？', text: '解绑后将无法通过 ' + party.name + ' 免密登录。', okText: '解绑', danger: true, onOk: () => { delete u.bindings[party.key]; toast('已解绑'); renderProfile(); } });
      } else {
        thirdPartyModal(party, () => { toast('绑定成功', 'good'); renderProfile(); });
      }
    });
    $('#pf-logout').onclick = () => confirmDialog({ title: '退出登录？', text: '退出后需要重新登录；进行中的面试与练习进度保存在本机。', okText: '退出', danger: true, onOk: doLogout });
  }
  function doLogout() {
    AUTH.ok = false; AUTH.guest = false; AUTH.user = null;
    go('/login');
  }

  /* ================= 学习记录 ================= */
  function renderStudy() {
    renderTopbar({ title: '学习记录', back: '/profile' });
    const u = AUTH.user.id;
    const days = DB.last7Days();
    const max = Math.max(1, ...days.map(d => d.count));
    const acc = DB.accuracyOf(u);
    const myJumps = DB.jumpLog.filter(j => j.studentId === u);
    const myLearned = DB.learned.filter(l => l.studentId === u);
    const grouped = {};
    myLearned.forEach(l => { (grouped[l.routeId] = grouped[l.routeId] || []).push(l); });
    $('#page').innerHTML =
      '<div class="card"><h3>练习概览（近 7 天）</h3>' +
      '<div class="chart7">' + days.map(d =>
        '<div class="col' + (d.today ? ' today' : '') + '"><span class="v">' + (d.count || '') + '</span><div class="bar" style="height:' + Math.round(d.count / max * 72 + 3) + 'px"></div><span class="v">' + d.label + '</span></div>').join('') + '</div>' +
      '<div class="ov-grid" style="grid-template-columns:repeat(4,1fr)">' +
      '<div><b>' + DB.practiceRecords.length + '</b><span>累计练习题数</span></div>' +
      '<div><b>' + DB.practiceDays() + '</b><span>累计练习天数</span></div>' +
      '<div><b>' + DB.streakDays() + '</b><span>连续学习天数</span></div>' +
      '<div><b>' + (acc == null ? '--' : acc + '%') + '</b><span>练习正确率</span></div></div>' +
      '<p class="muted small mt12">练习正确率按作答次数统计、含重复练习，不等于一次通过率；正确率的分母不含跳过与判分失败。连续学习天数：截至昨日连续每日至少一次有效作答，中断即重计。</p></div>' +
      '<div class="card"><h3>已学课程（' + myLearned.length + ' 个条目）</h3>' +
      (myLearned.length
        ? '<div class="learn-group">' + Object.keys(grouped).map(rid => {
          const r = DB.routeOf(rid);
          return '<div class="g-title">' + (r ? r.icon + ' ' + esc(r.name) : '（路线已删除）') + '</div>' + grouped[rid].map(l => {
            const c = DB.courseOf(l.courseId);
            return '<div class="learn-chip"><span>' + esc(c.title) + '</span><button data-unlearn="' + rid + '|' + l.courseId + '">取消勾选</button></div>';
          }).join('');
        }).join('') +
        '<p class="muted small mt8">跨路线汇总按「条目」计：同一门课被多条路线引用时各计一次，因此总数可能大于你看过的视频数。</p></div>'
        : '<p class="muted small">还没有勾选过「已学」。在路线课程列表里勾选即可（仅自述计数，不参与任何判定）。</p>') +
      '</div>' +
      '<div class="card"><h3>B 站跳转流水</h3>' +
      (myJumps.length ? myJumps.map(j => {
        const c = DB.courseOf(j.courseId);
        const r = DB.routeOf(j.routeId);
        return '<div class="jump-row"><div class="row between"><span class="course-n">' + esc(c.title) + '</span><span class="muted small">当日第 ' + j.nth + ' 次</span></div>' +
          '<div class="path">' + (r ? esc(r.name) : '--') + ' · ' + DB.fmtDT(j.t) + '</div></div>';
      }).join('') + '<p class="muted small mt8">跳转记录仅用于「你点开过 N 次」提示与后台流水查询，不进任何统计指标。</p>'
        : '<p class="muted small">还没有跳转记录。在路线课程条目上点「去学习」即可产生记录。</p>') +
      '</div>';
    $$('#page [data-unlearn]').forEach(b => b.onclick = () => {
      const [rid, cid] = b.dataset.unlearn.split('|');
      const idx = DB.learned.findIndex(l => l.studentId === u && l.routeId === rid && l.courseId === cid);
      if (idx >= 0) DB.learned.splice(idx, 1);
      toast('已取消勾选（无需确认，可重新勾选）');
      renderStudy();
    });
  }

  /* ---------------- 全局点击委托 ---------------- */
  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { go(nav.dataset.nav); return; }
    const doc = e.target.closest('[data-doc]');
    if (doc) { showDoc(doc.dataset.doc); }
  });

  /* ---------------- 启动 ---------------- */
  const ROUTES = {
    '/login': renderLogin, '/register': renderRegister, '/forgot': renderForgot,
    '/home': renderHome,
    '/route': renderRoute,
    '/quiz': renderQuizHub, '/stage': renderStage, '/practice': renderPractice,
    '/wrongbook': renderWrongbook, '/drill': renderDrill,
    '/interview': renderIvConfig, '/session': renderIvSession, '/generating': renderGenerating,
    '/report': renderIvReport, '/records': renderRecords, '/profile': renderProfile, '/study': renderStudy
  };
  window.addEventListener('hashchange', navigate);
  navigate();
})();
