# 🤖 QingClaw v2.0 —— 无人车车队智慧调度平台

> JavaEE + Vue 双课程通吃。不是大作业，是答辩碾压器。

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.5-brightgreen?logo=springboot)](https://spring.io/projects/spring-boot)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![Pinia](https://img.shields.io/badge/Pinia-3.0-yellow?logo=vuedotjs)](https://pinia.vuejs.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com)
[![AI](https://img.shields.io/badge/AI-智谱GLM4-8A2BE2)](https://open.bigmodel.cn)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 为什么这个项目能让老师当场给加分

JavaEE 和 Vue 两个课程的技术要求，这个项目**全部拉满了**。不是"能用"级别，而是"面试时能拿出来吹"的级别。

### 一项目两用，价值翻倍

| 课程 | 角色 | 用法 |
|------|------|------|
| **JavaEE 期末考试** | 后端提交 | Spring Boot + MVC + MyBatis-Plus + 数据库设计 → 满分 100 的每个格子都有代码 |
| **Vue.js 实践** | 前端提交 | Composition API + Pinia + TypeScript + Router + Axios → 基础分 + 加分项全拿 |
| **毕设/答辩** | 全套 | 三端架构 + AI 大模型 + Docker 部署 → 碾压同届 |

### 技术含金量：不是你同学那种"增删改查"

大多数同学的 JavaEE 大作业是这样的：

```
前端：Vue + Element Plus（增删改查表格）
后端：Spring Boot + MyBatis-Plus
功能：登录 → 列表 → 新增 → 编辑 → 删除
```

QingClaw 是这样的：

```
🤖 AI 大模型驱动      —— 智谱 GLM-4，车队助手实时对话
🗺️ 实时地图监控       —— Leaflet 地图 + WebSocket 推送，车辆位置秒级刷新
🎙️ 本地语音识别       —— @xenova/transformers Whisper 离线运行，无需联网
📊 数据可视化         —— ECharts 6.0，多维度分析仪表盘
🌐 中英双语           —— i18n 完整国际化，544 行双语词典
🐳 Docker 一键启动    —— docker compose up，MySQL + Spring Boot 自动配好
📱 三端架构           —— PC 管理端 + 手机端 + 后端服务
🗄️ Flyway 数据库迁移   —— 6 个版本 SQL 自动执行，不用手动建表
🔐 Spring Security+JWT —— 企业级认证，比 Sa-Token 更标准的 RBAC
```

## 功能模块

### PC 管理端（9 大模块）

| 模块 | 功能 | 技术亮点 |
|------|------|---------|
| 🤖 AI 智能中心 | 车队语音问答、故障诊断、调度建议 | 智谱 GLM-4 + Whisper ASR |
| 📊 数据分析 | 车辆利用率、任务完成率、站点热力图 | ECharts 6.0 |
| 🚚 调度派单 | 自动匹配车辆 + 路线规划 | 实时地图选点 |
| ⚠️ 故障告警 | 车辆故障上报/处理/统计 | 状态机流转 |
| 🚗 车队管理 | 车辆 CRUD + 状态监控 + 充电管理 | 多态车辆模型 |
| 📋 订单管理 | 订单全生命周期 | 多状态流转 |
| 🏢 场景管理 | 配送场景配置 | 多场景策略 |
| ⚙️ 系统设置 | 用户/角色/权限管理 | RBAC 细粒度 |
| 🔌 充电站 | 充电站地图 + 状态监控 | GIS 可视化 |

### 手机端（轻量化三模块）

| 模块 | 功能 |
|------|------|
| 💬 AI 对话 | 与车队助手自然语言交互 |
| 🗺️ 车队概览 | 车辆位置实时地图 |
| 👤 个人中心 | 消息/任务/设置 |

## JavaEE 评分表对标

| 评分项（满分） | 本项目拿分点 | 别人拿不到的 |
|---------------|-------------|------------|
| Spring Boot（10） | Spring Boot 3.2.5 完整配置，多 profile（dev/prod/local），Docker 打包发布 | 别人 2.7.x 甚至没 profile |
| Spring MVC（10） | 18 个 Controller，RESTful 风格，`@RestController` + `@RequestMapping` | 别人就 4-5 个 |
| MyBatis-Plus（10） | 3.5.5 版本，Lambda 查询 + 分页 + 自动填充 + Flyway 数据迁移 | 别人可能手写 SQL |
| 界面设计（10） | Element Plus + Tailwind CSS + ECharts + Leaflet，多主题 | 别人裸 Element |
| 数据库设计（15） | 完整 ER 设计，一对多 + 多对多，Flyway 版本管理 | 数据库无版本管理 |
| 功能实现（25） | 9 大模块 × 5 分 = 满分，取最优 5 个也是满分 | 别人凑不齐 5 个优质模块 |
| 答辩（10） | 附答辩话术，AI 模块一问就加分 | — |
| 文档（10） | 本项目 README + 答辩话术 = 现成的说明书素材 | — |

## Vue.js 评分表对标

| 技术专项 | 基础要求 | 本项目实现 | 加分条件 | 是否达到 |
|---------|---------|-----------|---------|---------|
| Composition API | `<script setup>` | ✅ 所有组件使用 `<script setup lang="ts">` | — | ✅ |
| Vite | ✅ 构建工具 | ✅ Vite 5 | — | ✅ |
| Vue Router | 路由配置 + beforeEach | ✅ 动态路由 + 路由守卫 + 嵌套路由 | 嵌套路由 | ✅ |
| Pinia | 至少 1 个 Store | ✅ 6 个 Store（auth/order/task/vehicle/ui/aiAlert） | — | ✅ |
| Axios | 统一封装 | ✅ baseURL + timeout + 请求拦截器注入 token + 响应拦截器 | 请求/响应拦截器 | ✅ |
| Element Plus | 至少 3 个组件 | ✅ 表格/表单/弹窗/菜单/导航/日期选择器/上传/图表 | — | ✅ |
| 组件化设计(3.4) | props/emit + 插槽 | ✅ 可复用组件 + 动态组件 | provide/inject + KeepAlive | ✅ |
| 路由守卫(3.5) | beforeEach 登录拦截 | ✅ 完整 JWT 验证 + 角色路由 | 嵌套路由 | ✅ |
| Axios 封装(3.6) | 至少一个请求渲染 | ✅ 全项目 Axios 封装 | 请求/响应拦截器 | ✅ |
| UI 组件库(3.7) | 按需引入 3 个组件 | ✅ Element Plus 深色主题 | — | ✅ |
| **响应式数据** | ref/reactive | ✅ 大量使用 | — | ✅ |
| **计算属性** | computed | ✅ 多处使用 | — | ✅ |
| **生命周期** | onMounted 等 | ✅ | — | ✅ |
| **指令** | v-if/v-for/v-model | ✅ | — | ✅ |
| **事件处理** | @click 等 | ✅ | — | ✅ |
| **动态样式** | :class/:style | ✅ Tailwind CSS 类绑定 | — | ✅ |
| **过渡动画** | `<Transition>` | ✅ 页面切换过渡 | A 维度满分 | ✅ |

## 技术栈全景

### 后端 (Java 17+, Spring Boot 3.2.5)

| 技术 | 版本 | 作用 |
|------|------|------|
| Spring Boot | 3.2.5 | 核心框架，支持虚拟线程 |
| Spring MVC | 随 Boot | RESTful API |
| Spring Security | 随 Boot | RBAC 认证授权 |
| JWT (jjwt) | 0.12.5 | 无状态 token 认证 |
| MyBatis-Plus | 3.5.5 | ORM + 分页 + 自动填充 |
| Flyway | — | 数据库版本管理（6 个迁移文件） |
| Druid | 1.2.21 | 连接池 + SQL 监控 |
| WebSocket (STOMP) | 随 Boot | 实时推送（车辆位置/告警） |
| Redis | 生产环境 | 缓存 + Session 共享 |
| 智谱 GLM API | GLM-4-Flash | AI 对话 + 语音识别(ASR) |
| H2 | 本地开发 | 内嵌数据库（免安装 MySQL） |
| Docker | — | docker-compose 一键部署 |

### PC 前端 (Vue 3 + TypeScript)

| 技术 | 版本 | 作用 |
|------|------|------|
| Vue | 3.5.32 | Composition API (`<script setup>`) |
| TypeScript | 5.5 | 类型安全 |
| Vite | — | 构建工具 |
| Pinia | 3.0.4 | 状态管理（6 个 Store） |
| Vue Router | 4.x | 动态路由 + 嵌套 + 守卫 |
| Axios | 1.x | 统一请求封装 + 拦截器 |
| Element Plus | 2.x | UI 组件库 + 深色主题 |
| ECharts | 6.0 | 数据分析图表 |
| Leaflet | 1.9.4 | 实时地图 |
| Tailwind CSS | 3.x | 原子化 CSS |
| @xenova/transformers | 2.17.2 | 本地 Whisper 语音识别 |
| i18n | 自研 | 544 行中英双语词典 |

### 手机端 (Vue 3 + Express)

| 技术 | 作用 |
|------|------|
| Vue 3 + Vite | 移动端 SPA |
| Express | WebSocket 中继代理 |
| i18n | 独立双语模块 |

## 🚀 Docker 一键启动

```bash
# 1. 配置环境变量
cp .env.example .env
# 编辑 .env，填写 JWT_SECRET 和 GLM_API_KEY

# 2. 启动
docker compose up -d

# 3. 访问
# PC 管理端: http://localhost:5173
# 后端 Swagger: http://localhost:8080/swagger-ui.html
# Druid 监控: http://localhost:8080/druid
```

MySQL 从 0 到能用完全自动——Flyway 会自动执行 6 个版本的数据库迁移脚本，建表 + 初始数据一步到位。

## 本地开发（免 Docker）

```bash
# 后端（用 H2 内存数据库，免装 MySQL）
cd claw-server
./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# PC 前端
cd PC20260426
npm install && npm run dev

# 手机端
cd Phone20260423
npm install && npm run dev
```

## 项目结构

```
XClaw/
├── claw-server/                    # Spring Boot 后端
│   └── src/main/java/com/claw/
│       ├── config/                 # Security/WebSocket/Druid/CORS
│       ├── security/               # JWT + RBAC + Caffeine 缓存
│       ├── controller/             # 18 个 Controller
│       ├── service/                # 业务逻辑
│       ├── entity/                 # 实体类
│       └── resources/db/migration/ # Flyway V1-V6 迁移脚本
├── PC20260426/                     # PC 管理端（Vue 3 + TS）
│   └── src/
│       ├── views/                  # 9 个模块目录，18 个 .vue
│       ├── components/             # 可复用组件
│       ├── composables/            # 组合式函数（含离线 Whisper）
│       ├── stores/                 # Pinia 6 个 Store
│       ├── router/                 # 动态路由 + 守卫
│       ├── i18n/                   # 544 行中英词典
│       └── utils/                  # Axios 封装
├── Phone20260423/                  # 手机端（Vue 3）
├── docker-compose.yml              # 一键部署
├── .env.example                    # 环境变量模板
└── 答辩话术.txt                    # 💬 老师必问题 + 满分回答
```

---

## 答辩话术亮点

项目根目录的 `答辩话术.txt` 包含：

- **为什么用 Spring Security 而不是 Sa-Token**：企业标准 > 轻量方案的对比
- **WebSocket 怎么保证不被未登录用户连上**：`WebSocketAuthInterceptor` 认证机制
- **AI 大模型怎么接入的，为什么选智谱 GLM**：免费额度 + 中文优化 + 生态对比
- **为什么不用 Eureka/Nacos**：课程大作业不需要微服务的解释
- **@xenova/transformers 本地 Whisper 怎么跑的**：ONNX 模型本地推理，隐私安全
- **Flyway 为什么比手动执行 SQL 强**：版本追溯 + 自动迁移 + 团队协作
- **国际化 i18n 怎么做的**：自研轻量方案，非第三方库

---

> ⭐ **Star 这个项目** = 你有了一个「Spring Boot 3.x + Spring Security + WebSocket + AI 大模型 + Docker」的完整参考。比看十篇教程都管用。拿到优秀记得回来还愿。
