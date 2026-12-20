// 国仕官网渲染自检：桌面 1440×900 + 手机 390×844，各看坏图、横向溢出、脚本错误、失效锚点。
//
// 用法：
//   python3 -m http.server 8936 --bind 127.0.0.1        # 先在仓库根目录起一个本地服务
//   node check.cjs http://127.0.0.1:8936                # 也可以直接指向线上地址
//
// 依赖：Node ≥ 18、playwright-core（npm install --no-save playwright-core）、本机的 Google Chrome
// （路径不是 macOS 默认位置时用环境变量 CHROME 指定）。有任何一项不过，退出码为 1。
const { chromium } = require('playwright-core');

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) {
  console.error('用法：node check.cjs <地址>，例如 node check.cjs http://127.0.0.1:8936');
  process.exit(2);
}
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pages = [
  { name: '首页', path: '/' },
  { name: '说明页', path: '/down.html' },
];
const viewports = [
  { name: '桌面 1440×900', width: 1440, height: 900 },
  { name: '手机 390×844', width: 390, height: 844 },
];

(async () => {
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  let bad = 0;
  for (const vp of viewports) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'zh-CN' });
    for (const p of pages) {
      const page = await ctx.newPage();
      const problems = [];
      page.on('pageerror', (e) => problems.push('脚本错误：' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') problems.push('控制台错误：' + m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) problems.push(`资源 ${r.status()}：${r.url()}`); });
      await page.goto(base + p.path, { waitUntil: 'networkidle' });
      // 懒加载的图片要滚到才加载：逐屏滚到底再判定
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
          window.scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
      await page.waitForLoadState('networkidle');
      const r = await page.evaluate(() => ({
        title: document.title,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        broken: [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
        anchors: [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')))]
          .filter((h) => h.length > 1 && !document.querySelector(h)),
        // 样式表是否真的生效：至少有一张同源样式表解析出了规则（背景色不可靠——说明页的背景是渐变）
        cssLoaded: [...document.styleSheets].some((sh) => { try { return sh.cssRules.length > 0; } catch { return false; } }),
      }));
      if (r.overflow > 0) problems.push(`横向溢出 ${r.overflow}px`);
      if (r.broken.length) problems.push('图片未加载：' + r.broken.join('、'));
      if (r.anchors.length) problems.push('失效锚点：' + r.anchors.join('、'));
      if (!r.cssLoaded) problems.push('样式表没有生效');
      if (problems.length) bad++;
      console.log(`${bad && problems.length ? '✗' : '✓'} ${vp.name} ${p.name}｜${r.title}${problems.length ? '\n    ' + problems.join('\n    ') : ''}`);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? '有用例未通过' : '全部通过');
  process.exit(bad ? 1 : 0);
})();
