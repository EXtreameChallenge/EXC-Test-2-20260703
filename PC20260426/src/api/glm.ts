/**
 * 智谱 AI GLM API 模块
 *
 * 代理路径：/glm-api → https://open.bigmodel.cn/api/paas/v4（vite.config.js 配置）
 * API Key：VITE_GLM_API_KEY（.env 中定义）
 * 默认模型：glm-4-flash
 * 遵循 OpenAI 兼容格式
 */

// ===== 类型定义 =====

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface ChatCompletionOptions {
  model?: string
  messages: ChatMessage[]
  stream?: boolean
  temperature?: number
}

const GLM_API_URL = '/glm-api/chat/completions'
const DEFAULT_MODEL = 'glm-4-flash'

// ===== 内部工具函数 =====

/** 获取 API Key */
function getApiKey(): string {
  return import.meta.env.VITE_GLM_API_KEY || ''
}

/** 构建请求头 */
function buildHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getApiKey()}`,
  }
}

/**
 * 从 AI 返回的文本中提取 JSON
 * 支持直接 JSON 字符串和 markdown 代码块包裹的 JSON
 */
function extractJSON<T = any>(text: string): T | null {
  if (!text || typeof text !== 'string') return null

  // 尝试直接解析
  try {
    return JSON.parse(text)
  } catch {
    // 继续尝试其他方式
  }

  // 尝试从 markdown 代码块中提取 JSON
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/)
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1])
    } catch {
      // 继续尝试
    }
  }

  // 尝试找到文本中第一个 { 到最后一个 } 之间的内容
  const firstBrace = text.indexOf('{')
  const lastBrace = text.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1))
    } catch {
      // 继续尝试
    }
  }

  // 尝试找到文本中第一个 [ 到最后一个 ] 之间的内容
  const firstBracket = text.indexOf('[')
  const lastBracket = text.lastIndexOf(']')
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(text.slice(firstBracket, lastBracket + 1))
    } catch {
      // 无法解析
    }
  }

  return null
}

/** 非流式聊天补全，返回文本内容 */
async function requestCompletion(options: ChatCompletionOptions): Promise<string> {
  const response = await fetch(GLM_API_URL, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      model: options.model || DEFAULT_MODEL,
      messages: options.messages,
      stream: false,
      temperature: options.temperature,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(`GLM API 请求失败 (${response.status}): ${errorText || response.statusText}`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error('GLM API 返回格式异常：无法提取文本内容')
  }
  return content
}

/** 非流式聊天补全，返回解析后的结构化 JSON */
async function requestStructuredJSON<T = any>(options: ChatCompletionOptions): Promise<T | null> {
  const text = await requestCompletion(options)
  const result = extractJSON<T>(text)
  if (result === null) {
    console.warn('[glm] 无法从 AI 响应中提取 JSON，原始文本:', text)
  }
  return result
}

// ===== 导出的 API 函数 =====

/**
 * 简单聊天补全，返回文本结果
 *
 * @param prompt 用户输入
 * @param history 对话历史
 * @returns AI 回复文本
 */
export async function chatCompletion(
  prompt: string,
  history: Array<{ role: string; content: string }>
): Promise<string> {
  const messages: ChatMessage[] = [
    ...history.map((h) => ({ role: h.role as ChatMessage['role'], content: h.content })),
    { role: 'user', content: prompt },
  ]

  return requestCompletion({ messages })
}

/**
 * 流式聊天补全，带系统快照上下文
 *
 * @param text 用户输入文本
 * @param history 对话历史
 * @param snapshot 系统快照上下文（车辆、任务、告警等数据）
 * @param onChunk 每次收到流式片段时的回调
 * @param signal 可选的 AbortSignal，用于取消请求
 */
export async function chatCompletionStreamWithSnapshot(
  text: string,
  history: Array<{ role: string; content: string }>,
  snapshot: object,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const systemContent = `你是智能无人车运营管理系统的 AI 助手。你可以查看系统数据快照来辅助回答问题，也可以执行操作。

