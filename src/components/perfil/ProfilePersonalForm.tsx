'use client'

import type { RefObject } from 'react'
import { PROFILE_STYLES, type ProfileData } from '@/hooks/useProfileData'

interface ProfilePersonalFormProps {
  profile: ProfileData | null
  editing: boolean
  inlineField: string | null
  inlineInputRef: RefObject<HTMLInputElement | null>
  name: string
  onNameChange: (value: string) => void
  height: string
  onHeightChange: (value: string) => void
  weight: string
  onWeightChange: (value: string) => void
  editStyles: string[]
  onToggleStyle: (style: string) => void
  editCustomStyle: string
  onEditCustomStyleChange: (value: string) => void
  onOpenInlineField: (field: string) => void
  onSaveInlineField: (field: string) => void
}

export default function ProfilePersonalForm({
  profile,
  editing,
  inlineField,
  inlineInputRef,
  name,
  onNameChange,
  height,
  onHeightChange,
  weight,
  onWeightChange,
  editStyles,
  onToggleStyle,
  editCustomStyle,
  onEditCustomStyleChange,
  onOpenInlineField,
  onSaveInlineField,
}: ProfilePersonalFormProps) {
  return (
    <section className="perfil-section">
      <span className="perfil-section-label">Dados pessoais</span>
      <div className="perfil-fields">
        {/* Nome */}
        <div
          className={`perfil-field ${(editing || inlineField === 'name') ? 'perfil-field--editing' : ''}`}
          onClick={() => !editing && onOpenInlineField('name')}
        >
          <span className="perfil-field-label">Nome</span>
          {(editing || inlineField === 'name') ? (
            <input
              ref={inlineField === 'name' ? inlineInputRef : undefined}
              className="perfil-field-input"
              value={name}
              onChange={e => onNameChange(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && inlineField === 'name') onSaveInlineField('name')
              }}
              onBlur={() => {
                if (inlineField === 'name') onSaveInlineField('name')
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <div className="perfil-field-right">
              <span className={`perfil-field-value ${!profile?.name ? 'empty' : ''}`}>
                {profile?.name || 'Adicionar'}
              </span>
              <span className="perfil-field-arrow">›</span>
            </div>
          )}
        </div>

        {/* Altura */}
        <div
          className={`perfil-field ${(editing || inlineField === 'height') ? 'perfil-field--editing' : ''}`}
          onClick={() => !editing && onOpenInlineField('height')}
        >
          <span className="perfil-field-label">Altura</span>
          {(editing || inlineField === 'height') ? (
            <input
              ref={inlineField === 'height' ? inlineInputRef : undefined}
              className="perfil-field-input"
              value={height}
              onChange={e => onHeightChange(e.target.value)}
              type="number"
              placeholder="cm"
              onKeyDown={e => {
                if (e.key === 'Enter' && inlineField === 'height') onSaveInlineField('height')
              }}
              onBlur={() => {
                if (inlineField === 'height') onSaveInlineField('height')
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <div className="perfil-field-right">
              <span className={`perfil-field-value ${!profile?.height ? 'empty' : ''}`}>
                {profile?.height ? `${profile.height}cm` : 'Adicionar'}
              </span>
              <span className="perfil-field-arrow">›</span>
            </div>
          )}
        </div>

        {/* Peso */}
        <div
          className={`perfil-field ${(editing || inlineField === 'weight') ? 'perfil-field--editing' : ''}`}
          onClick={() => !editing && onOpenInlineField('weight')}
        >
          <span className="perfil-field-label">Peso</span>
          {(editing || inlineField === 'weight') ? (
            <input
              ref={inlineField === 'weight' ? inlineInputRef : undefined}
              className="perfil-field-input"
              value={weight}
              onChange={e => onWeightChange(e.target.value)}
              type="number"
              placeholder="kg"
              onKeyDown={e => {
                if (e.key === 'Enter' && inlineField === 'weight') onSaveInlineField('weight')
              }}
              onBlur={() => {
                if (inlineField === 'weight') onSaveInlineField('weight')
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <div className="perfil-field-right">
              <span className={`perfil-field-value ${!profile?.weight ? 'empty' : ''}`}>
                {profile?.weight ? `${profile.weight}kg` : 'Adicionar'}
              </span>
              <span className="perfil-field-arrow">›</span>
            </div>
          )}
        </div>

        {/* Estilo */}
        <div
          className={`perfil-field ${(editing || inlineField === 'style') ? 'perfil-field--editing' : ''}`}
          onClick={() => !editing && onOpenInlineField('style')}
        >
          <span className="perfil-field-label">Estilo</span>
          {(editing || inlineField === 'style') ? (
            <>
              <div className="style-chips" onClick={e => e.stopPropagation()}>
                {PROFILE_STYLES.map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`style-chip ${editStyles.includes(s) ? 'active' : ''}`}
                    onClick={() => onToggleStyle(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                className="perfil-style-custom"
                placeholder="Outro estilo (opcional)"
                value={editCustomStyle}
                onChange={e => onEditCustomStyleChange(e.target.value)}
                onClick={e => e.stopPropagation()}
                onBlur={() => {
                  if (inlineField === 'style') onSaveInlineField('style')
                }}
              />
            </>
          ) : (
            <div className="perfil-field-right">
              <span className={`perfil-field-value ${!profile?.style ? 'empty' : ''}`}>
                {profile?.style || 'Adicionar'}
              </span>
              <span className="perfil-field-arrow">›</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
