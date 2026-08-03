import React, { lazy, Suspense } from 'react'

const Editor = lazy(() => import('@monaco-editor/react'))
import { useUIStore } from '../stores/ui.store'

const loadingFallback = (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: 'var(--arix-text-secondary)',
      fontSize: 13
    }}
  >
    Loading editor…
  </div>
)

export const EditorView: React.FC = () => {
  const { themeMode, activeFilePath, activeFileContent, updateFileContent } = useUIStore()

  const handleSave = async (content: string) => {
    updateFileContent(content)
    if (activeFilePath) {
      try {
        await (window as any).arix.writeFile(activeFilePath, content)
      } catch (e) {
        console.error('Failed to save file:', e)
      }
    }
  }

  const filename = activeFilePath ? activeFilePath.split(/[/\\]/).pop() : 'untitled.ts'
  const isTypeScript = filename?.endsWith('.ts') || filename?.endsWith('.tsx')

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          padding: '8px 16px',
          background: 'var(--arix-bg-surface)',
          borderBottom: '1px solid var(--arix-border)',
          fontSize: '13px',
          color: 'var(--arix-text-secondary)',
          display: 'flex',
          gap: 16
        }}
      >
        <span>{filename}</span>
        <span style={{ color: 'var(--arix-accent)' }}>
          {isTypeScript ? 'TypeScript' : 'Plain Text'}
        </span>
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <Suspense fallback={loadingFallback}>
          <Editor
            height="100%"
            defaultLanguage={isTypeScript ? 'typescript' : 'javascript'}
            theme={themeMode === 'dark' ? 'vs-dark' : 'light'}
            value={activeFileContent}
            onChange={(value) => handleSave(value || '')}
            options={{
              minimap: { enabled: true },
              fontSize: 14,
              wordWrap: 'on',
              padding: { top: 16 },
              fontFamily: 'Consolas, "Courier New", monospace'
            }}
          />
        </Suspense>
      </div>
    </div>
  )
}
