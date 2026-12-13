'use client'

import NextImage from 'next/image'
import {
  PIECE_CATEGORIES,
  FIT_OPTIONS,
  SEASON_OPTIONS,
  STYLE_TYPE_OPTIONS,
} from '@/config/piece-options'
import type { AiSuggestion } from '@/hooks/useClosetWishlist'

export interface ClosetQuickAddModalProps {
  open: boolean
  saving: boolean
  name: string
  setName: (v: string) => void
  category: string
  setCategory: (v: string) => void
  color: string
  setColor: (v: string) => void
  brand: string
  setBrand: (v: string) => void
  photoPreview: string | null
  analyzing: boolean
  analyzeError?: string | null
  aiSuggestion: AiSuggestion | null
  fit: string
  setFit: (v: string) => void
  styleType: string
  setStyleType: (v: string) => void
  season: string
  setSeason: (v: string) => void
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onAnalyze: () => void
  onSave: () => void
  onClose: () => void
}

export default function ClosetQuickAddModal({
  open,
  saving,
  name,
  setName,
  category,
  setCategory,
  color,
  setColor,
  brand,
  setBrand,
  photoPreview,
  analyzing,
  analyzeError,
  aiSuggestion,
  fit,
  setFit,
  styleType,
  setStyleType,
  season,
  setSeason,
  onPhotoChange,
  onAnalyze,
  onSave,
  onClose,
}: ClosetQuickAddModalProps) {
  return (
    <div
      className={`modal-overlay ${open ? 'open' : ''}`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div className="modal-title">Nova Peça</div>
        <div className="modal-field">
          <span className="modal-label">Foto</span>
          <label className="upload-label">
            {photoPreview ? (
              <div style={{ position: 'relative', width: '100%', height: '90px', borderRadius: '8px', overflow: 'hidden' }}>
                <NextImage
                  src={photoPreview}
                  alt="preview"
                  fill
                  unoptimized={photoPreview.startsWith('data:') || photoPreview.startsWith('blob:')}
                  sizes="320px"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            ) : (
              <div className="upload-area">Toque para adicionar foto</div>
            )}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={onPhotoChange} />
          </label>
        </div>
        {photoPreview && (
          <button className="analyze-btn" onClick={onAnalyze} disabled={analyzing}>
            {analyzing ? <><span className="analyze-spinner" />Analisando...</> : '✦ Analisar com Mia'}
          </button>
        )}
        {analyzeError && (
          <p className="modal-error" style={{ fontSize: '12px', color: 'rgba(224,92,92,0.9)', margin: '6px 0 10px', lineHeight: 1.4 }}>
            {analyzeError}
          </p>
        )}
        {aiSuggestion && (
          <div className="mia-badge">
            <span className="mia-badge-icon">✦</span>
            <span className="mia-badge-text">Mia analisou sua peça. Revise e ajuste se quiser.</span>
          </div>
        )}
        <div className="modal-field">
          <span className="modal-label">Nome</span>
          <input className="modal-input" placeholder="Ex: Campus Cinza" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="modal-field">
          <span className="modal-label">Categoria</span>
          <select className="modal-select" value={category} onChange={e => setCategory(e.target.value)}>
            {PIECE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>
        <div className="modal-field">
          <span className="modal-label">Cor</span>
          <input className="modal-input" placeholder="Ex: Cinza mescla" value={color} onChange={e => setColor(e.target.value)} />
        </div>
        <div className="modal-field">
          <span className="modal-label">Marca</span>
          <input className="modal-input" placeholder="Ex: Adidas" value={brand} onChange={e => setBrand(e.target.value)} />
        </div>
        <div className="modal-field">
          <span className="modal-label">
            Fit{aiSuggestion?.fit && <span className="modal-label-badge">MIA</span>}
          </span>
          <div className="modal-chips-row">
            {FIT_OPTIONS.map(f => (
              <button key={f} className={`modal-chip ${fit === f ? 'active' : ''}`} onClick={() => setFit(fit === f ? '' : f)}>{f}</button>
            ))}
          </div>
        </div>
        <div className="modal-field">
          <span className="modal-label">
            Estilo{aiSuggestion?.style_type && <span className="modal-label-badge">MIA</span>}
          </span>
          <div className="modal-chips-row">
            {STYLE_TYPE_OPTIONS.map(o => (
              <button key={o} className={`modal-chip ${styleType === o ? 'active' : ''}`} onClick={() => setStyleType(styleType === o ? '' : o)}>{o}</button>
            ))}
          </div>
        </div>
        <div className="modal-field">
          <span className="modal-label">
            Estação{aiSuggestion?.season && <span className="modal-label-badge">MIA</span>}
          </span>
          <div className="modal-chips-row">
            {SEASON_OPTIONS.map(s => (
              <button key={s} className={`modal-chip ${season === s ? 'active' : ''}`} onClick={() => setSeason(season === s ? '' : s)}>{s}</button>
            ))}
          </div>
        </div>
        <button className="modal-btn" onClick={onSave} disabled={saving || !name}>
          {saving ? 'Salvando...' : 'Salvar Peça'}
        </button>
      </div>
    </div>
  )
}
