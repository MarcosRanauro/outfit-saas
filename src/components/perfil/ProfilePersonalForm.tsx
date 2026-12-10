'use client'

import type { RefObject } from 'react'
import { ChevronRight } from 'lucide-react'
import { PROFILE_STYLES, type ProfileData } from '@/hooks/useProfileData'

interface ProfilePersonalFormProps {
  profile: ProfileData | null
  editing: boolean
  saving: boolean
  savedNotice: boolean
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
  onSaveAll: () => void
  onCancelEditing: () => void
}

export default function ProfilePersonalForm({
  profile,
  editing,
  saving,
  savedNotice,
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
  onSaveAll,
  onCancelEditing,
}: ProfilePersonalFormProps) {
  return (
    <section className="perfil-card" aria-labelledby="perfil-personal-heading">
      <div className="perfil-card-header">
        <div>
          <span className="perfil-card-eyebrow">Preferências</span>
          <h2 id="perfil-personal-heading" className="perfil-card-title">
            Dados pessoais &amp; Estilo
          </h2>
        </div>

        <span
          className={`perfil-feedback ${savedNotice ? 'perfil-feedback--saved' : ''}`}
          role="status"
          aria-live="polite"
        >
          {saving
            ? 'Salvando...'
            : savedNotice
              ? '✓ Alterações salvas'
              : editing
                ? 'Modo edição'
                : 'Clique para editar'}
        </span>
      </div>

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
              placeholder="Seu nome"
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
              <ChevronRight size={14} className="perfil-field-arrow" aria-hidden="true" />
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
                {profile?.height ? `${profile.height} cm` : 'Adicionar'}
              </span>
              <ChevronRight size={14} className="perfil-field-arrow" aria-hidden="true" />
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
                {profile?.weight ? `${profile.weight} kg` : 'Adicionar'}
              </span>
              <ChevronRight size={14} className="perfil-field-arrow" aria-hidden="true" />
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
            <div className="perfil-style-editor" onClick={e => e.stopPropagation()}>
              <div className="style-chips">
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
                onBlur={() => {
                  if (inlineField === 'style') onSaveInlineField('style')
                }}
              />
              {!editing && inlineField === 'style' && (
                <div className="perfil-inline-actions">
                  <button
                    type="button"
                    className="perfil-btn-primary perfil-btn-sm"
                    onClick={() => onSaveInlineField('style')}
                    disabled={saving}
                  >
                    {saving ? 'Salvando...' : 'Salvar estilo'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="perfil-field-right">
              <span className={`perfil-field-value ${!profile?.style ? 'empty' : ''}`}>
                {profile?.style || 'Adicionar'}
              </span>
              <ChevronRight size={14} className="perfil-field-arrow" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div className="perfil-form-actions">
          <button
            type="button"
            className="perfil-btn-ghost"
            onClick={onCancelEditing}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="perfil-btn-primary"
            onClick={onSaveAll}
            disabled={saving}
          >
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      )}
    </section>
  )
}
