# 🦀 Claw - 浏览器脚本执行器

一个浏览器扩展，可以在任意网页执行自定义 JavaScript 脚本，自动为 DOM 元素标注唯一 ID。

## 技术栈

- **WXT** - 浏览器扩展开发框架 (v0.20.26)
- **React 19** - 侧边栏 UI 框架
- **TypeScript** - 类型安全

## 功能特性

- 在任意网页打开侧边栏（Chrome Side Panel API）
- 自动为所有 DOM 元素添加 `data-claw-id="unique-id"` 属性
- 使用 MutationObserver 监听动态添加的元素并自动标注
- 在侧边栏编写 JavaScript 代码并在页面上下文中执行
- 提供 `claw` 辅助对象，方便通过 ID 选择 DOM 元素
- **Tab 切换自动跟踪** - 侧边栏上下文随 Tab 切换自动更新，显示当前页面 URL 和元素数量
- **不支持页面检测** - 自动识别 `chrome://`、`edge://` 等不支持 content script 的页面

## 项目结构

```
src/
├── types/
│   └── messages.ts              # 消息类型定义
├── utils/
│   └── claw-id.ts               # 唯一 ID 生成器
├── components/
│   ├── CodeEditor.tsx           # 代码编辑器组件
│   ├── OutputPanel.tsx          # 输出显示组件
│   └── ElementList.tsx          # 元素列表组件
└── entrypoints/
    ├── background.ts            # 后台服务 worker（消息中继）
    ├── content.ts               # 内容脚本（DOM 标注）
    ├── claw-main-world.unlisted.ts  # MAIN world 脚本执行器
    └── sidepanel/
        ├── index.html           # 侧边栏 HTML 入口
        ├── main.tsx             # React 入口
        └── App.tsx              # 主应用组件
```

## 通信架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Side Panel │ ←→  │  Background │ ←→  │   Content   │
│  (React 19) │     │   Service   │     │   Script    │
└─────────────┘     └─────────────┘     └─────────────┘
                                              │
                                              ↓ injectScript()
                                      ┌─────────────┐
                                      │  MAIN World │
                                      │ (用户脚本)  │
                                      └─────────────┘
```

**消息流程**:
1. Side Panel → Background (`chrome.runtime.sendMessage`)
2. Background → Content Script (`chrome.tabs.sendMessage`)
3. Content Script → MAIN World (`window.postMessage`)
4. 用户代码在 MAIN world 执行，可访问页面完整 JS 上下文

## claw 辅助对象 API

用户脚本可使用 `claw` 对象操作 DOM：

| 方法 | 说明 |
|------|------|
| `claw.get(id)` | 通过 claw ID 获取单个元素 |
| `claw.getAll()` | 获取所有已标注元素 |
| `claw.getMany(ids)` | 通过多个 ID 获取元素数组 |
| `claw.query(selector)` | CSS 选择器查询 |
| `claw.queryOne(selector)` | CSS 选择器查询单个 |
| `claw.getId(element)` | 获取元素的 claw ID |
| `claw.count()` | 获取已标注元素数量 |
| `claw.findByTag(tagName)` | 按标签名查找元素 |
| `claw.findByText(text, exact?)` | 按文本内容查找元素 |

## 开发命令

```bash
# 安装依赖
npm install

# 开发模式（热更新）
npm run dev

# 生产构建
npm run build

# Firefox 构建
npm run build:firefox

# 打包 zip
npm run zip
```

## 加载扩展到 Chrome

1. 运行 `npm run build`
2. 打开 `chrome://extensions/`
3. 开启 **开发者模式**
4. 点击 **加载已解压的扩展程序**
5. 选择 `.output/chrome-mv3` 目录

## 使用示例

在侧边栏代码编辑器中输入：

```javascript
// 获取已标注元素数量
return claw.count();

// 获取所有按钮元素
const buttons = claw.findByTag('button');
return `找到 ${buttons.length} 个按钮`;

// 查找包含特定文本的元素
const elements = claw.findByText('登录');
return elements.map(el => el.textContent);

// 通过 CSS 选择器查询
const links = claw.query('a[href*="github"]');
return `找到 ${links.length} 个 GitHub 链接`;
```

## 关键文件说明

### [wxt.config.ts](wxt.config.ts)
WXT 配置文件，定义扩展权限、side panel、web_accessible_resources。

### [src/entrypoints/content.ts](src/entrypoints/content.ts)
内容脚本，负责：
- 使用 TreeWalker 遍历 DOM 并标注元素
- MutationObserver 监听动态添加的元素
- 注入 MAIN world 脚本
- 消息转发（Background ↔ MAIN world）

### [src/entrypoints/claw-main-world.unlisted.ts](src/entrypoints/claw-main-world.unlisted.ts)
MAIN world 脚本，负责：
- 接收用户代码并执行
- 创建 `claw` 辅助对象
- 返回执行结果

### [src/entrypoints/background.ts](src/entrypoints/background.ts)
后台服务 worker，负责：
- 设置 side panel 行为
- 消息中继（Side Panel ↔ Content Script）