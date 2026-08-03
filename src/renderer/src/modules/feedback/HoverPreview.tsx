import React, { useState, useRef, useEffect } from 'react'

interface HoverPreviewProps {
  filePath: string
  fileName: string
  mimeType: string
  children: React.ReactNode
}

export const HoverPreview: React.FC<HoverPreviewProps> = ({
  filePath,
  fileName,
  mimeType,
  children
}) => {
  const [visible, setVisible] = useState(false)
  const [previewData, setPreviewData] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const triggerPreview = async () => {
    if (loading) return
    setLoading(true)
    try {
      const result = await (window as any).arix.fileGetPreview(filePath)
      if (result?.previewData) {
        setPreviewData(result.previewData)
      }
    } catch {
      // preview not available
    } finally {
      setLoading(false)
    }
  }

  const show = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setVisible(true)
      triggerPreview()
    }, 400)
  }

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setVisible(false)
      setPreviewData(null)
    }, 200)
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const isImage = mimeType.startsWith('image/')

  return (
    <div
      ref={containerRef}
      style={{ display: 'inline-block', position: 'relative' }}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      {children}
      {visible && previewData && isImage && (
        <div
          style={{
            position: 'fixed',
            zIndex: 10000,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 8,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            maxWidth: 400,
            maxHeight: 300,
            overflow: 'hidden'
          }}
        >
          <img
            src={previewData}
            alt={fileName}
            style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 4 }}
          />
          <div
            style={{
              fontSize: 9,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              textAlign: 'center'
            }}
          >
            {fileName}
          </div>
        </div>
      )}
      {visible && loading && (
        <div
          style={{
            position: 'fixed',
            zIndex: 10000,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: '12px 16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            fontSize: 11,
            color: 'var(--arix-text-secondary)'
          }}
        >
          Loading preview...
        </div>
      )}
    </div>
  )
}
