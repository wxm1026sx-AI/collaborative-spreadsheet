# 协同表格前端骨架

基于 Vue 3 + Composition API + `script setup` + TypeScript 构建，用于承载多人实时协同表格系统的前端框架。

## 启动

```bash
npm install
npm run dev
```

### WebSocket 配置

```bash
cp .env.example .env
```

可在 `.env` 中配置：

- `VITE_WS_URL`：协同服务 WebSocket 地址

## 当前已搭建模块

- 路由入口：`/workspace/:sheetId`
- 全局状态：Pinia（表格状态、协同状态）
- 页面布局：`AppShell`（工具栏/主区域/侧边栏）
- 协同模块：实时连接客户端占位、在线成员面板占位
- 实时通信：WebSocket 生命周期管理（连接、断开、消息发送/接收）
- 表格模块：表格编辑区占位、表格 API 占位

## 目录结构

```txt
src/
  components/layout/            # 应用布局
  router/                       # 路由定义
  views/                        # 页面级组件
  modules/
    spreadsheet/
      components/               # 表格相关 UI
      services/                 # 表格 API 访问层
      store/                    # 表格状态管理
    collaboration/
      components/               # 协同 UI（在线成员等）
      services/                 # 实时通信客户端
      store/                    # 协同状态管理
      types/                    # 协同类型定义
```

## 下一步建议

- 接入真实后端 API 与鉴权
- 用 WebSocket/CRDT 实现单元格增量同步
- 增加冲突处理、操作历史、权限控制
