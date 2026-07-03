import { ref, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '../api/index.js'

let mediaRecorder = null
let audioChunks = []
let audioStream = null
let audioContext = null
let analyser = null
let silenceTimer = null
let maxTimer = null

const SILENCE_THRESHOLD = 8       // dB level below which counts as silence
const SILENCE_DURATION = 1800     // ms of continuous silence before auto-stop
const MAX_RECORDING_MS = 30000    // max 30 seconds recording
const CHECK_INTERVAL = 100        // ms between volume checks

export function useVoice(inputTextRef, autoResizeFn) {
  const isRecording = ref(false)
  const volumeLevel = ref(0)
  let cleaned = false

  async function toggleVoice() {
    if (isRecording.value) { stopVoice(); return }
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      console.warn('[Voice] Microphone access denied:', e)
      ElMessage.warning('请在浏览器设置中允许麦克风访问')
      return
    }

    audioChunks = []
    let mimeType = 'audio/webm'
    try {
      mediaRecorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm;codecs=opus' })
      mimeType = mediaRecorder.mimeType
    } catch (e) {
      mediaRecorder = new MediaRecorder(audioStream)
      mimeType = mediaRecorder.mimeType || 'audio/webm'
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data)
    }

    mediaRecorder.onstop = async () => {
      console.log('[Voice] Recording stopped, chunks:', audioChunks.length)
      clearTimers()
      if (cleaned) return

      // Stop all audio tracks
      if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null }
      // Close audio context
      if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; analyser = null }

      if (audioChunks.length === 0) {
        console.warn('[Voice] No audio chunks collected')
        ElMessage.warning('未录到音频数据')
        if (inputTextRef) inputTextRef.value = ''
        return
      }

      const blob = new Blob(audioChunks, { type: mimeType })
      audioChunks = []
      console.log('[Voice] Audio blob size:', blob.size, 'bytes')

      if (blob.size < 1000) {
        ElMessage.warning('录音太短，请多说几句再试')
        if (inputTextRef) inputTextRef.value = ''
        return
      }

      if (inputTextRef) inputTextRef.value = '识别中...'
      try {
        console.log('[Voice] Uploading to backend...')
        const res = await api.uploadVoice(blob)
        console.log('[Voice] Backend response:', JSON.stringify(res.data))

        // Check business-level error code
        if (res.data?.code && res.data.code !== 200) {
          if (inputTextRef) inputTextRef.value = ''
          ElMessage.error('语音识别失败: ' + (res.data.message || '服务异常'))
          return
        }
        const text = res.data?.data?.text || res.data?.text || ''
        if (text) {
          console.log('[Voice] Transcription:', text)
          if (inputTextRef) inputTextRef.value = text
          if (autoResizeFn) nextTick(autoResizeFn)
        } else {
          if (inputTextRef) inputTextRef.value = ''
          ElMessage.warning('识别结果为空，请再试一次')
        }
      } catch (err) {
        console.error('[Voice] Upload failed:', err)
        if (inputTextRef) inputTextRef.value = ''
        ElMessage.error('语音识别失败: ' + (err.response?.data?.message || err.message || '服务异常'))
      }
    }

    // Set up silence detection via Web Audio API
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)()
      analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      const source = audioContext.createMediaStreamSource(audioStream)
      source.connect(analyser)
      startSilenceDetection()
    } catch (e) {
      console.warn('[Voice] Could not create AudioContext for silence detection:', e)
    }

    // Max duration safety net
    maxTimer = setTimeout(() => {
      console.log('[Voice] Max recording duration reached, auto-stopping')
      stopVoice()
    }, MAX_RECORDING_MS)

    isRecording.value = true
    if (inputTextRef) inputTextRef.value = '录音中... 说完自动停止'
    mediaRecorder.start(250)
    console.log('[Voice] Recording started')
  }

  function startSilenceDetection() {
    if (!analyser) return
    const dataArray = new Uint8Array(analyser.frequencyBinCount)
    let silenceStart = null

    function check() {
      if (!isRecording.value || !analyser) return
      analyser.getByteFrequencyData(dataArray)
      // Calculate average volume in dB
      let sum = 0
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i]
      }
      const avg = sum / dataArray.length
      // Convert to approximate dB (0-255 → 0-100 scale)
      const level = Math.round((avg / 255) * 100)
      volumeLevel.value = level

      if (level < SILENCE_THRESHOLD) {
        if (!silenceStart) silenceStart = Date.now()
        if (Date.now() - silenceStart >= SILENCE_DURATION) {
          console.log('[Voice] Silence detected for', SILENCE_DURATION, 'ms, auto-stopping')
          stopVoice()
          return
        }
      } else {
        silenceStart = null
      }
      silenceTimer = setTimeout(check, CHECK_INTERVAL)
    }
    check()
  }

  function clearTimers() {
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null }
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null }
  }

  function stopVoice() {
    isRecording.value = false
    volumeLevel.value = 0
    clearTimers()
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop() } catch (e) {
        console.warn('[Voice] Error stopping MediaRecorder:', e)
      }
    }
    mediaRecorder = null
  }

  function cleanup() {
    cleaned = true
    clearTimers()
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop() } catch (e) {}
    }
    if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null }
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null }
    analyser = null
    mediaRecorder = null
    audioChunks = []
    isRecording.value = false
    volumeLevel.value = 0
  }

  return { isRecording, volumeLevel, toggleVoice, stopVoice, cleanup }
}
