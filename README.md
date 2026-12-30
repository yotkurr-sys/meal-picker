# 今天吃什么 · 三餐随机选饭 (Meal Picker)

纯原生 HTML / CSS / JS 构建的三餐随机选饭工具（零依赖、无构建步骤）：

- **早 / 午 / 晚餐独立菜单**：按时段自动定位当前餐次，每顿支持抽取 1 次 + 不满意换 1 次。
- **按菜自定义防腻冷却天数**：默认 3 天跨三餐不重样，也可按菜设为 `0天（不限）` 或任意天数。
- **治愈系卡通美食插画**：内置 12 张手绘卡通美食图，支持填写菜品外观特征在线生成、上传相册照片或拍照并永久缓存到本机。
- **iPhone 14 Pro 深度适配 & 电脑原版双栏**：移动端适配灵动岛、底部横条安全区、防输入框自动放大、iOS 底部抽屉弹窗与 PWA 离线主屏幕图标；电脑端保持双栏宽屏布局不变。
- **跨端一键导入 / 分享同步（`#sync=...`）**：点击右上角「🔗 导入 / 分享」，即可生成包含三餐菜单、防腻天数、外观描述与选饭记录的同步链接，发到手机打开（或在 iPhone 主屏幕全屏 App 内粘贴）即可一键覆盖同步或合并导入。

---

## 一、通过 GitHub 免费部署为永久在线网站（手机与电脑随时打开）

上传文件时，请进入 `meal-picker` 文件夹内部，全选里面的所有文件和文件夹（确保 `index.html` 位于 GitHub 仓库根目录）上传至你的 GitHub 仓库，然后任选以下一种上线方式：

### 方案 A：Cloudflare Pages（推荐，与看盘网页一致，国内手机直连快）
1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → 连接你的 GitHub 仓库。
2. 构建设置（Build settings）：
   - **Framework preset**：`None`
   - **Build command**：留空
   - **Build output directory**：填 `/`（或留空即可；注意本项目 `index.html` 在根目录，**不要**填 `public`）
3. 点击 **Save and Deploy**，几十秒后即可获得免费永久的 `https://xxxx.pages.dev` 网址。

### 方案 B：GitHub Pages（纯 GitHub 自带，无需注册其他平台）
1. 打开你的 GitHub 仓库页面 → 点击顶部 **Settings** → 左侧菜单点击 **Pages**。
2. 在 **Build and deployment** 下：
   - **Source**：选 `Deploy from a branch`
   - **Branch**：选 `main`（或 `master`），目录选 `/ (root)`，点击 **Save**。
3. 等待约 1 分钟刷新页面，即可获得 `https://<你的用户名>.github.io/<仓库名>/` 永久在线网址。

### 方案 C：Vercel
1. 登录 Vercel → **Add New Project** → **Import** 你的 GitHub 仓库。
2. 无需修改任何配置（Framework Preset 保持 `Other`，Output Directory 保持默认），直接点击 **Deploy** 即可上线。

---

## 二、iPhone 14 Pro 添加到桌面全屏使用（PWA 离线 App 模式）

1. 用 iPhone 14 Pro 自带的 **Safari 浏览器**打开上面部署好的 `https://...` 网址。
2. 点击 Safari 底部中间的 **「分享」图标**（方框带向上箭头）。
3. 向下滑动菜单，点击 **「添加到主屏幕」** → 点击右上角 **「添加」**。
4. 手机桌面会出现专属手绘饭碗图标 **「今天吃什么」**，点开即为无浏览器地址栏的全屏原生体验，且内置 Service Worker 离线缓存，断网或弱网环境下也能秒开选饭。
