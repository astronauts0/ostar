import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ArrowRight, Database, ShoppingCart, Wrench, Package } from 'lucide-react'
import { MagneticButton } from './MagneticButton'

gsap.registerPlugin(ScrollTrigger)

interface LandingPageProps {
  onEnter: () => void
}

export default function LandingPage({ onEnter }: LandingPageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const horizontalRef = useRef<HTMLDivElement>(null)
  const horizontalWrapperRef = useRef<HTMLDivElement>(null)
  const latencyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // 1. Initialize Lenis Smooth Scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    })

    function raf(time: number) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)

    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000)
    })
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      // 2. Hero Animation
      const tl = gsap.timeline()
      tl.fromTo('.hero-text-line', 
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 1.2, stagger: 0.15, ease: 'power4.out', delay: 0.2 }
      )
      .fromTo('.hero-sub',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1, ease: 'power3.out' },
        "-=0.6"
      )
      .fromTo('.hero-visual',
        { scale: 0.8, opacity: 0, y: 40 },
        { scale: 1, opacity: 1, y: 0, duration: 1.5, ease: 'expo.out' },
        "-=0.8"
      )

      // Parallax on Hero Visual
      gsap.to('.hero-visual', {
        yPercent: 30,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        }
      })

      // 3. Horizontal Scroll Section
      if (horizontalRef.current && horizontalWrapperRef.current) {
        const sections = gsap.utils.toArray('.horizontal-panel')
        
        gsap.to(sections, {
          xPercent: -100 * (sections.length - 1),
          ease: 'none',
          scrollTrigger: {
            trigger: horizontalWrapperRef.current,
            pin: true,
            scrub: 1,
            start: 'top top',
            end: () => `+=${horizontalWrapperRef.current?.offsetWidth || 0}`,
          }
        })
      }

      // 4. Latency Counter Reveal
      ScrollTrigger.create({
        trigger: latencyRef.current,
        start: 'top center',
        onEnter: () => {
          gsap.fromTo('.latency-counter',
            { innerHTML: 50 },
            { 
              innerHTML: 1.1, 
              duration: 2, 
              ease: 'power3.out',
              snap: { innerHTML: 0.1 },
              onUpdate: function() {
                const el = document.querySelector('.latency-counter')
                if (el) el.innerHTML = Number(this.targets()[0].innerHTML).toFixed(1)
              }
            }
          )
        },
        once: true
      })

      // 5. Footer CTA Reveal
      gsap.fromTo('.footer-content',
        { yPercent: 50, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: footerRef.current,
            start: 'top 80%',
          }
        }
      )
    }, containerRef)

    return () => {
      ctx.revert()
      lenis.destroy()
      gsap.ticker.remove(lenis.raf)
    }
  }, [])

  const handleEnter = () => {
    // Exit animation before unmounting
    const tl = gsap.timeline({ onComplete: onEnter })
    tl.to(containerRef.current, {
      opacity: 0,
      y: -50,
      duration: 0.6,
      ease: 'power3.inOut'
    })
  }

  return (
    <div ref={containerRef} style={{ background: '#FFFFFF', color: '#111827', overflow: 'hidden' }}>
      
      {/* ─── NAVBAR ─── */}
      <nav style={{ position: 'fixed', top: 0, left: 0, width: '100%', padding: '24px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 100, mixBlendMode: 'difference', color: '#FFF' }}>
        <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 20, letterSpacing: '-0.04em' }}>
          8STAR LITE
        </div>
        <MagneticButton onClick={handleEnter} style={{ border: '1px solid rgba(255,255,255,0.2)', borderRadius: 99, padding: '8px 20px', fontSize: 13, fontWeight: 600, background: 'transparent', color: '#FFF', cursor: 'pointer' }}>
          Launch OS
        </MagneticButton>
      </nav>

      {/* ─── HERO ─── */}
      <section ref={heroRef} style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingBottom: 40, position: 'relative' }}>
        <div style={{ textAlign: 'center', zIndex: 10 }}>
          <div style={{ overflow: 'hidden', marginBottom: -10 }}>
            <h1 className="hero-text-line" style={{ fontFamily: 'Syne, sans-serif', fontSize: 'clamp(3rem, 8vw, 7rem)', fontWeight: 800, lineHeight: 0.9, letterSpacing: '-0.05em' }}>
              THE LOCAL-FIRST
            </h1>
          </div>
          <div style={{ overflow: 'hidden' }}>
            <h1 className="hero-text-line" style={{ fontFamily: 'Syne, sans-serif', fontSize: 'clamp(3rem, 8vw, 7rem)', fontWeight: 800, lineHeight: 0.9, letterSpacing: '-0.05em', color: 'transparent', WebkitTextStroke: '1px #111827' }}>
              REPAIR OS.
            </h1>
          </div>
          <p className="hero-sub" style={{ marginTop: 24, fontSize: 'clamp(1rem, 1.5vw, 1.2rem)', color: 'var(--c-text-secondary)', maxWidth: 500, marginInline: 'auto', fontWeight: 500 }}>
            Zero latency. Total privacy. A blazing fast POS and repair management system running entirely in your browser.
          </p>
        </div>

        {/* Hero Visual Mockup */}
        <div className="hero-visual" style={{ marginTop: 60, width: '90%', maxWidth: 1200, height: '45vh', background: 'var(--c-surface)', border: '1px solid var(--c-border)', borderRadius: '24px 24px 0 0', borderBottom: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', overflow: 'hidden', position: 'relative', display: 'flex' }}>
          {/* Sidebar fake */}
          <div style={{ width: 220, borderRight: '1px solid var(--c-border)', background: '#fff', padding: 20 }}>
            <div style={{ width: 100, height: 24, background: 'var(--c-surface-2)', borderRadius: 6, marginBottom: 40 }} />
            {[1,2,3,4,5].map(i => <div key={i} style={{ width: '100%', height: 32, background: i === 1 ? 'var(--c-text)' : 'transparent', borderRadius: 6, marginBottom: 8 }} />)}
          </div>
          {/* Main content fake */}
          <div style={{ flex: 1, padding: 40, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ width: 200, height: 32, background: 'var(--c-surface-2)', borderRadius: 8 }} />
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ flex: 1, height: 160, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }} />
              <div style={{ flex: 1, height: 160, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }} />
              <div style={{ flex: 1, height: 160, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }} />
            </div>
          </div>
        </div>
      </section>

      {/* ─── HORIZONTAL SCROLL FEATURES ─── */}
      <section ref={horizontalWrapperRef} style={{ height: '100vh', background: 'var(--c-surface)', borderTop: '1px solid var(--c-border)', borderBottom: '1px solid var(--c-border)' }}>
        <div ref={horizontalRef} style={{ display: 'flex', height: '100%', width: '400vw' }}>
          
          <div className="horizontal-panel" style={{ width: '100vw', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5vw' }}>
            <div style={{ maxWidth: 600 }}>
              <ShoppingCart size={48} strokeWidth={1} style={{ marginBottom: 24 }} />
              <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '3.5rem', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 }}>Ultra-Fast POS</h2>
              <p style={{ marginTop: 20, fontSize: '1.2rem', color: 'var(--c-text-secondary)' }}>Instantly filter inventory, add items to cart, and process split payments. No spinning loaders, no API delays. Inventory is decremented instantly via IndexedDB.</p>
            </div>
            <div style={{ marginLeft: '10vw', width: 400, height: 500, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.08)', padding: 24, position: 'relative' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--c-text-secondary)', marginBottom: 20 }}>CART PREVIEW</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><span style={{ fontWeight: 600, fontSize: 13 }}>iPhone 15 Pro Max</span><span style={{ fontWeight: 700 }}>$1199.00</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><span style={{ fontWeight: 600, fontSize: 13 }}>Screen Protector</span><span style={{ fontWeight: 700 }}>$24.00</span></div>
              <div style={{ borderTop: '1px solid var(--c-border)', marginTop: 40, paddingTop: 16, display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 800 }}><span>Total</span><span>$1223.00</span></div>
              <div style={{ marginTop: 20, background: 'var(--c-text)', color: '#fff', padding: 16, borderRadius: 8, textAlign: 'center', fontWeight: 600 }}>Charge</div>
            </div>
          </div>

          <div className="horizontal-panel" style={{ width: '100vw', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5vw' }}>
            <div style={{ maxWidth: 600 }}>
              <Wrench size={48} strokeWidth={1} style={{ marginBottom: 24 }} />
              <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '3.5rem', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 }}>Kanban Repair Tickets</h2>
              <p style={{ marginTop: 20, fontSize: '1.2rem', color: 'var(--c-text-secondary)' }}>Track repairs intuitively. Drag and drop tickets. Best of all? Record customer voice notes directly using the Web Audio API—persisted instantly as Blobs.</p>
            </div>
            <div style={{ marginLeft: '10vw', display: 'flex', gap: 16 }}>
              {[1, 2].map(i => (
                <div key={i} style={{ width: 260, height: 380, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 16, boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: 16, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: i===1?'#D97706':'#059669', background: i===1?'#FFFBEB':'#F0FDF4', padding: '4px 8px', borderRadius: 6, alignSelf: 'flex-start', marginBottom: 16 }}>
                    {i===1 ? 'In Repair' : 'Ready'}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>TKT-104{i}</div>
                  <div style={{ color: 'var(--c-text-secondary)', fontSize: 12, marginBottom: 12 }}>Marcus Johnson</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>iPhone 15 Pro</div>
                  <div style={{ marginTop: 'auto', display: 'flex', gap: 6 }}>
                    <span style={{ fontSize: 10, background: 'var(--c-surface-2)', padding: '4px 8px', borderRadius: 4 }}>Cracked Screen</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="horizontal-panel" style={{ width: '100vw', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5vw' }}>
            <div style={{ maxWidth: 600 }}>
              <Package size={48} strokeWidth={1} style={{ marginBottom: 24 }} />
              <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '3.5rem', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 }}>Smart Inventory</h2>
              <p style={{ marginTop: 20, fontSize: '1.2rem', color: 'var(--c-text-secondary)' }}>Manage SKUs, auto-generate IMEIs, and track grades (A, B, C, Refurb). Low stock alerts and deep search via the global `Ctrl+K` command palette.</p>
            </div>
            <div style={{ marginLeft: '10vw', width: 450, background: '#fff', border: '1px solid var(--c-border)', borderRadius: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--c-border)', display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, height: 32, background: 'var(--c-surface-2)', borderRadius: 6 }} />
                <div style={{ width: 80, height: 32, background: 'var(--c-text)', borderRadius: 6 }} />
              </div>
              <div style={{ padding: 20 }}>
                {[1, 2, 3, 4].map(i => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: i !== 4 ? '1px solid var(--c-border)' : 'none' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>iPhone {16-i} Pro</div>
                      <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>SKU-DEV-{i}00</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>$899</div>
                      <div style={{ fontSize: 11, color: i===2 ? 'var(--c-danger)' : 'var(--c-text-secondary)' }}>{i===2 ? '2 left' : '12 left'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="horizontal-panel" style={{ width: '100vw', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5vw' }}>
            <div style={{ maxWidth: 800, textAlign: 'center' }}>
              <Database size={48} strokeWidth={1} style={{ margin: '0 auto 24px' }} />
              <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '4rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>All on your machine.</h2>
              <p style={{ marginTop: 24, fontSize: '1.4rem', color: 'var(--c-text-secondary)', maxWidth: 600, marginInline: 'auto' }}>No cloud sync delays. No server outages. 8Star-Lite uses Dexie.js to leverage IndexedDB, persisting gigabytes of data locally.</p>
            </div>
          </div>

        </div>
      </section>

      {/* ─── LATENCY FLEX ─── */}
      <section ref={latencyRef} style={{ height: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#111827', color: '#fff', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: 'clamp(2rem, 5vw, 4rem)', fontWeight: 800, letterSpacing: '-0.03em', color: 'rgba(255,255,255,0.6)' }}>
          AVERAGE READ LATENCY
        </h2>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 'clamp(6rem, 15vw, 15rem)', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.05em', marginTop: -20, display: 'flex', alignItems: 'baseline', justifyContent: 'center' }}>
          <span className="latency-counter">50.0</span>
          <span style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', marginLeft: 16, color: '#10B981' }}>ms</span>
        </div>
        <p style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.5)', marginTop: 20, maxWidth: 400 }}>
          Because it runs in the browser, data retrieval happens instantly. Faster than any remote API could ever be.
        </p>
      </section>

      {/* ─── FOOTER CTA ─── */}
      <footer ref={footerRef} style={{ height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
        <div className="footer-content" style={{ textAlign: 'center', zIndex: 10 }}>
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: 'clamp(3rem, 6vw, 6rem)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 40 }}>
            READY TO START?
          </h2>
          <MagneticButton 
            onClick={handleEnter}
            strength={60}
            style={{ 
              background: '#111827', 
              color: '#fff', 
              fontSize: 18, 
              fontWeight: 600, 
              padding: '20px 48px', 
              borderRadius: 99, 
              cursor: 'pointer',
              border: 'none',
              boxShadow: '0 20px 40px rgba(17,24,39,0.2)'
            }}
          >
            Launch 8Star-Lite <ArrowRight style={{ marginLeft: 10 }} size={18} />
          </MagneticButton>
        </div>

        {/* Abstract background elements */}
        <div style={{ position: 'absolute', bottom: -100, left: '50%', transform: 'translateX(-50%)', width: '80vw', height: '40vh', background: 'radial-gradient(ellipse at top, #F9FAFB 0%, #FFFFFF 70%)', zIndex: 1 }} />
      </footer>

    </div>
  )
}
