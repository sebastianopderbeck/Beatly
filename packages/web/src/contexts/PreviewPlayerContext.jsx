import { createContext, useContext, useState, useRef, useCallback } from 'react'

const PreviewPlayerContext = createContext(null)

export const usePreviewPlayer = () => useContext(PreviewPlayerContext)

export const PreviewPlayerProvider = ({ children }) => {
  const [currentBeatId, setCurrentBeatId] = useState(null)
  const [status, setStatus] = useState('idle') // idle | loading | playing | paused | ended | error
  const [progress, setProgress] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef(null)

  const cleanup = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.removeAttribute('src')
      audioRef.current = null
    }
  }, [])

  const play = useCallback(
    (beatId, previewUrl) => {
      // If same beat and paused, resume
      if (beatId === currentBeatId && status === 'paused' && audioRef.current) {
        audioRef.current.play()
        setStatus('playing')
        return
      }

      // New beat or restart
      cleanup()

      const audio = new Audio(previewUrl)
      audio.preload = 'none'
      audioRef.current = audio

      setCurrentBeatId(beatId)
      setStatus('loading')
      setProgress(0)
      setCurrentTime(0)

      audio.addEventListener('canplay', () => {
        audio.play()
        setStatus('playing')
      })

      audio.addEventListener('timeupdate', () => {
        const time = audio.currentTime
        setCurrentTime(time)
        setProgress(Math.min(time / 15, 1))

        // Force stop at 15 seconds
        if (time >= 15) {
          audio.pause()
          setStatus('idle')
          setProgress(0)
          setCurrentTime(0)
          setCurrentBeatId(null)
        }
      })

      audio.addEventListener('ended', () => {
        setStatus('idle')
        setProgress(0)
        setCurrentTime(0)
        setCurrentBeatId(null)
      })

      audio.addEventListener('error', () => {
        setStatus('error')
      })

      audio.load()
    },
    [currentBeatId, status, cleanup],
  )

  const pause = useCallback(() => {
    if (audioRef.current && status === 'playing') {
      audioRef.current.pause()
      setStatus('paused')
    }
  }, [status])

  const stop = useCallback(() => {
    cleanup()
    setStatus('idle')
    setProgress(0)
    setCurrentTime(0)
    setCurrentBeatId(null)
  }, [cleanup])

  const value = {
    currentBeatId,
    status,
    progress,
    currentTime,
    play,
    pause,
    stop,
  }

  return <PreviewPlayerContext.Provider value={value}>{children}</PreviewPlayerContext.Provider>
}
