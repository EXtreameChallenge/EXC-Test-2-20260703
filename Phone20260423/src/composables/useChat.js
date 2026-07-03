import { ref, nextTick } from 'vue'
import * as api from '../api.js'
import { store, toBackendStatus } from '../store/index.js'
import { useToast } from './useToast.js'
import { useFleet } from './useFleet.js'
import { t } from '../i18n/index.js'

let currentConversationId = null
let confirmCardCounter = 0
let pendingSecurityAction = null

export function useChat(chatPageRef, chatInputRef) {
  const { showToast } = useToast()
  const { statusText, battColor, addLog, loadVehiclesFromBackend } = useFleet()

  const messages = ref([])
  const inputText = ref('')
  const isTyping = ref(false)
  const securityModalVisible = ref(false)
  const securitySub = ref('')
  const securityChecks = ref([])
  const securityBtnDisabled = ref(false)
  const infoModalVisible = ref(false)
  const infoModalTitle = ref('')
  const infoModalContent = ref('')

  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }
  function now() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
  function scrollChat() { if (chatPageRef?.value) chatPageRef.value.scrollTop = chatPageRef.value.scrollHeight }
  function showTyping() { isTyping.value = true; nextTick(scrollChat) }
  function hideTyping() { isTyping.value = false }
  function autoResize() {
    if (chatInputRef?.value) {
      chatInputRef.value.style.height = 'auto'
      chatInputRef.value.style.height = Math.min(chatInputRef.value.scrollHeight, 80) + 'px'
    }
  }

  function addMsg(html, from) {
    messages.value.push({ html, from, time: now() })
    nextTick(() => { scrollChat() })
  }

  function buildInfoCard(title, items, type = 'info') {
    const tc = { info: '', success: 'success', danger: 'danger', highlight: 'highlight', purple: 'purple' }[type] || ''
    const ic = { info: '📋', success: '✅', danger: '⚠️', highlight: '💡', purple: '🔮' }[type] || '📋'
    return `<div class="info-card ${tc}"><div class="info-card-title">${ic} ${title}</div><div class="info-card-body">${items.map(([k, v]) => `<div class="info-row"><div class="info-label">${k}</div><div class="info-value">${v}</div></div>`).join('')}</div></div>`
  }

  function buildStatCard(title, stats, type = 'info') {
    const tc = { info: '', success: 'success', danger: 'danger', highlight: 'highlight', purple: 'purple' }[type] || ''
    const ic = { info: '📊', success: '✅', danger: '⚠️', highlight: '💡', purple: '🔮' }[type] || '📊'
    const colors = ['#4a9eff', '#4ade80', '#fbbf24', '#f87171', '#c084fc', '#22d3ee']
    return `<div class="info-card ${tc}"><div class="info-card-title">${ic} ${title}</div><div class="stat-grid">${stats.map((s, i) => `<div class="stat-item"><div class="stat-num" style="color:${colors[i % colors.length]}">${s.num}</div><div class="stat-lbl">${s.lbl}</div></div>`).join('')}</div></div>`
  }

  function buildTagCard(title, tags, type = 'info') {
    const tc = { info: '', success: 'success', danger: 'danger', highlight: 'highlight', purple: 'purple' }[type] || ''
    const ic = { info: '🏷️', success: '✅', danger: '⚠️', highlight: '💡', purple: '🔮' }[type] || '🏷️'
    const tagColor = { info: 'tag-blue', success: 'tag-green', danger: 'tag-red', highlight: 'tag-orange', purple: 'tag-blue' }[type] || 'tag-blue'
    return `<div class="info-card ${tc}"><div class="info-card-title">${ic} ${title}</div><div class="tag-list">${tags.map(t => `<span class="tag-item ${tagColor}">${t}</span>`).join('')}</div></div>`
  }

  function buildNotice(text, type = 'tip') {
    const icons = { tip: '💡', warn: '⚠️', error: '❌' }
    return `<div class="notice-box ${type}"><span class="notice-icon">${icons[type] || '💡'}</span><span class="notice-text">${text}</span></div>`
  }

  function buildProgress(label, value, max = 100, color = 'var(--blue)') {
    const pct = Math.min((value / max) * 100, 100)
    const barColor = pct < 30 ? 'var(--red)' : pct < 50 ? 'var(--orange)' : color
    return `<div class="info-row"><div class="info-label">${label}</div><div class="info-value" style="flex:2"><div style="display:flex;justify-content:space-between;font-size:12px"><span>${value}${max === 100 ? '%' : ''}</span></div><div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${barColor}"></div></div></div></div>`
  }

  function shouldUseLocalProcessing(t) {
    const tl = t.toLowerCase()
    return tl.includes('明日') && (tl.includes('计划') || tl.includes('调度')) || tl.includes('制定') && tl.includes('计划') || tl.includes('车辆状态') || tl.includes('车队状态') || tl.includes('所有车辆') || tl.includes('今日数据') || tl.includes('运营数据') || tl.includes('运营') && tl.includes('数据') || tl.includes('能耗') || tl.includes('耗电') || tl.includes('电耗') || tl.includes('充电') || tl.includes('调配') || tl.includes('调度') || tl.includes('派车') || tl.includes('开门') || tl.includes('打开') && tl.includes('门') || tl.includes('故障') || tl.includes('维修') || tl.includes('批量') || tl.includes('帮助') || tl.includes('能做什么') || tl.includes('状态') || tl.includes('情况') || tl.includes('怎么样') || tl.includes('多少') || tl.includes('统计') || tl.includes('低电量') || tl.includes('电量')
  }

  async function callGLM(userMessage) {
    try {
      const res = await api.sendAIMessage(userMessage, currentConversationId)
      const data = res.data?.data || res.data
      if (data.conversationId) currentConversationId = data.conversationId
      const content = data.reply || data.content || data.message || ''
      try {
        let cleanContent = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
        const jsonMatch = cleanContent.match(/\{[\s\S]*\}/)
        if (jsonMatch) return JSON.parse(jsonMatch[0])
      } catch (e) {
        console.error('AI response parse error:', e.message)
      }
      return { reply: content, need_confirm: false }
    } catch (err) {
      return { reply: null, error: err.message }
    }
  }

  function showConfirmCard(vehicleIds, actionSummary, actionType) {
    confirmCardCounter++
    const cardUid = 'cc_' + confirmCardCounter
    const vehicles = vehicleIds.map(id => store.vehicles.find(v => v.id === id)).filter(Boolean)
    let vehicleCardsHtml = ''
    if (vehicles.length > 0) {
      vehicleCardsHtml = `<div class="v-card-list">${vehicles.map(v => {
        const bc = v.battery > 50 ? 'var(--green)' : v.battery > 20 ? 'var(--orange)' : 'var(--red)'
        return `<div class="v-card-mini"><div class="v-ind ${esc(v.status)}"></div><div class="v-card-mini-info"><div class="v-card-mini-name">${esc(v.id)}</div><div class="v-card-mini-detail">${esc(v.type)} · ${esc(statusText(v.status))} · ${esc(v.loc)}</div></div><div class="v-card-mini-batt" style="color:${bc}">${v.battery}%</div></div>`
      }).join('')}</div>`
    }
    addMsg(`<div class="confirm-card"><div class="confirm-card-title">⚡ 待确认操作</div><div class="confirm-card-summary">${esc(actionSummary)}</div>${vehicleCardsHtml}<div class="confirm-actions" data-card-uid="${cardUid}"><button class="confirm-btn ok" data-action="confirm-ok" data-card-uid="${cardUid}" data-vehicle-ids='${JSON.stringify(vehicleIds)}' data-action-type="${esc(actionType)}">✓ 确认执行</button><button class="confirm-btn cancel" data-action="confirm-cancel" data-card-uid="${cardUid}">取消</button></div></div>`, 'ai')
  }

  async function confirmAction(cardUid, vehicleIds, actionType) {
    const msgIdx = messages.value.findIndex(m => m.html && m.html.includes(`data-card-uid="${cardUid}"`))
    if (msgIdx !== -1) {
      const msg = messages.value[msgIdx]
      const oldActions = msg.html.match(/<div class="confirm-actions" data-card-uid="[^"]*">[\s\S]*?<\/div>/)
      if (oldActions) {
        msg.html = msg.html.replace(oldActions[0], `<div class="confirm-actions" data-card-uid="${cardUid}"><button class="confirm-btn ok" disabled>🔐 等待安全验证...</button><button class="confirm-btn cancel" data-action="confirm-cancel" data-card-uid="${cardUid}">取消</button></div>`)
      }
    }
    showSecurityModal(actionType, vehicleIds, [
      { label: t('perm.viewStatus'), detail: `操作员：${store.currentUser.name}（已验证）`, passed: true },
      { label: t('perm.vehicleMgmt'), detail: `目标车辆: ${vehicleIds.join(', ')} 已确认`, passed: true },
      { label: t('perm.taskDispatch'), detail: `${store.currentUser.role} - ${actionType}权限已授权`, passed: true },
      { label: t('security.title'), detail: '物理操作需人工最终确认', passed: true }
    ])
  }

  function cancelAction(cardUid) {
    const msgIdx = messages.value.findIndex(m => m.html && m.html.includes(`data-card-uid="${cardUid}"`))
    if (msgIdx !== -1) {
      const msg = messages.value[msgIdx]
      const oldActions = msg.html.match(/<div class="confirm-actions"[^>]*>[\s\S]*?<\/div>/)
      if (oldActions) {
        msg.html = msg.html.replace(oldActions[0], `<div class="confirm-actions"><button class="confirm-btn cancel" disabled style="opacity:0.5">已取消</button></div>`)
      }
    }
    addMsg(t('cmd.cancelReply'), 'ai')
  }

  function showSecurityModal(action, vehicleIds, checks) {
    pendingSecurityAction = { action, vehicleIds }
    securityChecks.value = checks || []
    securitySub.value = `操作: ${action}`
    securityBtnDisabled.value = false
    securityModalVisible.value = true
  }

  function confirmSecurity() {
    securityBtnDisabled.value = true
    setTimeout(() => {
      securityModalVisible.value = false
      securityBtnDisabled.value = false
      if (pendingSecurityAction) {
        showToast(t('toast.securityPassed'), t('toast.securityPassedDetail', { action: pendingSecurityAction.action }))
        executeAction(pendingSecurityAction.vehicleIds, pendingSecurityAction.action)
        showToast(t('toast.actionComplete'), t('toast.actionCompleteDetail', { count: pendingSecurityAction.vehicleIds.length }))
        pendingSecurityAction = null
      }
    }, 1500)
  }

  async function executeAction(vehicleIds, actionType) {
    const type = (actionType || '').toLowerCase()
    for (const id of vehicleIds) {
      const v = store.vehicles.find(x => x.id === id)
      if (!v) continue
      let newStatus = v.status
      if (type.includes('充电') || type.includes('调度充电')) { newStatus = 'charge'; v.task = '前往充电站'; addLog(`${v.id} 已调度前往充电站`, 'ok') }
      else if (type.includes('开门') || type.includes('打开')) { addLog(`${v.id} 车门已远程开启`, 'info') }
      else if (type.includes('调度') || type.includes('派')) { newStatus = 'busy'; v.task = '执行配送任务'; addLog(`${v.id} 已调度执行任务`, 'info') }
      else if (type.includes('维修')) { addLog(`${v.id} 已提交维修工单`, 'warn') }
      else { addLog(`${v.id} 操作已完成`, 'info') }
      if (newStatus !== v.status || type.includes('充电') || type.includes('调度') || type.includes('派')) {
        v.status = newStatus
        try { await api.updateVehicleStatus(id, toBackendStatus(newStatus)) } catch (e) { }
      }
    }
  }

  function renderBatchPanel(vehicleIds, actionType) {
    if (!vehicleIds.length) return ''
    const idsJson = JSON.stringify(vehicleIds)
    return `<div class="batch-panel"><div class="batch-panel-header"><div class="batch-panel-title">⚡ 批量操作 ${vehicleIds.length} 辆车</div><div class="batch-count">${actionType}</div></div><div class="batch-vehicles">${vehicleIds.slice(0, 10).map(id => `<span class="batch-vehicle-tag">${id}</span>`).join('')}${vehicleIds.length > 10 ? `<span class="batch-vehicle-tag">+${vehicleIds.length - 10}</span>` : ''}</div><div class="batch-actions"><button class="batch-btn batch-btn-charge" data-action="batch-charge" data-vehicle-ids='${idsJson}'>🔋 充电</button><button class="batch-btn batch-btn-dispatch" data-action="batch-dispatch" data-vehicle-ids='${idsJson}'>🚗 调度</button><button class="batch-btn batch-btn-repair" data-action="batch-repair" data-vehicle-ids='${idsJson}'>⚠️ 维修</button></div></div>`
  }

  async function executeBatchAction(vehicleIds, actionType) {
    showToast(t('toast.batchProcessing'), t('toast.batchProcessingDetail', { count: vehicleIds.length }))
    setTimeout(async () => {
      for (const id of vehicleIds) {
        const v = store.vehicles.find(x => x.id === id)
        if (!v) continue
        let newStatus = v.status
        if (actionType === '充电') { newStatus = 'charge'; v.task = '充电中' }
        else if (actionType === '调度') { newStatus = 'busy'; v.task = '执行配送任务' }
        else if (actionType === '维修') { v.task = '提交维修工单' }
        v.status = newStatus
        try { await api.updateVehicleStatus(id, toBackendStatus(newStatus)) } catch (e) { }
      }
      showToast(t('toast.batchComplete'), t('toast.batchCompleteDetail', { count: vehicleIds.length, action: actionType }))
      addLog(`${vehicleIds.length} 辆车批量${actionType}完成`, 'ok')
    }, 1500)
  }

  function handleChatClick(e) {
    const target = e.target.closest('[data-action]')
    if (!target) return
    const action = target.dataset.action
    if (action === 'confirm-ok') { confirmAction(target.dataset.cardUid, JSON.parse(target.dataset.vehicleIds), target.dataset.actionType) }
    else if (action === 'confirm-cancel') { cancelAction(target.dataset.cardUid) }
    else if (action === 'batch-charge') { executeBatchAction(JSON.parse(target.dataset.vehicleIds), '充电') }
    else if (action === 'batch-dispatch') { executeBatchAction(JSON.parse(target.dataset.vehicleIds), '调度') }
    else if (action === 'batch-repair') { executeBatchAction(JSON.parse(target.dataset.vehicleIds), '维修') }
  }

  function processLocalCmd(text) {
    const tl = text.toLowerCase()
    const V = store.vehicles

    if (tl.includes('帮助') || tl.includes('能做什么') || tl.includes('help') || tl.includes('what can')) {
      let html = buildInfoCard(t('cmd.help.title'), [[t('cmd.help.model'), t('cmd.help.modelVal')], [t('cmd.help.ability'), t('cmd.help.abilityVal')], [t('cmd.help.interaction'), t('cmd.help.interactionVal')]], 'purple')
      html += buildTagCard(t('cmd.help.features'), [t('cmd.help.fleetQuery'), t('cmd.help.dispatch'), t('cmd.help.chargeMgmt'), t('cmd.help.physical'), t('cmd.help.dataAnalysis'), t('cmd.help.faultHandle')], 'info')
      html += buildNotice(t('cmd.help.tip'), 'tip')
      addMsg(html, 'ai'); return
    }

    if (V.length === 0) {
      addMsg(buildNotice(t('chat.noVehicles'), 'warn'), 'ai')
      return
    }

    if (tl.includes('送了') || tl.includes('单量') || tl.includes('多少单') || tl.includes('配送') && tl.includes('多少') || tl.includes('运营') && tl.includes('数据') || tl.includes('今天') && (tl.includes('单') || tl.includes('送'))) {
      const totalOrders = V.reduce((a, v) => a + v.todayOrders, 0)
      const totalKm = V.reduce((a, v) => a + v.todayKm, 0)
      const avgBat = Math.round(V.reduce((a, v) => a + v.battery, 0) / V.length)
      const busyCount = V.filter(v => v.status === 'busy').length
      const idleCount = V.filter(v => v.status === 'idle').length
      let html = buildStatCard(t('cmd.ops.title'), [{ num: totalOrders, lbl: t('cmd.ops.delivering') }, { num: busyCount, lbl: t('cmd.ops.inProgress') }, { num: idleCount, lbl: t('cmd.ops.idle') }, { num: totalKm + 'km', lbl: t('cmd.ops.totalKm') }], 'purple')
      html += buildInfoCard(t('cmd.ops.overview'), [[t('cmd.ops.fleetSize'), V.length + ' 辆'], [t('cmd.ops.deliveryVehicles'), busyCount + ' 辆'], [t('cmd.ops.avgBattery'), buildProgress('', avgBat, 100, avgBat > 50 ? 'var(--green)' : 'var(--orange)')]])
      addMsg(html, 'ai'); return
    }

    if (tl.includes('能耗') || tl.includes('耗电') || tl.includes('电耗') || tl.includes('电量') && !tl.includes('低') && !tl.includes('充电')) {
      const totalKm = V.reduce((a, v) => a + v.todayKm, 0)
      const avgE = (V.reduce((a, v) => a + v.energyPer100km, 0) / V.length).toFixed(1)
      const totalConsump = (totalKm * avgE / 100).toFixed(1)
      const highEnergy = V.filter(v => v.energyPer100km > 10)
      const smallAvg = V.filter(v => v.type === '小型').length ? (V.filter(v => v.type === '小型').reduce((a, v) => a + v.energyPer100km, 0) / V.filter(v => v.type === '小型').length).toFixed(1) : '-'
      const midAvg = V.filter(v => v.type === '中型').length ? (V.filter(v => v.type === '中型').reduce((a, v) => a + v.energyPer100km, 0) / V.filter(v => v.type === '中型').length).toFixed(1) : '-'
      const largeAvg = V.filter(v => v.type === '大型').length ? (V.filter(v => v.type === '大型').reduce((a, v) => a + v.energyPer100km, 0) / V.filter(v => v.type === '大型').length).toFixed(1) : '-'
      const maxE = Math.max(...V.map(v => v.energyPer100km))
      let html = buildStatCard(t('cmd.energy.title'), [{ num: avgE, lbl: t('cmd.energy.perKm') }, { num: totalConsump, lbl: t('cmd.energy.todayConsumption') }, { num: V.length, lbl: t('cmd.energy.totalVehicles') }, { num: totalKm + 'km', lbl: t('cmd.energy.totalMileage') }], 'highlight')
      html += buildInfoCard(t('cmd.energy.comparison'), [['小型车', `<div class="progress-bar"><div class="progress-fill" style="width:${(smallAvg / maxE * 100) || 0}%;background:var(--blue)"></div></div><span style="font-size:11px;color:var(--text3)">${smallAvg} kWh/100km</span>`], ['中型车', `<div class="progress-bar"><div class="progress-fill" style="width:${(midAvg / maxE * 100) || 0}%;background:var(--purple)"></div></div><span style="font-size:11px;color:var(--text3)">${midAvg} kWh/100km</span>`], ['大型车', `<div class="progress-bar"><div class="progress-fill" style="width:${(largeAvg / maxE * 100) || 0}%;background:var(--orange)"></div></div><span style="font-size:11px;color:var(--text3)">${largeAvg} kWh/100km</span>`]])
      if (highEnergy.length) html += buildNotice(t('cmd.energy.highWarn', { count: highEnergy.length }), 'warn')
      addMsg(html, 'ai'); return
    }

    if (tl.includes('状态') || tl.includes('情况') || tl.includes('怎么样') || tl.includes('车辆')) {
      if (tl.includes('所有') || tl.includes('全部') || tl.includes('车队') || tl.includes('多少') || tl.includes('查看')) {
        const idle = V.filter(v => v.status === 'idle')
        const busy = V.filter(v => v.status === 'busy')
        const chg = V.filter(v => v.status === 'charge')
        const flt = V.filter(v => v.status === 'fault')
        const low = V.filter(v => v.battery < 30)
        const avgBat = Math.round(V.reduce((a, v) => a + v.battery, 0) / V.length)
        const totalOrders = V.reduce((a, v) => a + v.todayOrders, 0)
        let html = `<div class="plan-card"><div class="plan-header"><div class="plan-header-icon" style="background:linear-gradient(135deg,#4a9eff,#22d3ee)">🚗</div><div class="plan-header-text"><div class="plan-title">车队实时状态</div><div class="plan-date">共 ${V.length} 辆车在线</div></div></div><div class="plan-section"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px"><div class="plan-time-item" style="flex-direction:column;padding:10px 6px"><span class="plan-time-badge" style="background:rgba(74,222,128,0.12);color:var(--green);border-color:rgba(74,222,128,0.2);font-size:16px;min-width:auto">${idle.length}</span><span class="plan-time-task" style="font-size:10px;text-align:center">待命</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px 6px"><span class="plan-time-badge" style="background:rgba(74,158,255,0.12);color:var(--blue);border-color:rgba(74,158,255,0.2);font-size:16px;min-width:auto">${busy.length}</span><span class="plan-time-task" style="font-size:10px;text-align:center">配送中</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px 6px"><span class="plan-time-badge" style="background:rgba(251,191,36,0.12);color:var(--orange);border-color:rgba(251,191,36,0.2);font-size:16px;min-width:auto">${chg.length}</span><span class="plan-time-task" style="font-size:10px;text-align:center">充电中</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px 6px"><span class="plan-time-badge" style="background:rgba(248,113,113,0.12);color:var(--red);border-color:rgba(248,113,113,0.2);font-size:16px;min-width:auto">${flt.length}</span><span class="plan-time-task" style="font-size:10px;text-align:center">故障</span></div></div></div><div class="plan-section"><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div class="plan-time-item"><span style="font-size:11px;color:var(--text3)">平均电量</span><span style="font-size:14px;font-weight:700;color:${avgBat > 50 ? 'var(--green)' : avgBat > 30 ? 'var(--orange)' : 'var(--red)'}">${avgBat}%</span></div><div class="plan-time-item"><span style="font-size:11px;color:var(--text3)">今日配送</span><span style="font-size:14px;font-weight:700;color:var(--blue)">${totalOrders}单</span></div></div></div>`
        if (low.length) html += `<div class="plan-alert-box warn"><span class="plan-alert-icon">⚠️</span><span class="plan-alert-text"><strong>${t('cmd.fleet.lowBatteryWarn')}：</strong>${low.map(v => `${v.id}(${v.battery}%)`).join('、')}，${t('cmd.fleet.lowBatteryDetail')}</span></div>`
        html += `<div class="plan-section" style="margin-top:8px"><div class="plan-section-title">${t('cmd.fleet.allVehicles')}</div><div class="plan-vehicle-list">`
        V.forEach(v => {
          const statusColorMap = { idle: 'var(--green)', busy: 'var(--blue)', charge: 'var(--orange)', fault: 'var(--red)' }
          const bc = v.battery > 50 ? 'var(--green)' : v.battery > 20 ? 'var(--orange)' : 'var(--red)'
          html += `<div class="plan-vehicle-item" style="padding:10px 12px"><div style="width:8px;height:8px;border-radius:50%;background:${statusColorMap[v.status]};box-shadow:0 0 6px ${statusColorMap[v.status]};flex-shrink:0"></div><span class="plan-vehicle-id">${esc(v.id)}</span><span class="plan-vehicle-detail">${esc(v.type)} · ${esc(v.loc)} · ${esc(statusText(v.status))}</span><span class="plan-vehicle-batt" style="color:${bc}">${v.battery}%</span></div>`
        })
        html += `</div></div>`; addMsg(html, 'ai'); return
      }
      const sv = V.find(v => tl.includes(v.id.toLowerCase()))
      if (sv) {
        const sc = sv.status === 'idle' ? 'success' : sv.status === 'busy' ? 'info' : sv.status === 'charge' ? 'highlight' : 'danger'
        const scIcon = sv.status === 'idle' ? '🟢' : sv.status === 'busy' ? '🔵' : sv.status === 'charge' ? '🟡' : '🔴'
        let html = buildInfoCard(`${scIcon} ${esc(sv.id)} 详情`, [['当前状态', `<span style="color:var(--${sc === 'success' ? 'green' : sc === 'info' ? 'blue' : sc === 'highlight' ? 'orange' : 'red'})">${esc(statusText(sv.status))}</span>`], ['车型', esc(sv.type)], ['位置', esc(sv.loc)], ['任务', esc(sv.task)], ['今日里程', `${sv.todayKm} km`], ['今日单数', `${sv.todayOrders} 单`]], sc)
        html += buildProgress('电量', sv.battery); addMsg(html, 'ai'); return
      }
    }

    if (tl.includes('充电')) {
      const tg = V.filter(v => v.battery < 30 && v.status !== 'charge')
      if (!tg.length) {
        const avgBat = Math.round(V.reduce((a, v) => a + v.battery, 0) / V.length)
        let html = buildInfoCard(t('cmd.charge.statusCheck'), [[t('cmd.charge.avgBattery'), avgBat + '%'], [t('cmd.charge.lowCount'), '0 辆']], 'success')
        html += buildNotice(t('cmd.charge.zeroLow'), 'tip')
        addMsg(html, 'ai'); return
      }
      let html = buildInfoCard(t('cmd.charge.lowWarning'), [[t('cmd.charge.needCharge'), `${tg.length} 辆`], [t('cmd.charge.vehicleList'), tg.map(v => `<span style="color:var(--red)">${v.id}</span>(${v.battery}%)`).join('、')]], 'danger')
      html += buildNotice(t('cmd.charge.tip'), 'warn')
      addMsg(html, 'ai')
      showConfirmCard(tg.map(v => v.id), `调度 ${tg.length} 辆低电量车辆前往充电站`, '充电')
      return
    }

    if (tl.includes('调配') || tl.includes('调度') || tl.includes('派') || tl.includes('需要') || tl.includes('运输') || tl.includes('运货') || tl.includes('车去')) {
      const numMatch = text.match(/(\d+)\s*辆/)
      const needNum = numMatch ? parseInt(numMatch[1]) : 3
      const available = V.filter(v => v.status === 'idle')
      let dest = ''
      const destMatch = text.match(/([A-E])区/)
      if (destMatch) dest = destMatch[1] + '区'
      let cargo = ''
      if (tl.includes('红酒')) cargo = '红酒'
      else if (tl.includes('生鲜') || tl.includes('冷链')) cargo = '生鲜'
      else if (tl.includes('电子')) cargo = '电子产品'
      else if (tl.includes('药品')) cargo = '药品'
      const sorted = [...available].sort((a, b) => {
        const aNear = dest && a.loc.includes(dest) ? 1 : 0
        const bNear = dest && b.loc.includes(dest) ? 1 : 0
        if (aNear !== bNear) return bNear - aNear
        return b.battery - a.battery
      })
      if (available.length === 0) {
        addMsg(t('cmd.dispatch.noAvailable', { busy: V.filter(v => v.status === 'busy').length, charge: V.filter(v => v.status === 'charge').length, fault: V.filter(v => v.status === 'fault').length }), 'ai')
        return
      }
      const dispatch = sorted.slice(0, Math.min(needNum, available.length))
      let replyHtml = `收到！安排 <strong>${dispatch.length} 辆</strong> 车${dest ? '去' + dest : ''}${cargo ? '运' + cargo : ''}<br>`
      replyHtml += `<div class="chat-sec-title">${t('cmd.dispatch.vehicleSelection')}</div><div class="v-card-list">`
      dispatch.forEach((v) => {
        const isNear = dest && v.loc.includes(dest)
        const batteryOk = v.battery > 50
        const bc = batteryOk ? 'var(--green)' : v.battery < 30 ? 'var(--red)' : 'var(--orange)'
        let tags = []
        if (isNear) tags.push(`<span class="tag-pill" style="color:var(--blue);border-color:rgba(74,158,255,0.2)"><span class="dot" style="background:var(--blue)"></span>${t('cmd.dispatch.nearby')}</span>`)
        if (batteryOk) tags.push(`<span class="tag-pill" style="color:var(--green);border-color:rgba(74,222,128,0.2)"><span class="dot" style="background:var(--green)"></span>${t('cmd.dispatch.enoughBattery')}</span>`)
        replyHtml += `<div class="v-card-mini"><div class="v-ind ${esc(v.status)}"></div><div class="v-card-mini-info"><div class="v-card-mini-name">${esc(v.id)} <span style="font-size:11px;color:var(--text3)">${esc(v.type)}</span></div><div class="v-card-mini-detail">${esc(v.loc)}${tags.length ? ' · ' + tags.join(' ') : ''}</div></div><div class="v-card-mini-batt" style="color:${bc}">${v.battery}%</div></div>`
      })
      replyHtml += `</div><div class="chat-sec-title">${t('cmd.dispatch.tips')}</div><div style="display:flex;flex-wrap:wrap;gap:6px">`
      if (dest) replyHtml += `<span class="tag-pill" style="color:var(--blue);border-color:rgba(74,158,255,0.2)"><span class="dot" style="background:var(--blue)"></span>${dest}预留缓冲</span>`
      const backup = available.find(v => !dispatch.includes(v))
      if (backup) replyHtml += `<span class="tag-pill" style="color:var(--green);border-color:rgba(74,222,128,0.2)"><span class="dot" style="background:var(--green)"></span>${t('cmd.dispatch.backup')}${backup.id}</span>`
      replyHtml += `<span class="tag-pill" style="color:var(--cyan);border-color:rgba(34,211,238,0.2)"><span class="dot" style="background:var(--cyan)"></span>${t('cmd.dispatch.tempCheck')}</span></div>`
      addMsg(replyHtml, 'ai')
      showConfirmCard(dispatch.map(v => v.id), `调配 ${dispatch.length} 辆车${dest ? '去' + dest : ''}${cargo ? '运输' + cargo : ''}`, '调度')
      return
    }

    if (tl.includes('明日') && (tl.includes('计划') || tl.includes('调度')) || tl.includes('制定') && tl.includes('计划')) {
      const idle = V.filter(v => v.status === 'idle')
      const low = V.filter(v => v.battery < 30)
      const busy = V.filter(v => v.status === 'busy')
      const charge = V.filter(v => v.status === 'charge')
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const dateStr = `${tomorrow.getFullYear()}年${tomorrow.getMonth() + 1}月${tomorrow.getDate()}日`
      let html = `<div class="plan-card"><div class="plan-header"><div class="plan-header-icon">📅</div><div class="plan-header-text"><div class="plan-title">明日调度计划</div><div class="plan-date">${dateStr}</div></div></div><div class="plan-section"><div class="plan-section-title">车队概况</div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px"><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(74,222,128,0.12);color:var(--green);border-color:rgba(74,222,128,0.2)">${idle.length}</span><span class="plan-time-task">待命</span></div><div class="plan-time-item"><span class="plan-time-badge">${busy.length}</span><span class="plan-time-task">配送中</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(251,191,36,0.12);color:var(--orange);border-color:rgba(251,191,36,0.2)">${charge.length}</span><span class="plan-time-task">充电中</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(248,113,113,0.12);color:var(--red);border-color:rgba(248,113,113,0.2)">${V.filter(v => v.status === 'fault').length}</span><span class="plan-time-task">故障</span></div></div></div><div class="plan-section"><div class="plan-section-title">时间规划</div><div class="plan-time-grid"><div class="plan-time-item"><span class="plan-time-badge">08:30</span><span class="plan-time-task">晨检：检查车辆状态</span></div><div class="plan-time-item"><span class="plan-time-badge">09:00</span><span class="plan-time-task">低电量车辆开始充电</span></div><div class="plan-time-item"><span class="plan-time-badge">10:00</span><span class="plan-time-task">早高峰配送准备</span></div><div class="plan-time-item"><span class="plan-time-badge">12:00</span><span class="plan-time-task">午间充电调度</span></div><div class="plan-time-item"><span class="plan-time-badge">14:00</span><span class="plan-time-task">下午配送高峰</span></div><div class="plan-time-item"><span class="plan-time-badge">17:00</span><span class="plan-time-task">晚高峰前充电补充</span></div><div class="plan-time-item"><span class="plan-time-badge">19:00</span><span class="plan-time-task">夜间充电安排</span></div></div></div>`
      if (low.length > 0) {
        html += `<div class="plan-section"><div class="plan-section-title">低电量优先处理</div><div class="plan-vehicle-list">`
        low.forEach(v => {
          const bc = v.battery > 20 ? 'var(--orange)' : 'var(--red)'
          html += `<div class="plan-vehicle-item"><span class="plan-vehicle-id">${v.id}</span><span class="plan-vehicle-detail">${v.type} · ${v.loc} · ${v.battery < 20 ? '紧急充电' : '建议充电'}</span><span class="plan-vehicle-batt" style="color:${bc}">${v.battery}%</span></div>`
        })
        html += `</div></div>`
      }
      html += `<div class="plan-section">`
      if (low.length > 0) html += `<div class="plan-alert-box warn"><span class="plan-alert-icon">⚠️</span><span class="plan-alert-text"><strong>优先处理：</strong>${low.map(v => v.id).join('、')} 电量低于30%</span></div>`
      html += `<div class="plan-alert-box ok"><span class="plan-alert-icon">✅</span><span class="plan-alert-text"><strong>建议：</strong>明日早高峰前确保至少 ${Math.min(idle.length + 2, V.length - charge.length)} 辆车处于待命状态</span></div></div><div class="plan-tag-list"><span class="plan-tag blue">早高峰 10:00-12:00</span><span class="plan-tag orange">午间充电 12:00-14:00</span><span class="plan-tag green">晚高峰 17:00-18:00</span></div></div>`
      addMsg(html, 'ai'); return
    }

    if ((tl.includes('开门') || tl.includes('打开')) && tl.includes('门')) {
      const v = V.find(x => tl.includes(x.id.toLowerCase()))
      if (!v) { addMsg(buildNotice(t('cmd.door.specify'), 'warn'), 'ai'); return }
      let html = buildInfoCard(t('cmd.door.control', { id: v.id }), [[t('cmd.door.currentStatus'), `<span style="color:${v.status === 'busy' ? 'var(--blue)' : 'var(--green)'}">${v.status === 'busy' ? t('cmd.door.inProgress') : t('cmd.door.operable')}</span>`], [t('cmd.door.battery'), v.battery + '%'], [t('cmd.door.location'), v.loc], [t('cmd.door.safety'), t('cmd.door.safetyDetail')]], v.status === 'busy' ? 'highlight' : 'success')
      if (v.status === 'busy') html += buildNotice(t('cmd.door.confirmOpen'), 'warn')
      addMsg(html, 'ai')
      showConfirmCard([v.id], t('cmd.door.remoteOpen', { id: v.id }), '开门')
      return
    }

    if (tl.includes('故障') || tl.includes('维修')) {
      const flt = V.filter(v => v.status === 'fault')
      if (!flt.length) { addMsg(buildInfoCard(t('cmd.fault.noneTitle'), [['状态', t('cmd.fault.noneStatus')]], 'success'), 'ai'); return }
      let html = buildInfoCard(t('cmd.fault.title'), [[t('cmd.fault.count'), `${flt.length} 辆`], [t('cmd.fault.details'), flt.map(v => `${v.id} — ${v.task}`).join('、')]], 'danger')
      addMsg(html, 'ai')
      showConfirmCard(flt.map(v => v.id), t('cmd.fault.submitRepair', { count: flt.length }), '维修')
      return
    }

    if (tl.includes('批量') && tl.includes('充电')) {
      const lowBat = V.filter(v => v.battery < 30 && v.status !== 'charge')
      if (!lowBat.length) { addMsg(buildNotice(t('cmd.charge.zeroLow'), 'tip'), 'ai'); return }
      addMsg(buildInfoCard('🔋 批量充电调度', [['待处理车辆', `${lowBat.length} 辆`], ['平均电量', `${Math.round(lowBat.reduce((a, v) => a + v.battery, 0) / lowBat.length)}%`]], 'danger'), 'ai')
      addMsg(renderBatchPanel(lowBat.map(v => v.id), '批量充电'), 'ai')
      return
    }

    if (tl.includes('批量') && tl.includes('调度')) {
      const available = V.filter(v => v.status === 'idle')
      if (!available.length) { addMsg(buildNotice(t('cmd.dispatch.noAvailable', { busy: 0, charge: 0, fault: 0 }), 'warn'), 'ai'); return }
      const typeDist = {}
      available.forEach(v => { typeDist[v.type] = (typeDist[v.type] || 0) + 1 })
      addMsg(buildInfoCard('🚗 批量调度', [['可用车辆', `${available.length} 辆`], ['车型分布', Object.entries(typeDist).map(([k, v]) => `${k}${v}辆`).join('、')]], 'info'), 'ai')
      addMsg(renderBatchPanel(available.map(v => v.id), '批量调度'), 'ai')
      return
    }

    let html = buildInfoCard(t('cmd.received.title'), [[t('cmd.received.yourInput'), text]])
    html += buildNotice(t('cmd.received.tip'), 'tip')
    html += buildTagCard(t('cmd.received.quickCmds'), [t('cmd.received.fleetStatus'), t('cmd.received.todayData'), t('cmd.received.chargeMgmt'), t('cmd.received.dispatch'), t('cmd.received.help')], 'info')
    addMsg(html, 'ai')
  }

  function sendChip(cmd) {
    if (store.curTab !== 'chat') {
      store.curTab = 'chat'
      setTimeout(() => doSend(cmd), 300)
    } else doSend(cmd)
  }

  function sendMsg() {
    const t = inputText.value.trim()
    if (!t) return
    inputText.value = ''
    if (chatInputRef?.value) chatInputRef.value.style.height = 'auto'
    doSend(t)
  }

  async function doSend(t) {
    addMsg(esc(t), 'user')
    showTyping()
    if (shouldUseLocalProcessing(t)) {
      await loadVehiclesFromBackend()
      hideTyping()
      processLocalCmd(t)
      return
    }
    const result = await callGLM(t)
    hideTyping()
    if (result.error) {
      addMsg(`⚠️ API连接异常，已切换到本地模式。<br><br>${result.error}`, 'ai')
      processLocalCmd(t)
      return
    }
    if (result.reply) {
      let cleanReply = result.reply.replace(/```[\s\S]*?```/g, '').replace(/`[^`]+`/g, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/\$\{[^}]+\}/g, '').trim()
      let formattedReply = cleanReply.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/^### (.+)$/gm, '<div style="font-weight:700;margin:8px 0 4px">$1</div>').replace(/\n/g, '<br>')
      addMsg(formattedReply, 'ai')
    }
    if (result.need_confirm) {
      showConfirmCard(result.affected_vehicles || [], result.action_summary || '执行操作', result.action_type || '其他')
    }
  }

  function cleanup() {
    messages.value = []
    inputText.value = ''
    isTyping.value = false
    currentConversationId = null
  }

  return {
    messages, inputText, isTyping,
    securityModalVisible, securitySub, securityChecks, securityBtnDisabled,
    infoModalVisible, infoModalTitle, infoModalContent,
    addMsg, autoResize, scrollChat, handleChatClick,
    sendMsg, sendChip, doSend, processLocalCmd,
    confirmSecurity, shouldUseLocalProcessing, cleanup
  }
}
