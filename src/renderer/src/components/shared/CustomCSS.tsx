import React, { useState, useEffect } from 'react'
import { Settings, Save, RotateCcw, Eye } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

export const CustomCSS: React.FC = () => {
  const [customCSS, setCustomCSS] = useState('')
  const [previewVisible, setPreviewVisible] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('arix-custom-css')
      if (stored) setCustomCSS(stored)
    } catch {}
  }, [])

  const handleSave = () => {
    localStorage.setItem('arix-custom-css', customCSS)
    // Apply the custom CSS
    let styleEl = document.getElementById('arix-custom-css') as HTMLStyleElement
    if (!styleEl) {
      styleEl = document.createElement('style')
      styleEl.id = 'arix-custom-css'
      document.head.appendChild(styleEl)
    }
    styleEl.textContent = customCSS
  }

  const handleReset = () => {
    setCustomCSS('')
    localStorage.removeItem('arix-custom-css')
    const styleEl = document.getElementById('arix-custom-css')
    if (styleEl) styleEl.textContent = ''
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: '#fff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Settings size={14} /> Custom CSS
      </h3>

      <textarea
        value={customCSS}
        onChange={(e) => setCustomCSS(e.target.value)}
        placeholder="/* Write your custom CSS here */
.arix-app {
  --my-custom-color: #ff6b6b;
}

.custom-class {
  background: var(--my-custom-color);
}"
        style={{
          width: '100%',
          height: 200,
          padding: 10,
          background: 'rgba(0,0,0,0.3)',
          border: '1px solid var(--arix-border)',
          borderRadius: 6,
          color: '#fff',
          fontSize: 11,
          fontFamily: 'monospace',
          outline: 'none',
          resize: 'vertical',
          marginBottom: 8
        }}
      />

      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <button
          onClick={handleSave}
          style={{
            padding: '6px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: '#3b82f6',
            border: 'none',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Save size={10} /> Apply CSS
        </button>
        <button
          onClick={handleReset}
          style={{
            padding: '6px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <RotateCcw size={10} /> Reset
        </button>
        <button
          onClick={() => setPreviewVisible(!previewVisible)}
          style={{
            padding: '6px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Eye size={10} /> {previewVisible ? 'Hide' : 'Preview'}
        </button>
      </div>

      {previewVisible && (
        <div
          style={{
            padding: 12,
            background: 'rgba(0,0,0,0.2)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            fontSize: 10,
            color: 'var(--arix-text-secondary)',
            maxHeight: 150,
            overflowY: 'auto'
          }}
        >
          <div style={{ fontWeight: 600, color: '#fff', marginBottom: 4 }}>Preview:</div>
          <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {customCSS || 'No custom CSS applied yet.'}
          </div>
        </div>
      )}
    </div>
  )
}
