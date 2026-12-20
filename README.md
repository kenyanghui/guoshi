# 国仕官网 · guoshi.aibay.asia

广州国仕教育科技有限公司官网。静态单页，零外部依赖（不引字体、不引 CDN），国内直连可渲染。

线上地址：<https://guoshi.aibay.asia/>

> 接手整个国仕墨匠项目（平台 + 官网）：先读平台仓库的交接说明 <https://github.com/kenyanghui/mojiang/blob/main/HANDOVER.md>。本仓库只是官网静态页。

> Gitee 镜像：<https://gitee.com/kenyanghui/guoshi>（国内访问用；与 GitHub 同一提交，不自动同步）。

## 一个域名，两个角色

`guoshi.aibay.asia` 同时承载官网与「国仕墨匠 · AI 职教教材编写出版平台」：

| 路径 | 由谁提供 | 说明 |
|---|---|---|
| `/`（未登录） | 本仓库的静态页 | 道虾 nginx 直接返回 `/data/guoshi-site/index.html` |
| `/`（已登录，带 `mj_session` Cookie） | 平台 | 反代到平台，登录用户看到工作台 |
| `/site/*` | 本仓库的静态资源 | 样式、脚本、截图 |
| 其余全部路径（`/login`、`/api/*`、`/assets/*` …） | 平台 | 反代到平台 |

这样划分的原因：`*.aibay.asia` 通配证书只覆盖一级子域（没有 `app.guoshi.aibay.asia` 可用），而平台的同源校验按请求 Host 比对，换域名不需要改服务端逻辑。nginx 配置在平台仓库 `mojiang` 的 `deploy/guoshi-aibay.daoxia`。

旧域名 `textbook.aibay.asia` 整站 301 到 `https://guoshi.aibay.asia`（保留原路径）。

## 目录

```
index.html          单页正文
site/site.css       样式
site/site.js        只负责页脚年份
site/favicon.svg    「国」字印章图标
site/shots/         平台界面截图（虚构的演示项目数据）
down.html           上游连不上时的说明页（nginx 内部跳转，直接访问是 404）
```

页面里的平台链接一律写绝对地址 `https://guoshi.aibay.asia/...`，这样本页放在任何路径下（包括 GitHub Pages 的 `/guoshi/`）都能跳对。

## 本地预览与自检

```bash
python3 -m http.server 8936 --bind 127.0.0.1    # 打开 http://127.0.0.1:8936/
```

改动后跑一遍自检（首页与说明页 × 桌面 1440×900 与手机 390×844：无坏图、无横向溢出、无脚本错误、无失效锚点）：

```bash
npm install --no-save playwright-core     # 需要本机装有 Google Chrome；路径不同时用环境变量 CHROME 指定
node check.cjs http://127.0.0.1:8936
```

也可以直接指向线上地址：`node check.cjs https://guoshi.aibay.asia`。

## 发布

```bash
rsync -avz --delete --exclude .git --exclude .DS_Store --exclude README.md --exclude .app-root ./ <道虾 ssh 别名>:/data/guoshi-site/   # 道虾 = aibay.asia 的公网边缘机，别名自行配置
```

只换静态文件，不用 reload nginx。`index.html` 由 nginx 以 `Cache-Control: no-cache` 下发，改完即生效；`/site/` 下的资源带短缓存。

## 内容口径

- **品牌**：公司与品牌是「国仕」（广州国仕教育科技有限公司）；「墨匠」是平台产品名，写作「国仕墨匠」。
- **事实来源**：页面上的功能、数字、流程一律取自平台仓库 `mojiang` 的 `README.md` 与代码（工序定义在 `shared/src/workflow.ts`，知识库数量见 README「数据来源与核校状态」）。不写未经证实的公司信息（成立年份、地址、电话、客户名单等一律不放）。
- **AI 表述**：与平台内置的 AI 红线一致——AI 产出是草案、人工校核后才能定稿、不代写、不承诺出版或申报结果、机器编校只作提示。官网措辞不得越过这几条去承诺效果。
- **备案**：页脚备案号沿用 aibay.asia 域名的备案。