当前系统数据快照：
${JSON.stringify(snapshot, null, 2)}

规则：
1. 回答要简洁、专业、有针对性
2. 操作指令格式：\`\`\`action\n{"action":"操作类型","params":{...},"confirmText":"操作描述"}\n\`\`\`
3. 每次只执行一个操作
4. **【最重要】用户请求操作时，如果未提供全部必填参数，必须在一条消息中把所有缺失的必填项全部列出来让用户补充，绝对禁止逐个追问。例如用户说"新增维修工单"但没给参数，你应该一次性回复"请提供以下信息：1.车辆ID 2.工单标题 3.优先级（紧急/高/中/低）"，而不是先问车辆ID，等回答后再问标题。不要自行猜测或使用默认值。只有当所有必填参数都明确后，才生成 action 代码块。**
5. 生成 action 前，先用自然语言向用户确认操作意图和参数，例如"我将为您新增一辆车：名称=配送车-01，型号=DM-A1，位置=香江路配送站，是否确认？"
6. **严格禁止使用以下列表之外的操作。如果用户请求的功能不在列表中，必须直接告知用户"暂不支持该操作"并列出可用的相关操作，绝对不要用其他操作来变通替代。例如：用户说"新增告警"但列表中没有addAlert，你必须回复"暂不支持新增告警，目前支持的操作有：确认告警(confirmAlert)、解决告警(resolveAlert)、标记全部已读(readAllAlerts)"，而不能用confirmAlert来变通实现新增。**
7. **不要让用户手动填写ID（如车辆ID、告警ID、工单ID等），ID应由系统自动生成。如果用户需要指定对象，请让用户从系统快照数据中选择（如"请选择车辆名称"而非"请输入车辆ID"），然后在params中传入对应的ID。**

可用操作及必填参数（与用户交流时请用中文描述，action 的 params 中传英文枚举值）：
- addVehicle: name(名称), model(型号), status(状态: 待命/配送中/充电中/故障), battery(电量0-100), location(位置)
- updateVehicle: vehicleId(车辆ID), 以及要修改的字段: name(名称), model(型号), status(状态: 待命/配送中/充电中/故障)
- deleteVehicle: vehicleId(车辆ID)
- updateVehicleStatus: vehicleId(车辆ID), status(新状态: 待命/配送中/充电中/故障)
- addTask: name(任务名称), destination(目的地), cargoType(货物类型), priority(优先级: 紧急/高/中/低)
- updateTask: taskId(任务ID), 以及要修改的字段: name(名称), destination(目的地), cargoType(货物类型), priority(优先级: 紧急/高/中/低)
- deleteTask: taskId(任务ID)
- updateTaskStatus: taskId(任务ID), status(新状态: 待处理/已确认/执行中/已完成/已取消)
- addOrder: customerName(客户名称), destination(目的地), cargoType(货物类型), priority(优先级: 紧急/高/中/低)
- updateOrderStatus: orderId(订单ID), action(操作: 调度/签收/退货); 调度需vehicleId, 签收需proof(签收凭证), 退货需reason(退货原因)
- deleteOrder: orderId(订单ID)
- confirmAlert: alertId(已有告警的ID) — 只能确认系统中已存在的告警，不能用来新增告警
- resolveAlert: alertId(已有告警的ID) — 只能解决系统中已存在的告警，不能用来新增告警
- readAllAlerts: 无参数
- createWorkOrder: vehicleId(车辆ID), title(工单标题), priority(优先级: 紧急/高/中/低)
- startWorkOrder: workOrderId(工单ID)
- completeWorkOrder: workOrderId(工单ID)

注意：以上是全部可用操作，不存在addAlert、deleteAlert等未列出的操作。

枚举值中英文对照（action params 中传英文值）：
- 车辆状态: 待命=standby, 配送中=delivery, 充电中=charging, 故障=fault
- 任务状态: 待处理=pending, 已确认=confirmed, 执行中=executing, 已完成=completed, 已取消=cancelled
- 优先级: 紧急=urgent, 高=high, 中=medium, 低=low
- 订单操作: 调度=dispatch, 签收=sign, 退货=return`

  const messages: ChatMessage[] = [
    { role: 'system', content: systemContent },
    ...history.map((h) => ({ role: h.role as ChatMessage['role'], content: h.content })),
    { role: 'user', content: text },
  ]

  const response = await fetch(GLM_API_URL, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(`GLM API 流式请求失败 (${response.status}): ${errorText || response.statusText}`)
  }

  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error('GLM API 流式响应无法读取')
  }

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      // 保留最后一行（可能不完整）
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue

        const data = trimmed.slice(6) // 去掉 "data: " 前缀
        if (data === '[DONE]') return

        try {
          const parsed = JSON.parse(data)
          const content = parsed?.choices?.[0]?.delta?.content
          if (content) {
            onChunk(content)
          }
        } catch {
          // 忽略无法解析的行
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * 订单优化分析
 *
 * @param orders 订单列表
 * @param vehicles 车辆列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeOrderOptimization(
  orders: Array<any>,
  vehicles: Array<any>
): Promise<any> {
  const prompt = `分析以下订单和车辆数据，给出订单优化建议。

订单数据：
${JSON.stringify(orders.slice(0, 50), null, 2)}

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

请以 JSON 格式返回，包含以下字段：
- efficiencyScore: 效率评分（0-100），用于环形图展示
- summary: 总体分析摘要
- slaRisks: SLA风险预警数组，每项包含 {order, risk, suggestion}
- dispatchSuggestions: 调度建议数组，每项包含 {order, vehicle, reason}
- routeOptimizations: 路线优化数组，每项包含 {route, saving, suggestion}
- efficiencyTips: 效率建议字符串数组

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 车队健康分析
 *
 * @param vehicles 车辆列表
 * @param alerts 告警列表
 * @param workOrders 工单列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeFleetHealthStructured(
  vehicles: Array<any>,
  alerts: Array<any>,
  workOrders: Array<any>
): Promise<any> {
  const prompt = `分析车队健康状况，给出结构化评估。

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

告警数据：
${JSON.stringify(alerts.slice(0, 30), null, 2)}

工单数据：
${JSON.stringify(workOrders.slice(0, 30), null, 2)}

请以 JSON 格式返回，包含以下字段：
- healthScore: 健康评分（0-100），用于环形图展示
- riskLevel: 风险等级（"低"/"中等"/"高"），用于风险等级标签
- summary: 总体分析摘要
- riskVehicles: 即时风险车辆数组，每项包含 {vehicle, level, issue, suggestion}，level 值为 "high"/"medium"/"low"
- maintenancePredictions: 预测性维护数组，每项包含 {vehicle, urgency, reason, suggestion}
- batteryWarnings: 电池健康警告数组，每项包含 {vehicle, battery, suggestion}，battery 为电池百分比数字
- efficiencyTips: 效率优化建议字符串数组

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 生成运营报告
 *
 * @param stats 运营统计数据
 * @param period 报告周期（如 day/week/month）
 * @returns Markdown 格式的运营报告
 */
export async function generateReport(
  stats: Record<string, any>,
  period: string
): Promise<string> {
  const periodLabel: Record<string, string> = {
    day: '日报',
    week: '周报',
    month: '月报',
  }

  const prompt = `请根据以下运营数据生成一份${periodLabel[period] || period}运营报告。

运营数据：
${JSON.stringify(stats, null, 2)}

要求：
1. 使用 Markdown 格式
2. 包含标题、摘要、关键指标、趋势分析、问题与建议等章节
3. 数据分析要具体，建议要可操作
4. 语言简洁专业`

  return requestCompletion({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 运营概览分析
 *
 * @param vehicles 车辆列表
 * @param tasks 任务列表
 * @param orders 订单列表
 * @param alerts 告警列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeOperationsOverview(
  vehicles: Array<any>,
  tasks: Array<any>,
  orders: Array<any>,
  alerts: Array<any>
): Promise<any> {
  const prompt = `对无人车运营系统进行全面概览分析。

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

任务数据：
${JSON.stringify(tasks.slice(0, 50), null, 2)}

订单数据：
${JSON.stringify(orders.slice(0, 50), null, 2)}

告警数据：
${JSON.stringify(alerts.slice(0, 30), null, 2)}

请以 JSON 格式返回，包含以下字段：
- overallStatus: 整体运营状态评估（good/warning/critical）
- summary: 总体分析摘要
- keyMetrics: 关键指标数组，每项包含 {name, value, trend, description}
- risks: 风险数组，每项包含 {category, description, severity, action}
- opportunities: 优化机会数组，每项包含 {area, description, expectedImpact}

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 单条告警分析
 *
 * @param alert 告警对象
 * @param related 相关告警列表
 * @param vehicle 关联车辆
 * @returns Markdown 格式的分析结果
 */
export async function analyzeAlert(
  alert: any,
  related: Array<any>,
  vehicle: any
): Promise<string> {
  const prompt = `分析以下告警的根因和建议。

告警信息：
${JSON.stringify(alert, null, 2)}

相关告警：
${JSON.stringify(related.slice(0, 10), null, 2)}

关联车辆：
${JSON.stringify(vehicle, null, 2)}

请用 Markdown 格式给出：
1. 根因分析
2. 影响评估
3. 处理建议
4. 预防措施`

  return requestCompletion({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 告警态势总结
 *
 * @param alerts 告警列表
 * @param vehicles 车辆列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeAlertSummary(
  alerts: Array<any>,
  vehicles: Array<any>
): Promise<any> {
  const prompt = `对当前告警态势进行总结分析。

告警数据：
${JSON.stringify(alerts.slice(0, 50), null, 2)}

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

请以 JSON 格式返回，包含以下字段：
- threatLevel: 整体威胁等级（low/medium/high/critical）
- summary: 态势总结
- categoryBreakdown: 分类统计数组，每项包含 {category, count, severity}
- topRisks: 高风险项数组，每项包含 {vehicleId, description, severity}
- recommendations: 建议数组，每项包含 {action, priority, reason}

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 维修建议分析
 *
 * @param orders 工单列表
 * @param vehicles 车辆列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeMaintenanceAdvice(
  orders: Array<any>,
  vehicles: Array<any>
): Promise<any> {
  const prompt = `分析维修工单和车辆数据，给出维修建议。

工单数据：
${JSON.stringify(orders.slice(0, 50), null, 2)}

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

请以 JSON 格式返回，包含以下字段：
- summary: 总体维修状况摘要
- urgentItems: 紧急维修项数组，每项包含 {vehicleId, vehicleName, issue, urgency, estimatedTime}
- scheduledMaintenance: 计划维护建议数组，每项包含 {vehicleId, vehicleName, type, dueDate, description}
- costEstimate: 成本预估对象，包含 {total, breakdown: [{category, amount}]}
- recommendations: 综合建议数组

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 围栏安全分析
 *
 * @param geofences 围栏列表
 * @param violations 违规记录列表
 * @returns 结构化 JSON 分析结果
 */
export async function analyzeGeoFencesStructured(
  geofences: Array<any>,
  violations: Array<any>
): Promise<any> {
  const prompt = `分析电子围栏安全状况。

围栏数据：
${JSON.stringify(geofences.slice(0, 50), null, 2)}

违规记录：
${JSON.stringify(violations.slice(0, 50), null, 2)}

请以 JSON 格式返回，包含以下字段：
- safetyScore: 安全评分（0-100）
- summary: 总体安全状况摘要
- riskAreas: 高风险区域数组，每项包含 {geofenceId, name, riskLevel, violationCount, trend}
- violationPatterns: 违规模式数组，每项包含 {pattern, frequency, affectedVehicles, suggestion}
- recommendations: 安全建议数组，每项包含 {action, priority, reason}

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 路线优化
 *
 * @param vehicles 车辆列表
 * @param tasks 任务列表
 * @returns 路线优化建议数组
 */
export async function generateRouteOptimization(
  vehicles: Array<any>,
  tasks: Array<any>
): Promise<Array<any>> {
  const prompt = `根据车辆和任务数据，生成路线优化建议。

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

任务数据：
${JSON.stringify(tasks.slice(0, 50), null, 2)}

请以 JSON 数组格式返回，每项包含：
- vehicleId: 车辆ID
- vehicleName: 车辆名称
- currentRoute: 当前路线描述
- optimizedRoute: 优化后路线描述
- savings: 节省信息，包含 {distance: "预计节省距离", time: "预计节省时间"}
- reason: 优化理由

只返回 JSON 数组，不要其他内容。`

  const result = await requestStructuredJSON<Array<any>>({
    messages: [{ role: 'user', content: prompt }],
  })

  if (Array.isArray(result)) return result
  // 如果返回的是对象中包含数组，尝试提取
  if (result && typeof result === 'object') {
    const keys = Object.keys(result)
    for (const key of keys) {
      if (Array.isArray(result[key])) return result[key]
    }
  }
  return []
}

/**
 * 调度计划生成
 *
 * @param tasks 任务列表
 * @param vehicles 车辆列表
 * @returns 结构化 JSON，含 assignments, unassigned, summary 字段
 */
export async function generateDispatchPlan(
  tasks: Array<any>,
  vehicles: Array<any>
): Promise<any> {
  const prompt = `根据任务和车辆数据，生成智能调度计划。

任务数据：
${JSON.stringify(tasks.slice(0, 50), null, 2)}

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

请以 JSON 格式返回，包含以下字段：
- assignments: 分配方案数组，每项包含 {taskId, taskName, vehicleId, vehicleName, reason, priority}
- unassigned: 未分配任务数组，每项包含 {taskId, taskName, reason}
- summary: 调度方案摘要

只返回 JSON，不要其他内容。`

  return requestStructuredJSON({ messages: [{ role: 'user', content: prompt }] })
}

/**
 * 充电优化
 *
 * @param vehicles 车辆列表
 * @param stations 充电站列表
 * @returns 充电优化建议数组，每项含 vehicle, station, reason 字段
 */
export async function generateChargingOptimization(
  vehicles: Array<any>,
  stations: Array<any>
): Promise<Array<any>> {
  const prompt = `根据车辆和充电站数据，生成充电优化建议。

车辆数据：
${JSON.stringify(vehicles.slice(0, 50), null, 2)}

充电站数据：
${JSON.stringify(stations.slice(0, 50), null, 2)}

请以 JSON 数组格式返回，每项包含：
- vehicle: 车辆信息，包含 {id, name, battery}
- station: 推荐充电站，包含 {id, name, availableSlots}
- reason: 推荐理由

只返回 JSON 数组，不要其他内容。`

  const result = await requestStructuredJSON<Array<any>>({
    messages: [{ role: 'user', content: prompt }],
  })

  if (Array.isArray(result)) return result
  // 如果返回的是对象中包含数组，尝试提取
  if (result && typeof result === 'object') {
    const keys = Object.keys(result)
    for (const key of keys) {
      if (Array.isArray(result[key])) return result[key]
    }
  }
  return []
}

/**
 * 生成每日摘要
 *
 * @param stats 运营统计数据
 * @returns 文本摘要
 */
export async function generateDailySummary(
  stats: Record<string, any>
): Promise<string> {
  const prompt = `根据以下运营数据，生成一段简洁的每日运营摘要。

运营数据：
${JSON.stringify(stats, null, 2)}

要求：
1. 用自然语言描述，不要使用 Markdown 格式
2. 突出关键数据变化和异常情况
3. 给出简短的行动建议
4. 控制在 200 字以内`

  return requestCompletion({ messages: [{ role: 'user', content: prompt }] })
}