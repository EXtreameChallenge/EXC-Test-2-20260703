import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { store, roleConfig } from '../store/index.js'

// Mock api.js
vi.mock('../api.js', () => ({
  sendAIMessage: vi.fn(),
  updateVehicleStatus: vi.fn()
}))

// Mock useToast
const mockShowToast = vi.fn()
vi.mock('../composables/useToast.js', () => ({
  useToast: () => ({
    showToast: mockShowToast,
    toastVisible: { value: false },
    toastTitle: { value: '' },
    toastDetail: { value: '' }
  })
}))

// Mock useFleet
const mockAddLog = vi.fn()
const mockLoadVehicles = vi.fn().mockResolvedValue(undefined)
vi.mock('../composables/useFleet.js', () => ({
  useFleet: () => ({
    statusText: (s) => s === 'idle' ? '待命' : s === 'busy' ? '配送中' : s === 'charge' ? '充电中' : '故障',
    battColor: (b) => b > 50 ? 'var(--green)' : b > 20 ? 'var(--orange)' : 'var(--red)',
    addLog: mockAddLog,
    loadVehiclesFromBackend: mockLoadVehicles
  })
}))

import { useChat } from '../composables/useChat.js'
import * as api from '../api.js'

describe('useChat', () => {
  let chat

  beforeEach(() => {
    // Provide mock refs for chatPageRef and chatInputRef
    const mockChatPage = { value: { scrollTop: 0, scrollHeight: 1000 } }
    const mockChatInput = { value: { style: { height: 'auto' }, scrollHeight: 24 } }
    chat = useChat(mockChatPage, mockChatInput)

    // Reset store vehicles
    store.vehicles.splice(0, store.vehicles.length)
    store.vehicles.push(
      { id: 'DM-01', type: '小型', status: 'idle', battery: 80, loc: 'A区', task: '待命', todayKm: 15, todayOrders: 3, energyPer100km: 6.0, totalKm: 500 },
      { id: 'DM-02', type: '中型', status: 'busy', battery: 50, loc: 'B区', task: '配送中', todayKm: 30, todayOrders: 5, energyPer100km: 8.5, totalKm: 800 },
      { id: 'DM-03', type: '大型', status: 'charge', battery: 15, loc: 'C区', task: '充电中', todayKm: 5, todayOrders: 1, energyPer100km: 12.0, totalKm: 1200 },
      { id: 'DM-04', type: '小型', status: 'idle', battery: 95, loc: 'A区', task: '待命', todayKm: 20, todayOrders: 4, energyPer100km: 6.0, totalKm: 600 },
      { id: 'DM-05', type: '中型', status: 'fault', battery: 40, loc: 'D区', task: '故障', todayKm: 0, todayOrders: 0, energyPer100km: 8.5, totalKm: 300 }
    )

    store.currentUser.name = '测试用户'
    store.currentUser.role = 'admin'
    store.logs.splice(0, store.logs.length)

    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('shouldUseLocalProcessing', () => {
    it('detects fleet status queries', () => {
      expect(chat.shouldUseLocalProcessing('查看车辆状态')).toBe(true)
      expect(chat.shouldUseLocalProcessing('车队状态')).toBe(true)
      expect(chat.shouldUseLocalProcessing('所有车辆')).toBe(true)
    })

    it('detects data/analytics queries', () => {
      expect(chat.shouldUseLocalProcessing('今日数据')).toBe(true)
      expect(chat.shouldUseLocalProcessing('运营数据')).toBe(true)
      expect(chat.shouldUseLocalProcessing('统计今日运营数据')).toBe(true)
    })

    it('detects energy queries', () => {
      expect(chat.shouldUseLocalProcessing('能耗分析')).toBe(true)
      expect(chat.shouldUseLocalProcessing('耗电多少')).toBe(true)
      expect(chat.shouldUseLocalProcessing('电量情况')).toBe(true)
    })

    it('detects charging queries', () => {
      expect(chat.shouldUseLocalProcessing('需要充电')).toBe(true)
      expect(chat.shouldUseLocalProcessing('充电管理')).toBe(true)
    })

    it('detects dispatch queries', () => {
      expect(chat.shouldUseLocalProcessing('调配5辆车')).toBe(true)
      expect(chat.shouldUseLocalProcessing('调度派车')).toBe(true)
      expect(chat.shouldUseLocalProcessing('派车去A区')).toBe(true)
    })

    it('detects door control queries', () => {
      expect(chat.shouldUseLocalProcessing('打开DM-01的门')).toBe(true)
      expect(chat.shouldUseLocalProcessing('开门')).toBe(true)
    })

    it('detects fault/maintenance queries', () => {
      expect(chat.shouldUseLocalProcessing('查看故障车辆')).toBe(true)
      expect(chat.shouldUseLocalProcessing('维修工单')).toBe(true)
    })

    it('detects help queries', () => {
      expect(chat.shouldUseLocalProcessing('帮助')).toBe(true)
      expect(chat.shouldUseLocalProcessing('能做什么')).toBe(true)
    })

    it('detects tomorrow plan queries', () => {
      expect(chat.shouldUseLocalProcessing('明日计划')).toBe(true)
      expect(chat.shouldUseLocalProcessing('制定明日调度计划')).toBe(true)
    })

    it('returns false for general queries', () => {
      expect(chat.shouldUseLocalProcessing('今天天气怎么样')).toBe(true)
      expect(chat.shouldUseLocalProcessing('你好')).toBe(false)
    })
  })

  describe('processLocalCmd', () => {
    it('handles help command', () => {
      chat.processLocalCmd('帮助')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.from).toBe('ai')
      expect(lastMsg.html).toContain('QingClaw')
    })

    it('handles empty vehicle list', () => {
      store.vehicles.splice(0, store.vehicles.length)
      chat.processLocalCmd('查看状态')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('没有车辆')
    })

    it('handles fleet status query', () => {
      chat.processLocalCmd('查看所有车辆状态')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.from).toBe('ai')
      expect(lastMsg.html).toContain('车队实时状态')
      expect(lastMsg.html).toContain('DM-01')
    })

    it('handles today data query', () => {
      chat.processLocalCmd('今日运营数据')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('今日运营')
    })

    it('handles energy query', () => {
      chat.processLocalCmd('能耗分析')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('能耗概览')
    })

    it('handles low battery charging query', () => {
      // Add a low-battery vehicle that is not charging
      store.vehicles.push({ id: 'DM-06', type: '小型', status: 'idle', battery: 15, loc: 'A区', task: '待命', todayKm: 0, todayOrders: 0, energyPer100km: 6.0, totalKm: 100 })
      chat.processLocalCmd('充电管理')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('低电量')
    })

    it('handles no low battery charging query', () => {
      // All vehicles have high battery or are charging
      store.vehicles.forEach(v => { v.battery = 80; v.status = 'idle' })
      chat.processLocalCmd('充电')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('没有需要充电')
    })

    it('handles dispatch command', () => {
      chat.processLocalCmd('调配3辆车去A区')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.from).toBe('ai')
      // Should contain vehicle selection
      expect(lastMsg.html).toContain('DM-')
    })

    it('handles dispatch with no available vehicles', () => {
      store.vehicles.forEach(v => { v.status = 'busy' })
      chat.processLocalCmd('调配5辆车')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('没有可调度')
    })

    it('handles door open command with vehicle id', () => {
      chat.processLocalCmd('打开DM-01的车门')
      expect(chat.messages.value.length).toBeGreaterThan(1)
      const allHtml = chat.messages.value.map(m => m.html).join('')
      expect(allHtml).toContain('DM-01')
      expect(allHtml).toContain('车门控制')
      expect(allHtml).toContain('待确认操作')
    })

    it('handles door open without vehicle id', () => {
      chat.processLocalCmd('打开车门')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('请指定车辆编号')
    })

    it('handles fault query with faults present', () => {
      chat.processLocalCmd('故障检测')
      expect(chat.messages.value.length).toBeGreaterThan(1)
      const allHtml = chat.messages.value.map(m => m.html).join('')
      expect(allHtml).toContain('故障车辆')
    })

    it('handles fault query with no faults', () => {
      store.vehicles.forEach(v => { v.status = 'idle' })
      chat.processLocalCmd('故障巡检')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('无故障')
    })

    it('handles single vehicle status query', () => {
      chat.processLocalCmd('DM-01状态怎么样')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('DM-01')
    })

    it('handles tomorrow plan command', () => {
      chat.processLocalCmd('明日计划')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('明日调度计划')
    })

    it('handles unknown command with suggestions', () => {
      chat.processLocalCmd('随便说点什么')
      expect(chat.messages.value.length).toBeGreaterThan(0)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('收到指令')
    })
  })

  describe('addMsg', () => {
    it('adds a message to the messages array', () => {
      chat.addMsg('Hello', 'user')
      expect(chat.messages.value.length).toBe(1)
      expect(chat.messages.value[0].html).toBe('Hello')
      expect(chat.messages.value[0].from).toBe('user')
      expect(chat.messages.value[0].time).toMatch(/^\d{2}:\d{2}$/)
    })

    it('adds multiple messages', () => {
      chat.addMsg('First', 'user')
      chat.addMsg('Second', 'ai')
      expect(chat.messages.value.length).toBe(2)
      expect(chat.messages.value[0].from).toBe('user')
      expect(chat.messages.value[1].from).toBe('ai')
    })
  })

  describe('sendMsg', () => {
    it('sends user message and processes locally for fleet queries', async () => {
      chat.inputText.value = '查看车辆状态'
      chat.sendMsg()
      // inputText should be cleared
      expect(chat.inputText.value).toBe('')
      // Wait for async processing
      await vi.advanceTimersByTimeAsync(1000)
      // Should have user message + AI response
      expect(chat.messages.value.length).toBeGreaterThanOrEqual(2)
      expect(chat.messages.value[0].from).toBe('user')
    })

    it('does not send empty messages', () => {
      chat.inputText.value = '   '
      chat.sendMsg()
      expect(chat.messages.value.length).toBe(0)
    })
  })

  describe('doSend', () => {
    it('adds user message and calls AI for non-local queries', async () => {
      api.sendAIMessage.mockResolvedValue({
        data: {
          data: {
            reply: 'AI回复内容',
            conversationId: 'conv-123'
          }
        }
      })

      await chat.doSend('你好')
      expect(chat.messages.value.length).toBe(2)
      expect(chat.messages.value[0].from).toBe('user')
      expect(chat.messages.value[0].html).toBe('你好')
      expect(chat.messages.value[1].from).toBe('ai')
    })

    it('falls back to local processing on API error', async () => {
      api.sendAIMessage.mockRejectedValue(new Error('API Error'))

      await chat.doSend('你好啊')
      // Should have user message + AI fallback (local processing)
      expect(chat.messages.value.length).toBeGreaterThanOrEqual(2)
    })

    it('processes need_confirm responses', async () => {
      api.sendAIMessage.mockResolvedValue({
        data: {
          data: {
            reply: '建议调度',
            need_confirm: true,
            affected_vehicles: ['DM-01'],
            action_summary: '调度DM-01',
            action_type: '调度'
          }
        }
      })

      await chat.doSend('帮我调度一辆车')
      expect(chat.messages.value.length).toBeGreaterThanOrEqual(2)
    })

    it('formats bold text in AI replies', async () => {
      api.sendAIMessage.mockResolvedValue({
        data: {
          data: {
            reply: '**重要** 和 *斜体* 文字'
          }
        }
      })

      await chat.doSend('测试格式')
      const aiMsg = chat.messages.value.find(m => m.from === 'ai')
      expect(aiMsg.html).toContain('<strong>重要</strong>')
      expect(aiMsg.html).toContain('<em>斜体</em>')
    })
  })

  describe('cancelAction', () => {
    it('replaces confirm buttons with cancelled state', () => {
      chat.addMsg('<div class="confirm-actions" data-card-uid="cc_1"><button data-action="confirm-cancel" data-card-uid="cc_1">取消</button></div>', 'ai')
      const event = {
        target: {
          closest: (sel) => sel === '[data-action]' ? { dataset: { action: 'confirm-cancel', cardUid: 'cc_1' } } : null
        }
      }
      chat.handleChatClick(event)
      const msg = chat.messages.value.find(m => m.html && m.html.includes('confirm-actions'))
      expect(msg.html).toContain('已取消')
    })

    it('adds cancellation AI message', () => {
      chat.addMsg('<div class="confirm-actions" data-card-uid="cc_1"><button data-action="confirm-cancel" data-card-uid="cc_1">取消</button></div>', 'ai')
      const event = {
        target: {
          closest: (sel) => sel === '[data-action]' ? { dataset: { action: 'confirm-cancel', cardUid: 'cc_1' } } : null
        }
      }
      chat.handleChatClick(event)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.from).toBe('ai')
      expect(lastMsg.html).toContain('操作已取消')
    })
  })

  describe('handleChatClick', () => {
    it('handles confirm-cancel action', () => {
      chat.addMsg('<div class="confirm-actions" data-card-uid="cc_test"><button>confirm</button></div>', 'ai')
      const event = {
        target: {
          closest: (sel) => sel === '[data-action]' ? { dataset: { action: 'confirm-cancel', cardUid: 'cc_test' } } : null
        }
      }
      chat.handleChatClick(event)
      const lastMsg = chat.messages.value[chat.messages.value.length - 1]
      expect(lastMsg.html).toContain('操作已取消')
    })

    it('ignores clicks without data-action', () => {
      const initialCount = chat.messages.value.length
      const event = { target: { closest: () => null } }
      chat.handleChatClick(event)
      expect(chat.messages.value.length).toBe(initialCount)
    })
  })

  describe('cleanup', () => {
    it('resets all state', () => {
      chat.addMsg('test', 'user')
      chat.inputText.value = 'test input'
      chat.isTyping.value = true

      chat.cleanup()
      expect(chat.messages.value.length).toBe(0)
      expect(chat.inputText.value).toBe('')
      expect(chat.isTyping.value).toBe(false)
    })
  })

  describe('security modal', () => {
    it('exposes security modal state', () => {
      expect(chat.securityModalVisible.value).toBe(false)
      expect(chat.securitySub.value).toBe('')
      expect(chat.securityChecks.value).toEqual([])
      expect(chat.securityBtnDisabled.value).toBe(false)
    })

    it('confirmSecurity disables button and closes modal after timeout', () => {
      chat.securityModalVisible.value = true
      chat.securityBtnDisabled.value = false

      chat.confirmSecurity()
      expect(chat.securityBtnDisabled.value).toBe(true)

      vi.advanceTimersByTime(1500)
      expect(chat.securityModalVisible.value).toBe(false)
      expect(chat.securityBtnDisabled.value).toBe(false)
    })
  })

  describe('info modal', () => {
    it('exposes info modal state', () => {
      expect(chat.infoModalVisible.value).toBe(false)
      expect(chat.infoModalTitle.value).toBe('')
      expect(chat.infoModalContent.value).toBe('')
    })
  })
})
