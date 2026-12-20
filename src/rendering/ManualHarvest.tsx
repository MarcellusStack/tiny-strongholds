import { useEffect, useRef, useState } from 'react'

export type Harvest = { action: 'mine' | 'chop' | 'fish' | 'forage' | 'harvest', run: (hit?: boolean) => void }

const stepsPerThird = 4
const cycle = 3 * stepsPerThird

export function ManualHarvest({ action, run }: Harvest) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!playing) return
    const cancel = () => dialog.current?.close()
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    const timer = setInterval(() => setStep(value => (value + 1) % cycle), 200)
    return () => {
      clearInterval(timer)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [playing])

  function finish(hit: boolean) {
    if (!dialog.current?.open) return
    dialog.current.close()
    run(hit)
  }

  const third = Math.floor(step / stepsPerThird)
  const ready = third === 1
  const fishing = action === 'fish'
  return <>
    <button onClick={() => {
      setStep(0)
      setPlaying(true)
      dialog.current?.showModal()
    }}>Manual {action} · 1 turn</button>
    <dialog ref={dialog} aria-label={`Manual ${action}`} onClose={() => setPlaying(false)}>
      <strong>Hit for +1 · Miss for quick yield</strong>
      {action === 'mine' ? <>
        <div>Strike the marked rock.</div>
        {[0, 1, 2].map(spot => {
          const marked = spot === third
          return <button key={spot} className="rock" aria-label={`Rock ${spot + 1}${marked ? ' marked' : ''}`}
            onClick={() => finish(marked)}>{marked ? '✦' : '◆'}</button>
        })}
      </> : <>
        <div role="status">{fishing ? ready ? 'Bite! Reel now!' : 'Watch the float…'
          : ready ? 'Swing now!' : 'Swing in the center band.'}</div>
        <div aria-hidden="true" className={fishing ? 'water' : 'swing'}>
          {fishing ? <i className={ready ? 'bite' : ''} /> : <i style={{ left: `${(step + 0.5) * 100 / cycle}%` }} />}
        </div>
        <button onClick={() => finish(ready)}>{fishing ? 'Reel' : 'Swing'}</button>
      </>}
      <button onClick={() => dialog.current?.close()}>Cancel</button>
    </dialog>
  </>
}
