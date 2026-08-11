import { useState, useRef, useCallback } from 'react'

export type RecorderState = 'idle' | 'recording' | 'stopped'

export interface VoiceNote {
  blob: Blob
  mimeType: string
  durationMs: number
  url: string
}

export function useMediaRecorder() {
  const [state, setState] = useState<RecorderState>('idle')
  const [voiceNote, setVoiceNote] = useState<VoiceNote | null>(null)
  const [durationMs, setDurationMs] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)

  const getSupportedMimeType = () => {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4']
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || ''
  }

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = getSupportedMimeType()
      const options = mimeType ? { mimeType } : {}
      const recorder = new MediaRecorder(stream, options)

      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType })
        const url = URL.createObjectURL(blob)
        const duration = performance.now() - startTimeRef.current
        setVoiceNote({ blob, mimeType: recorder.mimeType, durationMs: duration, url })
        stream.getTracks().forEach((t) => t.stop())
        if (timerRef.current) clearInterval(timerRef.current)
      }

      recorder.start(100)
      mediaRecorderRef.current = recorder
      startTimeRef.current = performance.now()
      setState('recording')
      setDurationMs(0)

      timerRef.current = setInterval(() => {
        setDurationMs(performance.now() - startTimeRef.current)
      }, 100)
    } catch (err) {
      console.error('MediaRecorder error:', err)
    }
  }, [])

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    setState('stopped')
  }, [])

  const resetRecording = useCallback(() => {
    if (voiceNote?.url) URL.revokeObjectURL(voiceNote.url)
    setVoiceNote(null)
    setState('idle')
    setDurationMs(0)
    chunksRef.current = []
  }, [voiceNote])

  const formatDuration = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

  return {
    state,
    voiceNote,
    durationMs,
    formattedDuration: formatDuration(durationMs),
    startRecording,
    stopRecording,
    resetRecording,
  }
}
