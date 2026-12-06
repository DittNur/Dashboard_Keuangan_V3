import { useEffect, useRef } from 'react'
import Icon from './Icon'

export default function Modal({ judul, sub, onTutup, lebar = 520, children, footer }) {
  const ref = useRef(null)
  useEffect(() => {
    const lama = document.activeElement
    const f = (e) => { if (e.key === 'Escape') onTutup() }
    document.addEventListener('keydown', f)
    document.body.style.overflow = 'hidden'
    ref.current?.querySelector('input,select,button:not(.btn-icon)')?.focus()
    return () => {
      document.removeEventListener('keydown', f)
      document.body.style.overflow = ''
      lama?.focus?.()
    }
  }, [onTutup])

  return (
    <div className="modal-latar" onMouseDown={(e) => { if (e.target === e.currentTarget) onTutup() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={judul} style={{ '--lebar': `${lebar}px` }} ref={ref}>
        <header className="modal-kepala">
          <div>
            <h3>{judul}</h3>
            {sub && <p>{sub}</p>}
          </div>
          <button type="button" className="btn-icon" onClick={onTutup} aria-label="Tutup"><Icon nama="tutup" /></button>
        </header>
        <div className="modal-badan">{children}</div>
        {footer && <footer className="modal-kaki">{footer}</footer>}
      </div>
    </div>
  )
}
