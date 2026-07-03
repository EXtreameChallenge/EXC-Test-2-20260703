import { ref, nextTick } from 'vue'
import * as api from '../api.js'
import { useToast } from './useToast.js'

const isRecording = ref(false)
let mediaRecorder = null
let audioChunks = []
let audioStream = null

export function useVoice(inputTextRef, autoResizeFn) {
  const { showToast } = useToast()

  async function toggleVoice() {
    if (isRecording.value) { stopVoice(); return }
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      showToast('麦克风权限', '请在浏览器设置中允许麦克风访问')
      return
    }
    audioChunks = []
    try {
      mediaRecorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm;codecs=opus' })
    } catch (e) {
      mediaRecorder = new MediaRecorder(audioStream)
    }
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data) }
    mediaRecorder.onstop = async () => {
      if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null }
      if (audioChunks.length === 0) { showToast('录音失败', '未录到音频数据'); return }
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' })
      audioChunks = []
      if (blob.size < 1000) { showToast('录音太短', '请多说几句再试'); return }
      if (inputTextRef) inputTextRef.value = '🎤 识别中...'
      try {
        const res = await api.uploadVoice(blob)
        const text = res.data?.data?.text || res.data?.text || ''
        if (text) {
          if (inputTextRef) inputTextRef.value = text
          if (autoResizeFn) nextTick(autoResizeFn)
        } else {
          if (inputTextRef) inputTextRef.value = ''
          showToast('识别结果为空', '请再试一次')
        }
      } catch (err) {
        if (inputTextRef) inputTextRef.value = ''
        showToast('识别失败', err.response?.data?.message || err.message || '语音识别服务异常')
      }
    }
    isRecording.value = true
    mediaRecorder.start(250)
  }

  function stopVoice() {
    isRecording.value = false
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop() } catch (e) {}
    }
    mediaRecorder = null
  }

  function cleanup() {
    if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null }
    mediaRecorder = null
    audioChunks = []
    isRecording.value = false
  }

  return { isRecording, toggleVoice, stopVoice, cleanup }
}
