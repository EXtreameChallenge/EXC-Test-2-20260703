const STATUS_MAP = {
  standby: '待命', delivery: '配送中', charging: '充电中', fault: '故障',
  pending: '待执行', confirmed: '已确认', executing: '执行中', completed: '已完成', cancelled: '已取消',
  processing: '处理中', unconfirmed: '未确认', ignored: '已忽略',
  critical: '严重', warning: '警告', info: '提示',
  high: '高', medium: '中', low: '低',
  active: '正常', disabled: '禁用',
}

function generateReportHTML(data, options = {}) {
  const { includeCover = true, sections = [] } = options
  const allSections = ['summary', 'vehicles', 'tasks', 'alerts', 'workOrders', 'trends', 'users']
  const activeSections = sections.length > 0 ? sections : allSections

  const buildSummarySection = () => {
    const s = data.summary
    const vs = data.vehicleStatusDistribution
    const ts = data.taskStatusDistribution
    return `
      <section class="report-section">
        <h2>一、运营概览</h2>
        <div class="summary-grid">
          <div class="summary-card"><div class="summary-label">总车辆数</div><div class="summary-value">${s.totalVehicles}</div></div>
          <div class="summary-card"><div class="summary-label">今日订单</div><div class="summary-value">${s.todayOrders}</div></div>
          <div class="summary-card"><div class="summary-label">完成率</div><div class="summary-value">${s.completionRate}%</div></div>
          <div class="summary-card"><div class="summary-label">平均配送时长</div><div class="summary-value">${s.avgTime}min</div></div>
          <div class="summary-card"><div class="summary-label">总能耗</div><div class="summary-value">${s.powerConsumption}kWh</div></div>
          <div class="summary-card"><div class="summary-label">工单总数</div><div class="summary-value">${s.totalWorkOrders}</div></div>
          <div class="summary-card"><div class="summary-label">未处理告警</div><div class="summary-value">${s.pendingAlerts}</div></div>
          <div class="summary-card"><div class="summary-label">活跃用户</div><div class="summary-value">${s.activeUsers}</div></div>
        </div>
        <h3>车辆状态分布</h3>
        <div class="status-bar">
          <div class="status-segment" style="flex:${vs.standby};background:#00ff88">待命 ${vs.standby}</div>
          <div class="status-segment" style="flex:${vs.delivery};background:#00d4ff">配送 ${vs.delivery}</div>
          <div class="status-segment" style="flex:${vs.charging};background:#ff9500">充电 ${vs.charging}</div>
          <div class="status-segment" style="flex:${vs.fault};background:#ff3b5c">故障 ${vs.fault}</div>
        </div>
        <h3>任务状态分布</h3>
        <div class="status-bar">
          <div class="status-segment" style="flex:${ts.pending};background:#ff9500">待执行 ${ts.pending}</div>
          <div class="status-segment" style="flex:${ts.confirmed};background:#00d4ff">已确认 ${ts.confirmed}</div>
          <div class="status-segment" style="flex:${ts.executing};background:#b94fff">执行中 ${ts.executing}</div>
          <div class="status-segment" style="flex:${ts.completed};background:#00ff88">已完成 ${ts.completed}</div>
          <div class="status-segment" style="flex:${ts.cancelled};background:#666">已取消 ${ts.cancelled}</div>
        </div>
      </section>`
  }

  const buildVehiclesSection = () => {
    const rows = data.vehicles.map(v => `
      <tr>
        <td>${v.id}</td><td>${v.name}</td><td>${v.model}</td>
        <td><span class="tag tag-${v.status}">${STATUS_MAP[v.status] || v.status}</span></td>
        <td><div class="battery-bar"><div class="battery-fill" style="width:${v.battery}%;background:${batteryColor(v.battery)}"></div></div>${v.battery}%</td>
        <td>${v.mileage}km</td><td>${v.location}</td><td>${v.lastUpdate}</td>
      </tr>`).join('')
    return `
      <section class="report-section">
        <h2>二、车队状态</h2>
        <table class="data-table"><thead><tr><th>编号</th><th>名称</th><th>型号</th><th>状态</th><th>电量</th><th>里程</th><th>位置</th><th>更新时间</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`
  }

  const buildTasksSection = () => {
    const rows = data.tasks.map(t => `
      <tr>
        <td>${t.id}</td><td>${t.name}</td>
        <td><span class="tag tag-${t.status}">${STATUS_MAP[t.status] || t.status}</span></td>
        <td>${t.destination}</td><td>${t.cargoType}</td><td>${t.vehicleName}</td>
        <td><div class="progress-bar"><div class="progress-fill" style="width:${t.progress}%"></div></div>${t.progress}%</td>
      </tr>`).join('')
    return `
      <section class="report-section">
        <h2>三、任务调度</h2>
        <table class="data-table"><thead><tr><th>编号</th><th>名称</th><th>状态</th><th>目的地</th><th>货物类型</th><th>执行车辆</th><th>进度</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`
  }

  const buildAlertsSection = () => {
    const rows = data.alerts.map(a => `
      <tr>
        <td>${a.id}</td>
        <td><span class="tag tag-${a.level}">${STATUS_MAP[a.level] || a.level}</span></td>
        <td>${a.message}</td><td>${a.vehicleName}</td><td>${a.time}</td>
        <td>${STATUS_MAP[a.status] || a.status}</td>
      </tr>`).join('')
    return `
      <section class="report-section">
        <h2>四、告警记录</h2>
        <table class="data-table"><thead><tr><th>编号</th><th>级别</th><th>内容</th><th>关联车辆</th><th>时间</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`
  }

  const buildWorkOrdersSection = () => {
    const rows = data.workOrders.map(w => `
      <tr>
        <td>${w.id}</td><td>${w.title}</td>
        <td><span class="tag tag-${w.status}">${STATUS_MAP[w.status] || w.status}</span></td>
        <td><span class="tag tag-priority-${w.priority}">${STATUS_MAP[w.priority] || w.priority}</span></td>
        <td>${w.assignee}</td><td>${w.createdAt}</td><td>${w.completedAt}</td>
      </tr>`).join('')
    return `
      <section class="report-section">
        <h2>五、工单管理</h2>
        <table class="data-table"><thead><tr><th>编号</th><th>标题</th><th>状态</th><th>优先级</th><th>负责人</th><th>创建时间</th><th>完成时间</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`
  }

  const buildTrendsSection = () => {
    const hourRows = data.hourlyOrders.map(h => `<tr><td>${h.hour}</td><td>${h.count}</td></tr>`).join('')
    const regionRows = data.regionDistribution.map(r => `<tr><td>${r.region}</td><td>${r.count}</td></tr>`).join('')
    return `
      <section class="report-section">
        <h2>六、趋势数据</h2>
        <div class="trends-grid">
          <div><h3>24小时订单趋势</h3><table class="data-table compact"><thead><tr><th>时段</th><th>单量</th></tr></thead><tbody>${hourRows}</tbody></table></div>
          <div><h3>区域配送分布</h3><table class="data-table compact"><thead><tr><th>区域</th><th>单量</th></tr></thead><tbody>${regionRows}</tbody></table></div>
        </div>
      </section>`
  }

  const buildUsersSection = () => {
    const rows = data.users.map(u => `
      <tr>
        <td>${u.id}</td><td>${u.username}</td><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td>
        <td><span class="tag tag-${u.status}">${STATUS_MAP[u.status] || u.status}</span></td>
      </tr>`).join('')
    return `
      <section class="report-section">
        <h2>七、用户概览</h2>
        <table class="data-table"><thead><tr><th>编号</th><th>用户名</th><th>姓名</th><th>邮箱</th><th>角色</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table>
      </section>`
  }

  const sectionBuilders = {
    summary: buildSummarySection,
    vehicles: buildVehiclesSection,
    tasks: buildTasksSection,
    alerts: buildAlertsSection,
    workOrders: buildWorkOrdersSection,
    trends: buildTrendsSection,
    users: buildUsersSection,
  }

  const sectionsHTML = activeSections.map(s => sectionBuilders[s]()).filter(Boolean).join('<hr class="section-divider">')

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>QingClaw 无人车队运营报告 - ${data.metadata.reportType}</title>
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=ZCOOL+XiaoWei&family=Noto+Serif+SC:wght@400;700;900&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', sans-serif; color: #1a1a2e; background: #fff; line-height: 1.6; }
  .report-container { max-width: 900px; margin: 0 auto; padding: 20px; }
  .cover { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; border-bottom: 3px solid #00d4ff; margin-bottom: 40px; position: relative; overflow: hidden; }
  .cover::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(ellipse at center, rgba(0,212,255,0.05) 0%, transparent 70%); pointer-events: none; }
  .cover-logo { font-size: 48px; font-weight: 900; letter-spacing: 8px; background: linear-gradient(135deg, #00d4ff, #b94fff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 20px; font-family: 'Orbitron', 'Noto Serif SC', sans-serif; text-shadow: 0 0 40px rgba(0,212,255,0.3); }
  .cover-title { font-size: 36px; font-weight: 900; color: #0a1628; margin-bottom: 8px; font-family: 'Ma Shan Zheng', 'Noto Serif SC', serif; letter-spacing: 6px; background: linear-gradient(180deg, #0a1628 0%, #1a3a5c 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: none; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1)); }
  .cover-type { font-size: 22px; color: #00d4ff; font-weight: 700; margin-bottom: 24px; font-family: 'ZCOOL XiaoWei', 'Noto Serif SC', serif; letter-spacing: 4px; position: relative; padding-bottom: 12px; }
  .cover-type::after { content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 60px; height: 2px; background: linear-gradient(90deg, transparent, #00d4ff, transparent); }
  .cover-meta { font-size: 14px; color: #666; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; }
  .cover-footer { margin-top: 60px; font-size: 12px; color: #999; font-family: 'ZCOOL XiaoWei', sans-serif; letter-spacing: 1px; }
  .report-section { margin-bottom: 36px; page-break-inside: avoid; }
  h2 { font-size: 20px; font-weight: 700; color: #0a1628; border-left: 4px solid #00d4ff; padding-left: 12px; margin-bottom: 16px; font-family: 'ZCOOL XiaoWei', 'Noto Serif SC', serif; letter-spacing: 2px; }
  h3 { font-size: 14px; font-weight: 600; color: #333; margin: 12px 0 8px; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
  .summary-card { background: #f0f7ff; border: 1px solid #e0e8f0; border-radius: 8px; padding: 12px 16px; text-align: center; }
  .summary-label { font-size: 12px; color: #666; margin-bottom: 4px; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; }
  .summary-value { font-size: 22px; font-weight: 700; color: #0a1628; font-family: 'Noto Serif SC', 'ZCOOL XiaoWei', serif; background: linear-gradient(135deg, #0a1628, #00d4ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .status-bar { display: flex; height: 32px; border-radius: 6px; overflow: hidden; margin-bottom: 16px; }
  .status-segment { display: flex; align-items: center; justify-content: center; color: #fff; font-size: 11px; font-weight: 600; min-width: 40px; }
  .data-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 8px; }
  .data-table th { background: linear-gradient(135deg, #00d4ff, #0099cc); color: #fff; padding: 8px 10px; text-align: left; font-weight: 600; font-size: 12px; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; letter-spacing: 1px; }
  .data-table td { padding: 7px 10px; border-bottom: 1px solid #e8ecf0; }
  .data-table tbody tr:nth-child(even) { background: #f8fafc; }
  .data-table.compact { width: 48%; }
  .trends-grid { display: flex; gap: 24px; }
  .tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; }
  .tag-standby, .tag-completed, .tag-active { background: #e6fff0; color: #00a854; }
  .tag-delivery, .tag-executing, .tag-processing { background: #e6f7ff; color: #0070c0; }
  .tag-charging, .tag-pending, .tag-confirmed { background: #fff7e6; color: #d48806; }
  .tag-fault, .tag-cancelled, .tag-critical, .tag-disabled { background: #fff2f0; color: #cf1322; }
  .tag-warning { background: #fff7e6; color: #d48806; }
  .tag-info, .tag-ignored, .tag-unconfirmed { background: #f0f0f0; color: #666; }
  .tag-priority-high { background: #fff2f0; color: #cf1322; }
  .tag-priority-medium { background: #fff7e6; color: #d48806; }
  .tag-priority-low { background: #e6f7ff; color: #0070c0; }
  .battery-bar { display: inline-block; width: 60px; height: 8px; background: #e8ecf0; border-radius: 4px; overflow: hidden; vertical-align: middle; margin-right: 6px; }
  .battery-fill { height: 100%; border-radius: 4px; }
  .progress-bar { display: inline-block; width: 60px; height: 8px; background: #e8ecf0; border-radius: 4px; overflow: hidden; vertical-align: middle; margin-right: 6px; }
  .progress-fill { height: 100%; background: #00d4ff; border-radius: 4px; }
  .print-hint { text-align: center; padding: 20px; color: #999; font-size: 13px; border-top: 1px solid #e8ecf0; margin-top: 40px; font-family: 'ZCOOL XiaoWei', 'Noto Sans SC', serif; }
  .section-divider { height: 1px; background: linear-gradient(90deg, transparent, #00d4ff, #b94fff, #00d4ff, transparent); margin: 32px 0; border: none; }
  @media print { .print-hint { display: none; } .report-section { page-break-inside: avoid; } .cover { page-break-after: always; } }
</style>
</head>
<body>
<div class="report-container">
  ${includeCover ? `
  <div class="cover">
    <div class="cover-logo">QINGCLAW</div>
    <div class="cover-title">无人车队运营报告</div>
    <div class="cover-type">${data.metadata.reportType}</div>
    <div class="cover-meta">${data.metadata.companyName} | 生成时间：${data.metadata.generatedAt}</div>
    <div class="cover-footer">Confidential — Generated by QingClaw Fleet Management System</div>
  </div>` : ''}
  ${sectionsHTML}
  <div class="print-hint">提示：按 Ctrl+P（或 Cmd+P）可将此报告打印为 PDF 文件</div>
</div>
</body>
</html>`
}

function batteryColor(battery) {
  if (battery <= 20) return '#ff3b5c'
  if (battery <= 50) return '#ff9500'
  if (battery <= 80) return '#00d4ff'
  return '#00ff88'
}

export function openReportPreview(reportData, options = {}) {
  const html = generateReportHTML(reportData, options)
  const w = window.open('', '_blank')
  if (w) {
    w.document.write(html)
    w.document.close()
  }
  return html
}
