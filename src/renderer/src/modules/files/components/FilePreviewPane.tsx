import React from 'react'
import { X, Download, Share2, Copy, Star } from 'lucide-react'

interface FilePreviewPaneProps {
  filePath: string | null
  fileName: string
  mimeType: string
  size: number
  modified: number
  previewType: string
  previewData?: string
  content?: string
  onClose: () => void
  onDownload?: () => void
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const formatDate = (ts: number): string => {
  return new Date(ts).toLocaleString()
}

export const FilePreviewPane: React.FC<FilePreviewPaneProps> = ({
  filePath,
  fileName,
  mimeType,
  size,
  modified,
  previewType,
  previewData,
  content,
  onClose,
  onDownload
}) => {
  const isImage = previewType === 'image'
  const isVideo = previewType === 'video'
  const isAudio = previewType === 'audio'
  const isPdf = previewType === 'pdf'
  const isText = previewType === 'text'

  return (
    <div
      style={{
        width: 320,
        minWidth: 320,
        background: 'var(--arix-bg-surface)',
        borderLeft: '1px solid var(--arix-border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          Preview
        </span>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--arix-border)' }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--arix-text-primary)',
            wordBreak: 'break-all'
          }}
        >
          {fileName}
        </div>
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 6,
            fontSize: 10,
            color: 'var(--arix-text-secondary)'
          }}
        >
          <span>{formatSize(size)}</span>
          <span>{mimeType}</span>
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
          Modified: {formatDate(modified)}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
        {isImage && previewData && (
          <img
            src={previewData}
            alt={fileName}
            style={{ width: '100%', borderRadius: 6, objectFit: 'contain' }}
          />
        )}

        {isVideo && filePath && (
          <video
            src={filePath}
            controls
            style={{ width: '100%', borderRadius: 6, maxHeight: 300 }}
          />
        )}

        {isAudio && filePath && (
          <div style={{ padding: 12 }}>
            <audio src={filePath} controls style={{ width: '100%' }} />
            <div
              style={{
                marginTop: 8,
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                textAlign: 'center'
              }}
            >
              {fileName}
            </div>
          </div>
        )}

        {isPdf && filePath && (
          <iframe
            src={filePath}
            style={{ width: '100%', height: '100%', border: 'none', borderRadius: 6 }}
            title={fileName}
          />
        )}

        {isText && content && (
          <pre
            style={{
              fontSize: 11,
              lineHeight: 1.5,
              color: 'var(--arix-text-primary)',
              background: 'rgba(0,0,0,0.3)',
              padding: 12,
              borderRadius: 6,
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              margin: 0
            }}
          >
            {content}
          </pre>
        )}

        {!previewData && !content && !filePath && (
          <div
            style={{
              textAlign: 'center',
              padding: 24,
              color: 'var(--arix-text-secondary)',
              fontSize: 12
            }}
          >
            Preview not available for this file type
          </div>
        )}
      </div>

      <div
        style={{
          padding: '8px 16px',
          borderTop: '1px solid var(--arix-border)',
          display: 'flex',
          gap: 8
        }}
      >
        {onDownload && (
          <button
            onClick={onDownload}
            style={{
              flex: 1,
              padding: '6px 8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4
            }}
          >
            <Download size={12} /> Download
          </button>
        )}
        <button
          style={{
            padding: '6px 8px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            cursor: 'pointer',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Share2 size={12} />
        </button>
        <button
          style={{
            padding: '6px 8px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            cursor: 'pointer',
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Copy size={12} />
        </button>
      </div>
    </div>
  )
}
