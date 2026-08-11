import React, { useRef, useState, useEffect } from 'react'
import gsap from 'gsap'

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  strength?: number
}

export function MagneticButton({ children, strength = 40, className, style, ...props }: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [isHovered, setIsHovered] = useState(false)

  useEffect(() => {
    const btn = buttonRef.current
    const txt = textRef.current
    if (!btn || !txt) return

    const move = (e: MouseEvent) => {
      const { clientX, clientY } = e
      const { left, top, width, height } = btn.getBoundingClientRect()
      
      const cx = left + width / 2
      const cy = top + height / 2
      
      const dx = (clientX - cx) / (width / 2)
      const dy = (clientY - cy) / (height / 2)

      gsap.to(btn, {
        x: dx * strength,
        y: dy * strength,
        duration: 0.6,
        ease: 'power3.out'
      })

      gsap.to(txt, {
        x: dx * (strength * 0.4),
        y: dy * (strength * 0.4),
        duration: 0.6,
        ease: 'power3.out'
      })
    }

    const leave = () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' })
      gsap.to(txt, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' })
    }

    if (isHovered) {
      window.addEventListener('mousemove', move)
    } else {
      leave()
    }

    return () => {
      window.removeEventListener('mousemove', move)
    }
  }, [isHovered, strength])

  return (
    <button
      ref={buttonRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={className}
      style={{
        ...style,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      {...props}
    >
      <span ref={textRef} style={{ display: 'inline-block', pointerEvents: 'none' }}>
        {children}
      </span>
    </button>
  )
}
