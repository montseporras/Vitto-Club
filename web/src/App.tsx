import { useCallback, useEffect, useState } from 'react'
import { Club, ClubClosing, Opinion } from '@/components/Club'
import { Featured, Gallery, GalleryStrip, Lightbox, Spaces } from '@/components/Gallery'
import { Events } from '@/components/Events'
import { FaqLink, FaqModal } from '@/components/Faq'
import { FloatingClubButton, Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Hero, Ticker } from '@/components/Hero'
import { Kitchen, Proposals } from '@/components/Kitchen'
import { Menu } from '@/components/Menu'
import { ClubModal, ContactModal, ReserveModal } from '@/components/Modals'
import { Rewards } from '@/components/Rewards'
import { House, Visit } from '@/components/Visit'
import { SITE } from '@/config/site'
import { useClubRewards, type Reward } from '@/data/rewards'
import { setupAnimations } from '@/lib/animations'
import { LightboxContext, type LightboxItem } from '@/lib/lightbox'
import { useMotion, useNow, usePageScroll, useRotatingIndex, useViewport } from '@/lib/hooks'
import { openStatus, todayHoursRow } from '@/lib/schedule'

/** "club" = abierto desde un botón del club; un Reward = abierto desde una recompensa. */
type ClubModalState = null | 'club' | Reward

export function App() {
  const { wide, sm } = useViewport()
  const motion = useMotion()
  const now = useNow()
  // Recompensas reales de Vitto Club. Sin ninguna, no se muestra nada de recompensas (decisión de Denise)
  const rewards = useClubRewards()
  const rotating = useRotatingIndex(Math.max(rewards.length, 1), 3800)
  const heroIndex = rewards.length > 0 ? rotating % rewards.length : 0
  const heroReward = rewards[heroIndex] ?? null
  const { scrolled, showFloat, hideHeader, progressRef } = usePageScroll(motion)

  const [navOpen, setNavOpen] = useState(false)
  const [reserveOpen, setReserveOpen] = useState(false)
  /** Ventana "¿Qué necesitás?": reservar o consultar (botones de WhatsApp fuera del navbar). */
  const [contactOpen, setContactOpen] = useState(false)
  const [clubModal, setClubModal] = useState<ClubModalState>(null)
  /** Panel de preguntas frecuentes (link del final de la página). */
  const [faqOpen, setFaqOpen] = useState(false)
  /** Visor de fotos en grande: el grupo de fotos que se abrió y cuál se ve. */
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null)
  const openLightbox = useCallback((items: LightboxItem[], index: number) => setLightbox({ items, index }), [])

  // Prepara las animaciones de los elementos nuevos después de cada render (las ya preparadas no se tocan)
  useEffect(() => {
    setupAnimations(motion)
  })

  // El menú de celular se cierra si la ventana pasa a escritorio
  const menuOpen = navOpen && !wide

  const openReserve = useCallback(() => {
    setNavOpen(false)
    setReserveOpen(true)
  }, [])
  const openContact = useCallback(() => {
    setNavOpen(false)
    setContactOpen(true)
  }, [])
  const openClub = useCallback(() => {
    setNavOpen(false)
    setClubModal('club')
  }, [])
  const openReward = useCallback((r: Reward) => {
    setNavOpen(false)
    setClubModal(r)
  }, [])
  const closeLightbox = useCallback(() => setLightbox(null), [])
  const stepLightbox = useCallback((n: number) => {
    setLightbox((lb) => {
      if (!lb) return lb
      const total = lb.items.length
      return { ...lb, index: (lb.index + n + total) % total }
    })
  }, [])

  const status = openStatus(now)
  const anyModal = menuOpen || reserveOpen || contactOpen || faqOpen || clubModal !== null
  const floatVisible = wide && showFloat && SITE.showFloatingClubButton

  return (
    <>
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 z-[80] h-[3px] w-0 bg-[linear-gradient(90deg,#A94F27,#E8913F)]"
      />
      <Header
        solid={scrolled || menuOpen}
        hidden={hideHeader && !anyModal}
        wide={wide}
        navOpen={menuOpen}
        status={status}
        heroReward={heroReward}
        onToggleNav={() => setNavOpen((o) => !o)}
        onCloseNav={() => setNavOpen(false)}
        onReserve={openReserve}
        onClub={openClub}
      />
      <LightboxContext.Provider value={openLightbox}>
        <main>
          <Hero
            wide={wide}
            status={status}
            reward={heroReward}
            heroIndex={heroIndex}
            total={rewards.length}
            onContact={openContact}
            onReward={openReward}
          />
          <Ticker />
          <Rewards rewards={rewards} onReward={openReward} onClub={openClub} />
          <Visit todayRow={todayHoursRow(now)} onContact={openContact} />
          <House />
          <Kitchen />
          <Proposals />
          <Menu sm={sm} />
          <Featured sm={sm} />
          <Gallery />
          <GalleryStrip />
          <Spaces />
          <Events sm={sm} />
          <Club onClub={openClub} />
          <Opinion />
          <ClubClosing onClub={openClub} />
          <FaqLink onOpen={() => setFaqOpen(true)} />
        </main>
      </LightboxContext.Provider>
      <Footer onContact={openContact} onClub={openClub} />
      <FloatingClubButton visible={floatVisible} onClub={openClub} />

      {lightbox && (
        <Lightbox items={lightbox.items} index={lightbox.index} onClose={closeLightbox} onStep={stepLightbox} />
      )}
      {clubModal !== null && (
        <ClubModal sm={sm} reward={clubModal === 'club' ? null : clubModal} onClose={() => setClubModal(null)} />
      )}
      {contactOpen && (
        <ContactModal
          sm={sm}
          onReserve={() => {
            setContactOpen(false)
            setReserveOpen(true)
          }}
          onClose={() => setContactOpen(false)}
        />
      )}
      {faqOpen && <FaqModal sm={sm} onClose={() => setFaqOpen(false)} />}
      <ReserveModal sm={sm} open={reserveOpen} now={now} onClose={() => setReserveOpen(false)} />
    </>
  )
}
