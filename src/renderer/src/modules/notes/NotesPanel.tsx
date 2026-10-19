import React, { useState, useEffect, useRef } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { Plus, Trash2, FileText } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import toast from 'react-hot-toast'

interface NoteInfo {
  id: string
  filename: string
  title: string
  preview: string
}

export const NotesPanel: React.FC = () => {
  const { themeMode } = useUIStore()
  const [notesList, setNotesList] = useState<NoteInfo[]>([])
  const [activeNoteFilename, setActiveNoteFilename] = useState<string>('')
  const [noteContent, setNoteContent] = useState<string>('')
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const loadNotes = async (selectFilename?: string) => {
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('notes:list')) || []
      setNotesList(list)
      if (list && list.length > 0) {
        const target = selectFilename || list[0].filename
        setActiveNoteFilename(target)
        // @ts-ignore
        const content = await window.electron?.ipcRenderer.invoke('notes:read', {
          filename: target
        })
        setNoteContent(content)
      } else {
        setActiveNoteFilename('')
        setNoteContent('')
      }
    } catch (e) {
      console.error(e)
      setNotesList([])
    }
  }

  useEffect(() => {
    loadNotes()
  }, [])

  const handleSelectNote = async (filename: string) => {
    // Flush any pending save immediately before changing active note
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('notes:save', {
        filename: activeNoteFilename,
        content: noteContent
      })
    }
    setActiveNoteFilename(filename)
    try {
      // @ts-ignore
      const content = await window.electron?.ipcRenderer.invoke('notes:read', { filename })
      setNoteContent(content)
    } catch (e) {
      console.error(e)
    }
  }

  const handleContentChange = (val?: string) => {
    const nextVal = val || ''
    setNoteContent(nextVal)

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        // If content starts with a title like `# My Note`, rename the file filename accordingly
        let finalFilename = activeNoteFilename
        const firstLine = nextVal.split('\n')[0] || ''
        if (firstLine.startsWith('# ')) {
          const newTitle = firstLine
            .replace('# ', '')
            .trim()
            .replace(/[^a-zA-Z0-9\s-_]/g, '')
          if (newTitle && newTitle + '.md' !== activeNoteFilename) {
            // Delete old file
            // @ts-ignore
            await window.electron?.ipcRenderer.invoke('notes:delete', {
              filename: activeNoteFilename
            })
            finalFilename = newTitle + '.md'
            setActiveNoteFilename(finalFilename)
          }
        }

        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('notes:save', {
          filename: finalFilename,
          content: nextVal
        })

        // Refresh notes sidebar list without disrupting active editor focus
        // @ts-ignore
        const list = await window.electron?.ipcRenderer.invoke('notes:list')
        setNotesList(list)
      } catch (e) {
        console.error(e)
      }
    }, 1500)
  }

  const handleCreateNote = async () => {
    const filename = `Note_${Date.now()}.md`
    const defaultContent = `# Untitled Note\n\nStart writing note details...`
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('notes:save', { filename, content: defaultContent })
      await loadNotes(filename)
      toast.success('Note created')
    } catch (e) {
      toast.error('Failed to create note')
    }
  }

  const handleDeleteNote = async (filename: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('notes:delete', { filename })
      toast.success('Note deleted')
      await loadNotes()
    } catch (e) {
      toast.error('Failed to delete note')
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100%',
        background: 'var(--arix-bg)',
        overflow: 'hidden'
      }}
    >
      {/* Sidebar note list */}
      <div
        style={{
          width: 220,
          borderRight: '1px solid var(--arix-border)',
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(20, 16, 45, 0.4)',
          flexShrink: 0
        }}
      >
        <div
          style={{
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--arix-border)'
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--arix-text-secondary)' }}>
            MY NOTES
          </span>
          <button
            onClick={handleCreateNote}
            style={{
              padding: 4,
              borderRadius: 6,
              background: 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex'
            }}
          >
            <Plus size={14} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 4px' }}>
          {(notesList || []).map((item) => (
            <div
              key={item.filename}
              onClick={() => handleSelectNote(item.filename)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                marginBottom: 4,
                background:
                  activeNoteFilename === item.filename ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                border:
                  activeNoteFilename === item.filename
                    ? '1px solid rgba(99, 102, 241, 0.3)'
                    : '1px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <FileText
                  size={14}
                  style={{
                    color:
                      activeNoteFilename === item.filename
                        ? 'var(--arix-accent)'
                        : 'var(--arix-text-secondary)',
                    flexShrink: 0
                  }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#fff',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.title}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.preview}
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => handleDeleteNote(item.filename, e)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                  padding: 2
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--arix-danger)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.2)')}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Editor Space */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden'
        }}
      >
        {activeNoteFilename ? (
          <div style={{ flex: 1, padding: 16, overflow: 'hidden' }} data-color-mode={themeMode}>
            <MDEditor
              value={noteContent}
              onChange={handleContentChange}
              height="100%"
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        ) : (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: 'var(--arix-text-secondary)',
              gap: 8
            }}
          >
            <FileText size={32} style={{ opacity: 0.3 }} />
            <span style={{ fontSize: 13 }}>No note selected. Click + to create one!</span>
          </div>
        )}
      </div>
    </div>
  )
}
