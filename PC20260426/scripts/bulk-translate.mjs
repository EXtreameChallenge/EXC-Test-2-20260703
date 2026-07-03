import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'

const SRC = 'C:/Users/Challenge/.trae-cn/worktrees/XClaw20260429/feat-android-voice-to-text-ranking-XKVl1S/PC20260426/src'

// Common Chinese -> t() replacements (most frequent strings across all files)
const REPLACEMENTS = [
  // PageHeader titles
  ['title="车辆管理"', ':title="t(\'nav.vehicles\')"'],
  ['title="配送任务"', ':title="t(\'nav.dispatch\')"'],
  ['title="订单管理"', ':title="t(\'nav.orders\')"'],
  ['title="数据分析"', ':title="t(\'nav.analytics\')"'],
  ['title="AI 智能中心"', ':title="t(\'nav.ai\')"'],
  ['title="实时告警"', ':title="t(\'alert.realtime\')"'],
  ['title="维修工单"', ':title="t(\'alert.workOrder\')"'],
  ['title="用户管理"', ':title="t(\'settings.userMgmt\')"'],
  ['title="角色管理"', ':title="t(\'settings.roleMgmt\')"'],
  ['title="系统配置"', ':title="t(\'settings.config\')"'],
  ['title="车辆地图"', ':title="t(\'nav.map\')"'],
  ['title="场景管理"', ':title="t(\'nav.scene\')"'],
  ['title="登录"', ':title="t(\'login.login\')"'],
  ['title="注册"', ':title="t(\'login.register\')"'],

  // Subtitles
  ['subtitle="实时监控与管理无人车队全部车辆"', ':subtitle="t(\'nav.vehicles\')"'],
  ['subtitle="管理无人车配送任务与执行状态"', ':subtitle="t(\'nav.dispatch\')"'],
  ['subtitle="管理订单列表与详情"', ':subtitle="t(\'nav.orders\')"'],
  ['subtitle="运营数据概览与分析"', ':subtitle="t(\'nav.analytics\')"'],

  // Stat labels
  ['>车辆总数<', '>{{ t(\'dash.totalVehicles\') }}<'],
  ['>待命<', '>{{ t(\'status.idle\') }}<'],
  ['>运行中<', '>{{ t(\'status.busy\') }}<'],
  ['>充电中<', '>{{ t(\'status.charging\') }}<'],
  ['>故障/维修<', '>{{ t(\'status.fault\') }}<'],
  ['>故障<', '>{{ t(\'status.fault\') }}<'],
  ['>任务总数<', '>{{ t(\'dash.totalVehicles\') }}<'],
  ['>执行中<', '>{{ t(\'status.executing\') }}<'],
  ['>待执行<', '>{{ t(\'status.pending\') }}<'],
  ['>已完成<', '>{{ t(\'status.completed\') }}<'],
  ['>已取消<', '>{{ t(\'status.cancelled\') }}<'],
  ['>完成率<', '>{{ t(\'analytics.completedOrders\') }}<'],
  ['>在线<', '>{{ t(\'status.online\') }}<'],
  ['>离线<', '>{{ t(\'status.offline\') }}<'],
  ['>启用<', '>{{ t(\'status.enabled\') }}<'],
  ['>禁用<', '>{{ t(\'status.disabled\') }}<'],

  // Table column labels
  ['label="车辆编号"', ':label="t(\'vehicle.id\')"'],
  ['label="车辆名称"', ':label="t(\'vehicle.id\')"'],
  ['label="车型"', ':label="t(\'vehicle.type\')"'],
  ['label="当前状态"', ':label="t(\'vehicle.status\')"'],
  ['label="电量"', ':label="t(\'vehicle.battery\')"'],
  ['label="里程"', ':label="t(\'vehicle.mileage\')"'],
  ['label="位置"', ':label="t(\'vehicle.location\')"'],
  ['label="操作"', ':label="t(\'common.action\')"'],
  ['label="任务编号"', ':label="t(\'task.id\')"'],
  ['label="任务标题"', ':label="t(\'task.title\')"'],
  ['label="状态"', ':label="t(\'task.status\')"'],
  ['label="优先级"', ':label="t(\'task.priority\')"'],
  ['label="指派给"', ':label="t(\'task.assignedTo\')"'],
  ['label="截止时间"', ':label="t(\'task.deadline\')"'],
  ['label="订单编号"', ':label="t(\'order.id\')"'],
  ['label="客户"', ':label="t(\'order.customer\')"'],
  ['label="起点"', ':label="t(\'order.from\')"'],
  ['label="终点"', ':label="t(\'order.to\')"'],
  ['label="金额"', ':label="t(\'order.amount\')"'],
  ['label="下单时间"', ':label="t(\'order.time\')"'],
  ['label="告警级别"', ':label="t(\'alert.level\')"'],
  ['label="告警时间"', ':label="t(\'alert.time\')"'],
  ['label="相关车辆"', ':label="t(\'alert.vehicle\')"'],
  ['label="告警内容"', ':label="t(\'alert.message\')"'],
  ['label="用户名"', ':label="t(\'settings.username\')"'],
  ['label="真实姓名"', ':label="t(\'settings.realName\')"'],
  ['label="邮箱"', ':label="t(\'settings.email\')"'],
  ['label="手机号"', ':label="t(\'settings.phone\')"'],
  ['label="角色"', ':label="t(\'settings.role\')"'],
  ['label="创建时间"', ':label="t(\'settings.createdAt\')"'],

  // Buttons
  ['>添加车辆<', '>{{ t(\'vehicle.add\') }}<'],
  ['>搜索<', '>{{ t(\'common.search\') }}<'],
  ['>重置<', '>{{ t(\'common.reset\') }}<'],
  ['>编辑<', '>{{ t(\'common.edit\') }}<'],
  ['>删除<', '>{{ t(\'common.delete\') }}<'],
  ['>保存<', '>{{ t(\'common.save\') }}<'],
  ['>取消<', '>{{ t(\'common.cancel\') }}<'],
  ['>确认<', '>{{ t(\'common.confirm\') }}<'],
  ['>新建任务<', '>{{ t(\'task.add\') }}<'],
  ['>新建空白任务<', '>{{ t(\'task.add\') }}<'],
  ['>刷新<', '>{{ t(\'common.refresh\') }}<'],
  ['>导出<', '>{{ t(\'common.export\') }}<'],
  ['>批量删除<', '>{{ t(\'common.delete\') }}<'],
  ['>添加用户<', '>{{ t(\'settings.addUser\') }}<'],

  // Placeholders
  ['placeholder="搜索..."', ':placeholder="t(\'common.search\')"'],
  ['placeholder="请输入用户名"', ':placeholder="t(\'login.usernamePlaceholder\')"'],
  ['placeholder="请输入密码"', ':placeholder="t(\'login.passwordPlaceholder\')"'],

  // Dialog titles
  ['title="添加车辆"', ':title="t(\'vehicle.add\')"'],
  ['title="编辑车辆"', ':title="t(\'vehicle.edit\')"'],

  // Form labels in dialogs
  ['label="车辆编号"', ':label="t(\'vehicle.id\')"'],
  ['label="车辆名称"', ':label="t(\'vehicle.id\')"'],

  // Status tags
  ['>运行中</el-tag>', '>{{ t(\'status.busy\') }}</el-tag>'],
  ['>待命</el-tag>', '>{{ t(\'status.idle\') }}</el-tag>'],
  ['>充电中</el-tag>', '>{{ t(\'status.charging\') }}</el-tag>'],
  ['>维修中</el-tag>', '>{{ t(\'status.fault\') }}</el-tag>'],
  ['>待确认</el-tag>', '>{{ t(\'status.pending\') }}</el-tag>'],
  ['>已确认</el-tag>', '>{{ t(\'status.confirmed\') }}</el-tag>'],
  ['>执行中</el-tag>', '>{{ t(\'status.executing\') }}</el-tag>'],
  ['>已完成</el-tag>', '>{{ t(\'status.completed\') }}</el-tag>'],
  ['>已取消</el-tag>', '>{{ t(\'status.cancelled\') }}</el-tag>'],

  // Option labels
  ['label="全部"', ':label="t(\'common.all\')"'],
  ['label="待命"', ':label="t(\'status.idle\')"'],
  ['label="运行中"', ':label="t(\'status.busy\')"'],
  ['label="充电中"', ':label="t(\'status.charging\')"'],
  ['label="故障/维修"', ':label="t(\'status.fault\')"'],
  ['label="待确认"', ':label="t(\'status.pending\')"'],
  ['label="已确认"', ':label="t(\'status.confirmed\')"'],
  ['label="执行中"', ':label="t(\'status.executing\')"'],
  ['label="已完成"', ':label="t(\'status.completed\')"'],
  ['label="已取消"', ':label="t(\'status.cancelled\')"'],
  ['label="高"', ':label="t(\'task.high\')"'],
  ['label="中"', ':label="t(\'task.medium\')"'],
  ['label="低"', ':label="t(\'task.low\')"'],
  ['label="严重"', ':label="t(\'alert.critical\')"'],

  // Misc
  ['>数据已刷新<', '>{{ t(\'common.success\') }}<'],
  ['暂无数据', 't(\'common.noData\')'],
  ['暂无告警', 't(\'alert.noAlerts\')'],
]

function findVueFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) results.push(...findVueFiles(full))
    else if (entry.endsWith('.vue')) results.push(full)
  }
  return results
}

const SKIP = new Set(['DashboardLayout.vue', 'CommandPalette.vue', 'ExportDialog.vue', 'StatusBadge.vue'])

const vueFiles = [
  ...findVueFiles(join(SRC, 'views')),
  ...findVueFiles(join(SRC, 'components')),
].filter(f => !SKIP.has(f.split('/').pop()))

let totalReplacements = 0
for (const file of vueFiles) {
  let content = readFileSync(file, 'utf-8')
  let fileReplacements = 0
  
  for (const [from, to] of REPLACEMENTS) {
    if (content.includes(from)) {
      content = content.split(from).join(to)
      fileReplacements++
    }
  }
  
  if (fileReplacements > 0) {
    writeFileSync(file, content)
    totalReplacements += fileReplacements
    console.log(`${file.split('/').pop()}: ${fileReplacements} replacements`)
  }
}

console.log(`\nTotal: ${totalReplacements} replacements across ${vueFiles.length} files`)
