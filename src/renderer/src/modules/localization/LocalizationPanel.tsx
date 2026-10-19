import React, { useState, useEffect } from 'react'
import { Globe, Languages, FileText, CheckCircle2, Plus, Trash2, Monitor } from 'lucide-react'
import { getLocale, setLocale, loadUserCatalog, DEFAULT_CATALOG } from '../../i18n'

interface Translation {
  id: string
  sourceText: string
  translatedText: string
  locale: string
  context?: string
  /** True once the user applied this entry to the shell UI via i18n. */
  applied?: boolean
}

interface LocaleTemplate {
  id: string
  name: string
  locale: string
  subject: string
  body: string
}

const TRANSLATIONS_KEY = 'arix-translations'
const LOCALE_TEMPLATES_KEY = 'arix-locale-templates'

const LOCALES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇧🇷' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' }
]

export const LocalizationPanel: React.FC = () => {
  const [translations, setTranslations] = useState<Translation[]>([])
  const [templates, setTemplates] = useState<LocaleTemplate[]>([])
  const [activeTab, setActiveTab] = useState<'translations' | 'templates'>('translations')
  const [sourceText, setSourceText] = useState('')
  const [translatedText, setTranslatedText] = useState('')
  const [locale, setLocale] = useState(LOCALES[0].code)
  const [templateName, setTemplateName] = useState('')
  const [templateSubject, setTemplateSubject] = useState('')
  const [templateBody, setTemplateBody] = useState('')
  const [templateLocale, setTemplateLocale] = useState(LOCALES[0].code)
  const [appLocale, setAppLocale] = useState(getLocale())

  useEffect(() => {
    try {
      const rawTrans = localStorage.getItem(TRANSLATIONS_KEY)
      if (rawTrans) setTranslations(JSON.parse(rawTrans))
      const rawTemplates = localStorage.getItem(LOCALE_TEMPLATES_KEY)
      if (rawTemplates) setTemplates(JSON.parse(rawTemplates))
    } catch {
      // ignore
    }
  }, [])

  const persistTranslations = (next: Translation[]) => {
    setTranslations(next)
    localStorage.setItem(TRANSLATIONS_KEY, JSON.stringify(next))
  }

  const persistTemplates = (next: LocaleTemplate[]) => {
    setTemplates(next)
    localStorage.setItem(LOCALE_TEMPLATES_KEY, JSON.stringify(next))
  }

  const addTranslation = () => {
    if (!sourceText.trim() || !translatedText.trim()) return
    const translation: Translation = {
      id: `trans-${Date.now()}`,
      sourceText: sourceText.trim(),
      translatedText: translatedText.trim(),
      locale
    }
    persistTranslations([...translations, translation])
    setSourceText('')
    setTranslatedText('')
  }

  const deleteTranslation = (id: string) => {
    persistTranslations(translations.filter((x) => x.id !== id))
  }

  // Push a translation whose sourceText matches a real shell string key into
  // the i18n engine so the UI rewords immediately. Only known keys apply.
  const applyToUi = (trans: Translation) => {
    if (!(trans.sourceText in DEFAULT_CATALOG)) return
    const next = translations.map((x) => (x.id === trans.id ? { ...x, applied: true } : x))
    persistTranslations(next)
    loadUserCatalog(next.map((x) => ({ key: x.sourceText, value: x.translatedText })))
  }

  const addTemplate = () => {
    if (!templateName.trim() || !templateSubject.trim() || !templateBody.trim()) return
    const tmpl: LocaleTemplate = {
      id: `tmpl-${Date.now()}`,
      name: templateName.trim(),
      locale: templateLocale,
      subject: templateSubject.trim(),
      body: templateBody.trim()
    }
    persistTemplates([...templates, tmpl])
    setTemplateName('')
    setTemplateSubject('')
    setTemplateBody('')
  }

  const deleteTemplate = (id: string) => {
    persistTemplates(templates.filter((t) => t.id !== id))
  }

  const getLocaleName = (code: string) => LOCALES.find((l) => l.code === code)?.name || code
  const getLocaleFlag = (code: string) => LOCALES.find((l) => l.code === code)?.flag || ''

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}
      >
        <Languages size={18} /> Multi-language & Localization
      </div>

      {/* UI Language — drives the shell's own strings via the i18n engine */}
      <div
        style={{
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          padding: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}
      >
        <Monitor size={14} style={{ color: 'var(--arix-text-secondary)' }} />
        <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>App UI language</span>
        <select
          value={appLocale}
          onChange={(e) => {
            setAppLocale(e.target.value)
            setLocale(e.target.value)
          }}
          style={{
            padding: '6px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            fontSize: 12,
            outline: 'none',
            marginLeft: 'auto'
          }}
        >
          {LOCALES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.flag} {l.name}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        <button
          onClick={() => setActiveTab('translations')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'translations' ? '2px solid var(--arix-accent)' : 'none',
            color:
              activeTab === 'translations' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'translations' ? 600 : 400
          }}
        >
          Translations ({translations.length})
        </button>
        <button
          onClick={() => setActiveTab('templates')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'templates' ? '2px solid var(--arix-accent)' : 'none',
            color: activeTab === 'templates' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'templates' ? 600 : 400
          }}
        >
          Templates ({templates.length})
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'translations' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Source text"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                >
                  {LOCALES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag} {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={translatedText}
                onChange={(e) => setTranslatedText(e.target.value)}
                placeholder="Translated text"
                style={{
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <button
                onClick={addTranslation}
                style={{
                  padding: '8px 12px',
                  background: 'var(--arix-accent)',
                  color: 'var(--arix-on-accent)',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <Plus size={12} /> Add Translation
              </button>
            </div>

            {translations.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Languages size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No translations yet. Add translations for your campaigns.</p>
              </div>
            )}

            {translations.length === 0 && (
              <p style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 8 }}>
                Tip: translating a shell string (e.g. "Synced", "Offline") lets you reword the UI —
                use “Apply to UI” below.
              </p>
            )}

            {translations.map((trans) => {
              const isShellKey = trans.sourceText in DEFAULT_CATALOG
              return (
                <div
                  key={trans.id}
                  style={{
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8,
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {trans.sourceText}
                      {trans.applied && (
                        <CheckCircle2
                          size={11}
                          style={{ color: 'var(--arix-success)', marginLeft: 6 }}
                        />
                      )}
                    </div>
                    <div
                      style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}
                    >
                      {trans.translatedText}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 4 }}
                    >
                      {getLocaleFlag(trans.locale)} {getLocaleName(trans.locale)}
                      {isShellKey && !trans.applied && (
                        <span style={{ color: 'var(--arix-info)' }}> · shell string</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
                    {isShellKey && !trans.applied && (
                      <button
                        onClick={() => applyToUi(trans)}
                        title={`Apply “${trans.translatedText}” to the UI`}
                        style={{
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          color: 'var(--arix-info)',
                          borderRadius: 4,
                          cursor: 'pointer',
                          padding: '3px 6px',
                          fontSize: 10
                        }}
                      >
                        Apply to UI
                      </button>
                    )}
                    <button
                      onClick={() => deleteTranslation(trans.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--arix-danger)',
                        cursor: 'pointer',
                        padding: 2
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {activeTab === 'templates' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Template name"
                style={{
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <select
                value={templateLocale}
                onChange={(e) => setTemplateLocale(e.target.value)}
                style={{
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                {LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.name}
                  </option>
                ))}
              </select>
              <input
                value={templateSubject}
                onChange={(e) => setTemplateSubject(e.target.value)}
                placeholder="Subject line"
                style={{
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <textarea
                value={templateBody}
                onChange={(e) => setTemplateBody(e.target.value)}
                placeholder="Email body..."
                rows={3}
                style={{
                  padding: 10,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
              <button
                onClick={addTemplate}
                style={{
                  padding: '8px 12px',
                  background: 'var(--arix-accent)',
                  color: 'var(--arix-on-accent)',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <Plus size={12} /> Add Template
              </button>
            </div>

            {templates.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <FileText size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No localized templates yet.</p>
              </div>
            )}

            {templates.map((tmpl) => (
              <div
                key={tmpl.id}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}
                >
                  <div>
                    <div
                      style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {tmpl.name}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {getLocaleFlag(tmpl.locale)} {getLocaleName(tmpl.locale)}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteTemplate(tmpl.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--arix-danger)',
                      cursor: 'pointer',
                      padding: 2
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 6 }}>
                  {tmpl.subject}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    marginTop: 4,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {tmpl.body}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
