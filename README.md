# QingClaw — 无人车车队智能管理系统

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.5-brightgreen)](https://spring.io/projects/spring-boot)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs)](https://vuejs.org)
[![Java](https://img.shields.io/badge/Java-17-orange)](https://openjdk.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

QingClaw 是一套面向无人车运营场景的车队管理平台，提供车队监控、调度派单、故障诊断、AI 辅助决策、数据分析可视化等完整能力，覆盖 PC 管理端与移动端。

## 架构总览

```
┌─────────────────┐  ┌─────────────────┐
│  PC Admin (Web) │  │  Phone (Mobile) │
│  Vue 3 + Vite   │  │  Vue 3 + Vite   │
└────────┬────────┘  └────────┬────────┘
         │                    │
         └──────────┬─────────┘
                    │ HTTP / WebSocket
              ┌─────▼─────┐
              │ claw-server│
              │ Spring Boot│
              └─────┬─────┘
                    │
         ┌──────────┼──────────┐
   ┌─────▼─────┐ ┌──▼───┐ ┌───▼──────┐
   │   MySQL   │ │ Redis│ │ 智谱 GLM │
   └───────────┘ └──────┘ └──────────┘
```

## 功能模块

| 模块 | 说明 |
|------|------|
| **车队监控** | 实时地图追踪车辆位置（Leaflet），状态可视化 |
| **调度派单** | 任务创建、分配、执行全流程管理 |
| **故障诊断** | 车辆故障采集、分级、处理闭环 |
| **AI 助手** | 接入智谱 GLM，自然语言查询车队数据、生成分析建议 |
| **数据分析** | ECharts 图表仪表盘，运营指标可视化 |
| **订单管理** | 订单全生命周期跟踪 |
| **场景管理** | 运营场景与站点配置 |
| **国际化** | 多语言支持 (i18n) |
| **报告导出** | 一键生成 Word 报告 |

## 技术栈

### 后端 (`claw-server`)

| 技术 | 用途 |
|------|------|
| Spring Boot 3.2.5 | 基础框架 |
| Spring Security + JWT | 认证鉴权 |
| MyBatis Plus | ORM |
| Druid | 连接池与监控 |
| Flyway | 数据库版本管理 |
| WebSocket + STOMP | 实时推送 |
| Redis | 缓存 |

### PC 管理端 (`PC20260426`)

| 技术 | 用途 |
|------|------|
| Vue 3 + Composition API | 前端框架 |
| TypeScript | 类型安全 |
| Pinia | 状态管理 |
| Element Plus | UI 组件库 |
| Tailwind CSS | 样式 |
| ECharts | 图表可视 |
| Leaflet | 地图 |
| @xenova/transformers | 本地 AI 推理 |

### 移动端 (`Phone20260423`)

| 技术 | 用途 |
|------|------|
| Vue 3 + Vite | 前端框架 |
| Express | Node.js 服务端 |
| WebSocket | 实时通信 |

## 快速开始

### 前置条件

- JDK 17+
- Node.js 18+
- Docker & Docker Compose
- Maven 3.8+

### 1. 启动基础设施

```bash
# 复制环境变量模板
cp .env.example .env
# 编辑 .env 填入真实的密钥和密码

# 启动 MySQL
docker-compose up -d mysql
```

### 2. 启动后端

```bash
cd claw-server
./mvnw spring-boot:run
```

服务运行在 `http://localhost:8080`。

### 3. 启动 PC 管理端

```bash
cd PC20260426
npm install
npm run dev
```

访问 `http://localhost:5173`。

### 4. 启动移动端

```bash
cd Phone20260423
npm install
npm start
```

## 环境变量

参见 `.env.example`，关键配置项：

| 变量 | 说明 |
|------|------|
| `JWT_SECRET` | JWT 签名密钥（≥32 字符） |
| `GLM_API_KEY` | 智谱 GLM API 密钥 |
| `MYSQL_USERNAME` / `MYSQL_PASSWORD` | 数据库凭据 |
| `CORS_ORIGINS` | 允许的前端源 |

## 项目结构

```
feat-android-voice-to-text-ranking/
├── claw-server/          # Spring Boot 后端
│   ├── src/main/java/com/claw/
│   └── src/main/resources/db/migration/
├── PC20260426/           # PC 管理端 (Vue 3)
│   └── src/views/        # 页面模块
├── Phone20260423/        # 移动端 (Vue 3 + Express)
├── docker-compose.yml    # 容器编排
└── .env.example          # 环境变量模板
```

## 许可证

MIT License
