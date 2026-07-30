import React, { useState } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { useUIStore } from '../../stores/ui.store'

export const NotesPanel: React.FC = () => {
  const [note, setNote] = useState<string>('# Welcome to Notes\n\nWrite your markdown here!')
  const { themeMode } = useUIStore()

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--arix-bg)'
      }}
    >
      <div style={{ padding: '16px 24px 0', color: 'var(--arix-text-primary)' }}>
        <h2>Notes</h2>
      </div>
      <div style={{ flex: 1, padding: 24, overflow: 'hidden' }} data-color-mode={themeMode}>
        <MDEditor
          value={note}
          onChange={(val) => setNote(val || '')}
          height="100%"
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    </div>
  )
}
