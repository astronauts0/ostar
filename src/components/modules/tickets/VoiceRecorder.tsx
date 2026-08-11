import React, { useRef } from 'react'
import { Mic, MicOff, RotateCcw, Play, Square } from 'lucide-react'
import { useMediaRecorder } from '../../../hooks/useMediaRecorder'

interface VoiceRecorderProps {
  existingUrl?: string | null
  onRecorded: (blob: Blob, mimeType: string, url: string) => void
  onCleared: () => void
}

export function VoiceRecorder({ existingUrl, onRecorded, onCleared }: VoiceRecorderProps) {
  const { state, voiceNote, durationMs, formattedDuration, startRecording, stopRecording, resetRecording } = useMediaRecorder()
  const audioRef = useRef<HTMLAudioElement>(null)

  const handleStop = () => {
    stopRecording()
  }

  // Sync new voice note to parent
  React.useEffect(() => {
    if (voiceNote) {
      onRecorded(voiceNote.blob, voiceNote.mimeType, voiceNote.url)
    }
  }, [voiceNote]) // eslint-disable-line

  const handleReset = () => {
    resetRecording()
    onCleared()
  }

  const playbackUrl = voiceNote?.url || existingUrl

  // Waveform bars (decorative)
  const bars = Array.from({ length: 18 }, (_, i) => i)

  return (
    <div
      style={{
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {/* Record / Stop Button */}
      {state === 'recording' ? (
        <button
          onClick={handleStop}
          style={{
            width: 36, height: 36,
            borderRadius: '50%',
            background: 'var(--c-danger)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            animation: 'pulse-dot 1.2s ease-in-out infinite',
          }}
        >
          <Square size={13} color="#fff" fill="#fff" />
        </button>
      ) : (
        <button
          onClick={startRecording}
          disabled={!!playbackUrl && state !== 'idle'}
          style={{
            width: 36, height: 36,
            borderRadius: '50%',
            background: state === 'idle' ? '#111827' : '#E5E7EB',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {state === 'idle' ? <Mic size={15} color="#fff" /> : <MicOff size={15} color="#6B7280" />}
        </button>
      )}

      {/* Waveform / Status */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {state === 'recording' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="audio-waveform">
              {bars.map((i) => (
                <span
                  key={i}
                  style={{
                    animationDelay: `${i * 0.06}s`,
                    height: `${4 + Math.random() * 14}px`,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: 11, color: 'var(--c-danger)', fontWeight: 600 }}>
              ● Recording {formattedDuration}
            </span>
          </div>
        ) : playbackUrl ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <audio
              ref={audioRef}
              src={playbackUrl}
              controls
              style={{ width: '100%', height: 28, outline: 'none' }}
            />
            <span style={{ fontSize: 10, color: 'var(--c-text-secondary)' }}>
              {voiceNote ? `Recorded ${(voiceNote.durationMs / 1000).toFixed(1)}s` : 'Voice note attached'}
            </span>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--c-text)' }}>Record voice note</p>
            <p style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginTop: 2 }}>
              Tap mic to record customer's description
            </p>
          </div>
        )}
      </div>

      {/* Clear Button */}
      {playbackUrl && state !== 'recording' && (
        <button
          onClick={handleReset}
          style={{
            width: 30, height: 30,
            borderRadius: '50%',
            background: 'var(--c-surface-2)',
            border: '1px solid var(--c-border)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          title="Clear recording"
        >
          <RotateCcw size={12} color="var(--c-text-secondary)" />
        </button>
      )}
    </div>
  )
}
