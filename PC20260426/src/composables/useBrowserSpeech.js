import { ref, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'

// 浏览器原生语音识别（Web Speech API）- 完全免费
let recognition = null

export function useBrowserSpeech(inputTextRef, autoResizeFn) {
  const isRecording = ref(false)
  const volumeLevel = ref(0)
  let maxTimer = null
  const MAX_RECORDING_MS = 30000

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

  function toggleVoice() {
    if (isRecording.value) {
      stopVoice()
      return
    }

    if (!SpeechRecognition) {
      ElMessage.error('您的浏览器不支持语音识别，请使用 Chrome/Edge 浏览器')
      return
    }

    recognition = new SpeechRecognition()
    recognition.lang = 'zh-CN'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.start()
    isRecording.value = true
    volumeLevel.value = 60
    if (inputTextRef) inputTextRef.value = '正在听，请说话...'

    recognition.onresult = (event) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      if (inputTextRef) {
        inputTextRef.value = finalTranscript || interimTranscript || '正在识别...'
      }

      if (finalTranscript) {
        console.log('[BrowserSpeech] Final:', finalTranscript)
        if (inputTextRef) inputTextRef.value = finalTranscript
        if (autoResizeFn) autoResizeFn()
        stopVoice()
      }
    }

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        ElMessage.error('请允许麦克风权限')
      } else if (event.error === 'no-speech') {
        ElMessage.warning('没有检测到语音')
        if (inputTextRef) inputTextRef.value = ''
      } else if (event.error === 'network') {
        ElMessage.error('语音识别需要联网，请使用 Microsoft Edge 浏览器（Chrome 在国内无法使用 Google 服务）')
      } else {
        ElMessage.error('识别出错: ' + event.error)
      }
      isRecording.value = false
      volumeLevel.value = 0
    }

    recognition.onend = () => {
      isRecording.value = false
      volumeLevel.value = 0
    }

    let fakeVolumeInterval = setInterval(() => {
      if (!isRecording.value) {
        clearInterval(fakeVolumeInterval)
        return
      }
      volumeLevel.value = Math.floor(Math.random() * 40) + 40
    }, 200)

    maxTimer = setTimeout(() => {
      if (isRecording.value) {
        stopVoice()
        ElMessage.info('已达到最大录音时长')
      }
    }, MAX_RECORDING_MS)

    console.log('[BrowserSpeech] Started')
  }

  function stopVoice() {
    if (recognition) {
      try { recognition.stop() } catch (e) {}
      recognition = null
    }
    clearTimeout(maxTimer)
    isRecording.value = false
    volumeLevel.value = 0
  }

  function cleanup() {
    clearTimeout(maxTimer)
    if (recognition) {
      try { recognition.stop() } catch (e) {}
      recognition = null
    }
    isRecording.value = false
    volumeLevel.value = 0
  }

  onUnmounted(() => {
    cleanup()
  })

  return { isRecording, volumeLevel, toggleVoice, stopVoice, cleanup }
}