'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Archive, Sparkles, User, Plus } from 'lucide-react'
import ModeToggle from '@/components/ui/ModeToggle'
import { MiaLogo, MIA_BRAND_DEFAULTS } from '@/components/ui/MiaLogo'
import './app-navbar.css'

const emptySubscribe = () => () => {}

export default function AppNavbar() {
  const pathname = usePathname()
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const isCloset = mounted && pathname.startsWith('/closet')
  const isLookbook = mounted && pathname.startsWith('/lookbook')
  const isMia = mounted && pathname.startsWith('/mia')
  const isPerfil = mounted && pathname.startsWith('/perfil')

  return (
    <header className="app-navbar">
      <div className="app-navbar-top">
        <Link href="/closet" className="brand-logo" aria-label="Ir para o Closet">
          <MiaLogo variant={MIA_BRAND_DEFAULTS.navbar} theme="auto" className="brand-logo-svg" />
        </Link>

        {/* Right Actions: Theme Toggle & + Nova Peça */}
        <div className="navbar-actions">
          <ModeToggle />

          <Link
            href="/closet/nova-peca"
            className="btn-new-piece"
            aria-label="Cadastrar Nova Peça"
          >
            <Plus size={16} />
            <span>Nova Peça</span>
          </Link>
        </div>
      </div>

      {/* Main Navigation Tabs (center on desktop, second row on mobile/tablet) */}
      <nav className="navbar-tabs" aria-label="Navegação Principal">
        <Link
          href="/closet"
          className={`nav-tab-btn ${isCloset ? 'active' : ''}`}
          id="tab-btn-closet"
          aria-current={isCloset ? 'page' : undefined}
        >
          <Archive size={14} aria-hidden="true" />
          <span className="nav-tab-label-desktop">Meu Closet</span>
          <span className="nav-tab-label-mobile">Closet</span>
        </Link>

        <Link
          href="/lookbook"
          className={`nav-tab-btn ${isLookbook ? 'active' : ''}`}
          id="tab-btn-lookbook"
          aria-current={isLookbook ? 'page' : undefined}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span className="nav-tab-label-desktop">Lookbook Arara</span>
          <span className="nav-tab-label-mobile">Lookbook</span>
        </Link>

        <Link
          href="/mia"
          className={`nav-tab-btn ${isMia ? 'active' : ''}`}
          id="tab-btn-mia"
          aria-current={isMia ? 'page' : undefined}
        >
          <span className="nav-tab-sparkle" aria-hidden="true">✦</span>
          <span>Mia</span>
        </Link>

        <Link
          href="/perfil"
          className={`nav-tab-btn ${isPerfil ? 'active' : ''}`}
          id="tab-btn-perfil"
          aria-current={isPerfil ? 'page' : undefined}
        >
          <User size={14} aria-hidden="true" />
          <span>Perfil</span>
        </Link>
      </nav>
    </header>
  )
}
