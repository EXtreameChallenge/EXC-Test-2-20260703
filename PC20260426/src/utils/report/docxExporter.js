import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType } from 'docx'
import { saveAs } from 'file-saver'

const STATUS_MAP = {
  standby: '待命', delivery: '配送中', charging: '充电中', fault: '故障',
  pending: '待执行', confirmed: '已确认', executing: '执行中', completed: '已完成', cancelled: '已取消',
  processing: '处理中', unconfirmed: '未确认', ignored: '已忽略',
  critical: '严重', warning: '警告', info: '提示',
  high: '高', medium: '中', low: '低',
  active: '正常', disabled: '禁用',
}

const BLUE = '00D4FF'
const WHITE = 'FFFFFF'
const LIGHT_BG = 'F0F7FF'
const BORDER = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' }
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER }

function headerCell(text, width) {
  return new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: WHITE, size: 20, font: '楷体' })] })],
    shading: { type: ShadingType.CLEAR, fill: BLUE },
    borders: BORDERS,
    width: { size: width, type: WidthType.PERCENTAGE },
  })
}

function dataCell(text, shade = false) {
  return new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text: String(text), size: 20, font: '微软雅黑' })] })],
    shading: shade ? { type: ShadingType.CLEAR, fill: LIGHT_BG } : undefined,
    borders: BORDERS,
  })
}

function sectionHeading(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 28, font: '楷体', color: '0A1628' })],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 150 },
  })
}

function makeTable(headers, rows, colWidths) {
  const headerRow = new TableRow({
    children: headers.map((h, i) => headerCell(h, colWidths ? colWidths[i] : Math.round(100 / headers.length))),
    tableHeader: true,
  })
  const dataRows = rows.map((row, ri) =>
    new TableRow({
      children: row.map(cell => dataCell(cell, ri % 2 === 1)),
    })
  )
  return new Table({
    rows: [headerRow, ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
  })
}

export async function exportToDOCX(reportData, options = {}) {
  const { sections = [] } = options
  const allSections = ['summary', 'vehicles', 'tasks', 'alerts', 'workOrders', 'trends', 'users']
  const activeSections = sections.length > 0 ? sections : allSections

  const children = []

  // Title
  children.push(new Paragraph({
    children: [new TextRun({ text: 'QingClaw 无人车队运营报告', bold: true, size: 40, font: '华文行楷', color: '0099CC' })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
  }))
  children.push(new Paragraph({
    children: [new TextRun({ text: `${reportData.metadata.reportType} | ${reportData.metadata.companyName}`, size: 24, color: '0099CC', font: '楷体', bold: true })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
  }))
  children.push(new Paragraph({
    children: [new TextRun({ text: `生成时间：${reportData.metadata.generatedAt}`, size: 20, color: '999999', font: '楷体' })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 300 },
  }))

  if (activeSections.includes('summary')) {
    const s = reportData.summary
    children.push(sectionHeading('一、运营概览'))
    children.push(makeTable(
      ['指标', '数值'],
      [
        ['总车辆数', s.totalVehicles], ['今日订单', s.todayOrders],
        ['完成率', s.completionRate + '%'], ['平均配送时长', s.avgTime + 'min'],
        ['总能耗', s.powerConsumption + 'kWh'], ['工单总数', s.totalWorkOrders],
        ['未处理告警', s.pendingAlerts], ['活跃用户', s.activeUsers],
      ],
      [50, 50]
    ))
  }

  if (activeSections.includes('vehicles')) {
    children.push(sectionHeading('二、车队状态'))
    children.push(makeTable(
      ['编号', '名称', '型号', '状态', '电量', '里程', '位置', '更新时间'],
      reportData.vehicles.map(v => [v.id, v.name, v.model, STATUS_MAP[v.status] || v.status, v.battery + '%', v.mileage + 'km', v.location, v.lastUpdate])
    ))
  }

  if (activeSections.includes('tasks')) {
    children.push(sectionHeading('三、任务调度'))
    children.push(makeTable(
      ['编号', '名称', '状态', '目的地', '货物类型', '执行车辆', '进度'],
      reportData.tasks.map(t => [t.id, t.name, STATUS_MAP[t.status] || t.status, t.destination, t.cargoType, t.vehicleName, t.progress + '%'])
    ))
  }

  if (activeSections.includes('alerts')) {
    children.push(sectionHeading('四、告警记录'))
    children.push(makeTable(
      ['编号', '级别', '内容', '关联车辆', '时间', '状态'],
      reportData.alerts.map(a => [a.id, STATUS_MAP[a.level] || a.level, a.message, a.vehicleName, a.time, STATUS_MAP[a.status] || a.status])
    ))
  }

  if (activeSections.includes('workOrders')) {
    children.push(sectionHeading('五、工单管理'))
    children.push(makeTable(
      ['编号', '标题', '状态', '优先级', '负责人', '创建时间', '完成时间'],
      reportData.workOrders.map(w => [w.id, w.title, STATUS_MAP[w.status] || w.status, STATUS_MAP[w.priority] || w.priority, w.assignee, w.createdAt, w.completedAt])
    ))
  }

  if (activeSections.includes('trends')) {
    children.push(sectionHeading('六、趋势数据'))
    children.push(new Paragraph({ children: [new TextRun({ text: '24小时订单趋势', bold: true, size: 22, font: 'Microsoft YaHei' })], spacing: { after: 100 } }))
    children.push(makeTable(
      ['时段', '单量'],
      reportData.hourlyOrders.map(h => [h.hour, h.count]),
      [50, 50]
    ))
    children.push(new Paragraph({ children: [new TextRun({ text: '区域配送分布', bold: true, size: 22, font: 'Microsoft YaHei' })], spacing: { before: 200, after: 100 } }))
    children.push(makeTable(
      ['区域', '单量'],
      reportData.regionDistribution.map(r => [r.region, r.count]),
      [50, 50]
    ))
  }

  if (activeSections.includes('users')) {
    children.push(sectionHeading('七、用户概览'))
    children.push(makeTable(
      ['编号', '用户名', '姓名', '邮箱', '角色', '状态'],
      reportData.users.map(u => [u.id, u.username, u.name, u.email, u.role, STATUS_MAP[u.status] || u.status])
    ))
  }

  const doc = new Document({
    sections: [{
      properties: {},
      children,
    }],
  })

  const blob = await Packer.toBlob(doc)
  const filename = `QingClaw运营报告_${reportData.metadata.reportType}_${new Date().toISOString().slice(0, 10)}.docx`
  saveAs(blob, filename)
}
