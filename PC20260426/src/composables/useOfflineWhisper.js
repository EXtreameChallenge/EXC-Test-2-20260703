import { ref, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { pipeline, env } from '@xenova/transformers'

// 使用本地模型文件（从 public/models/ 加载）
env.allowRemoteModels = false
env.localModelPath = '/models/'

let transcriber = null
let audioContext = null
let mediaStream = null
let processor = null
let source = null
let audioChunks = []
let silenceTimer = null
let maxTimer = null

const SILENCE_THRESHOLD = 8
const SILENCE_DURATION = 1800
const MAX_RECORDING_MS = 30000
const SAMPLE_RATE = 16000

let modelLoadAttempts = 0
const MAX_MODEL_RETRIES = 3
let modelLoading = false

async function getTranscriber(progressCallback) {
  if (transcriber) return transcriber
  if (modelLoading) return null
  modelLoading = true
  try {
    const t = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
      quantized: true,
      progress_callback: (progress) => {
        if (progressCallback && progress.status === 'download') {
          const pct = progress.progress != null ? Math.round(progress.progress * 100) : 0
          progressCallback(pct, progress.file || progress.name || '')
        }
      }
    })
    transcriber = t
    modelLoading = false
    modelLoadAttempts = 0
    return t
  } catch (e) {
    modelLoading = false
    throw e
  }
}

export function useOfflineWhisper(inputTextRef, autoResizeFn) {
  const isRecording = ref(false)
  const volumeLevel = ref(0)
  const isModelLoading = ref(false)
  const modelLoaded = ref(false)
  const modelProgress = ref(0)
  const modelProgressFile = ref('')

  async function toggleVoice() {
    if (isRecording.value) {
      stopVoice()
      return
    }

    if (!modelLoaded.value) {
      isModelLoading.value = true
      modelProgress.value = 0
      if (inputTextRef) inputTextRef.value = '正在加载语音模型（首次需下载约75MB）...'
      try {
        await getTranscriber((pct, file) => {
          modelProgress.value = pct
          modelProgressFile.value = file || ''
          if (inputTextRef) inputTextRef.value = file
            ? `正在下载模型: ${file} (${pct}%)`
            : `正在加载语音模型... (${pct}%)`
        })
        modelLoaded.value = true
        isModelLoading.value = false
        if (inputTextRef) inputTextRef.value = ''
      } catch (e) {
        isModelLoading.value = false
        modelLoadAttempts++
        const canRetry = modelLoadAttempts < MAX_MODEL_RETRIES
        ElMessage.error(`语音模型加载失败: ${e.message}${canRetry ? '，可再次点击重试' : ''}`)
        if (inputTextRef) inputTextRef.value = canRetry
          ? '模型加载失败，再次点击麦克风重试'
          : `模型加载失败(${MAX_MODEL_RETRIES}次)，请刷新页面或切换其他语音方案`
        return
      }
    }

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      ElMessage.warning('请在浏览器设置中允许麦克风访问')
      return
    }

    audioChunks = []
    audioContext = new AudioContext()

    // 检测是否支持 ScriptProcessor（部分浏览器已移除）
    if (typeof audioContext.createScriptProcessor !== 'function') {
      ElMessage.error('您的浏览器不支持录音处理，请使用 Chrome/Edge 最新版本')
      mediaStream.getTracks().forEach(t => t.stop())
      mediaStream = null
      audioContext.close().catch(() => {})
      audioContext = null
      return
    }

    source = audioContext.createMediaStreamSource(mediaStream)
    processor = audioContext.createScriptProcessor(4096, 1, 1)

    processor.onaudioprocess = (event) => {
      const inputData = event.inputBuffer.getChannelData(0)
      audioChunks.push(new Float32Array(inputData))

      // 用音频数据实时计算音量（避免 Analyser 连接冲突）
      let sum = 0
      for (let i = 0; i < inputData.length; i++) {
        sum += Math.abs(inputData[i])
      }
      const avg = sum / inputData.length
      volumeLevel.value = Math.round(Math.min(avg * 500, 100))
    }

    source.connect(processor)
    processor.connect(audioContext.destination)

    maxTimer = setTimeout(() => {
      console.log('[Whisper] Max duration reached')
      stopVoice()
    }, MAX_RECORDING_MS)

    isRecording.value = true
    if (inputTextRef) inputTextRef.value = '录音中... 说完自动停止'
    console.log('[Whisper] Recording started')
  }

  function clearTimers() {
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null }
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null }
  }

  function stopVoice() {
    isRecording.value = false
    volumeLevel.value = 0
    clearTimers()

    if (processor) {
      try { processor.disconnect() } catch (e) {}
      processor = null
    }
    if (source) {
      try { source.disconnect() } catch (e) {}
      source = null
    }
    if (audioContext) {
      audioContext.close().catch(() => {})
      audioContext = null
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop())
      mediaStream = null
    }

    if (audioChunks.length < 5) {
      if (inputTextRef) inputTextRef.value = ''
      if (audioChunks.length === 0) return
    }

    recognizeAudio()
  }

  async function recognizeAudio() {
    if (inputTextRef) inputTextRef.value = '识别中...'

    const totalLength = audioChunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const audioData = new Float32Array(totalLength)
    let offset = 0
    for (const chunk of audioChunks) {
      audioData.set(chunk, offset)
      offset += chunk.length
    }
    audioChunks = []

    try {
      const t = await getTranscriber()
      if (!t) {
        if (inputTextRef) inputTextRef.value = ''
        ElMessage.error('语音模型未就绪，请重新点击麦克风')
        return
      }
      const result = await t(audioData, {
        top_k: 0,
        do_sample: false,
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false
      })

      const text = result.text || ''
      console.log('[Whisper] Result:', text)
      if (text.trim()) {
        if (inputTextRef) inputTextRef.value = text
        if (autoResizeFn) autoResizeFn()
      } else {
        if (inputTextRef) inputTextRef.value = ''
        ElMessage.warning('未能识别出文字，请再试一次')
      }
    } catch (e) {
      console.error('[Whisper] Recognition failed:', e)
      if (inputTextRef) inputTextRef.value = ''
      ElMessage.error('语音识别失败: ' + e.message)
    }
  }

  function cleanup() {
    clearTimers()
    if (processor) { try { processor.disconnect() } catch (e) {} processor = null }
    if (source) { try { source.disconnect() } catch (e) {} source = null }
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null }
    if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null }
    audioChunks = []
    isRecording.value = false
    volumeLevel.value = 0
  }

  onUnmounted(() => {
    cleanup()
  })

  return { isRecording, volumeLevel, isModelLoading, modelLoaded, modelProgress, modelProgressFile, toggleVoice, stopVoice, cleanup }
}