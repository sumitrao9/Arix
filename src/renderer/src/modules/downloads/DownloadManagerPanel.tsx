import React from 'react'
import {
  Download,
  Pause,
  Play,
  X,
  RotateCw,
  Folder,
  CheckCircle,
  XCircle,
  Loader2,
  Clock
} from 'lucide-react'
import { useDownloadStore } from '../../stores/download.store'
import { EmptyState } from '../../components/shared/EmptyState'

const STATE_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  progressing: {
    icon: <Loader2 size={12} className="animate-spin" />,
    color: 'var(--arix-info)',
    label: 'Downloading'
  },
  paused: { icon: <Pause size={12} />, color: 'var(--arix-warning)', label: 'Paused' },
  completed: { icon: <CheckCircle size={12} />, color: 'var(--arix-success)', label: 'Completed' },
  interrupted: { icon: <XCircle size={12} />, color: 'var(--arix-danger)', label: 'Interrupted' },
  cancelled: { icon: <XCircle size={12} />, color: '#6b7280', label: 'Cancelled' }
}

export const DownloadManagerPanel: React.FC = () => {
  const { downloads, isLoading, refresh, pause, resume, retry, cancel, formatBytes } =
    useDownloadStore((s: any) => ({
      downloads: s.downloads,
      isLoading: s.isLoading,
      refresh: s.refresh,
      pause: s.pause,
      resume: s.resume,
      retry: s.retry,
      cancel: s.cancel,
      formatBytes: s.formatBytes
    }))

  React.useEffect(() => {
    refresh()
    const interval = setInterval(() => {
      if (downloads.some((d) => d.state === 'progressing' || d.state === 'paused')) {
        refresh()
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [refresh, downloads])

  const activeDownloads = downloads.filter((d) =>
    ['progressing', 'paused', 'interrupted'].includes(d.state)
  )
  const completedDownloads = downloads.filter((d) => d.state === 'completed')

  const handleOpenFolder = async (path: string | null) => {
    if (!path) return
    try {
      await (window as any).electron?.ipcRenderer.invoke('fs:openFolder', { path })
    } catch {}
  }

  if (downloads.length === 0 && !isLoading) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--arix-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <h3
            style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}
          >
            <Download size={13} style={{ marginRight: 6 }} /> Download Manager
          </h3>
          <button
            onClick={refresh}
            style={{
              padding: '4px 8px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: 'var(--arix-text-secondary)',
              fontSize: 10,
              cursor: 'pointer'
            }}
          >
            Refresh
          </button>
        </div>
        <div style={{ flex: 1, padding: 20 }}>
          <EmptyState
            icon={<Download size={48} style={{ opacity: 0.3 }} />}
            title="No downloads"
            description="Files you download will appear here with pause/resume/retry controls."
          />
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          <Download size={13} style={{ marginRight: 6 }} /> Download Manager
        </h3>
        <button
          onClick={() => {
            completedDownloads.forEach((d) => cancel(d.id))
            refresh()
          }}
          style={{
            padding: '4px 8px',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-secondary)',
            fontSize: 10,
            cursor: 'pointer'
          }}
        >
          Clear Completed
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeDownloads.length > 0 && (
          <div style={{ padding: '8px 12px' }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: 'var(--arix-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: 6
              }}
            >
              Active Downloads
            </div>
            {activeDownloads.map((dl) => {
              const config = STATE_CONFIG[dl.state] || STATE_CONFIG.interrupted
              return (
                <div
                  key={dl.id}
                  style={{
                    padding: '12px 14px',
                    marginBottom: 6,
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--arix-text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                        title={dl.filename}
                      >
                        {dl.filename}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          marginTop: 2
                        }}
                      >
                        {formatBytes(dl.receivedBytes)} / {formatBytes(dl.totalBytes)} ·{' '}
                        {dl.state === 'paused' ? 'Paused' : 'Downloading...'}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        color: config.color,
                        fontWeight: 600,
                        padding: '0 6px'
                      }}
                    >
                      {config.label}
                    </span>
                  </div>

                  {dl.state === 'progressing' && (
                    <div
                      style={{
                        height: 3,
                        background: 'rgba(255,255,255,0.1)',
                        borderRadius: 1.5,
                        overflow: 'hidden',
                        marginBottom: 8
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${dl.progress}%`,
                          background: 'var(--arix-accent)',
                          transition: 'width 0.2s ease'
                        }}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 6 }}>
                    {dl.state === 'progressing' && (
                      <button
                        onClick={() => pause(dl.id)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-warning)',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="Pause download"
                      >
                        <Pause size={10} /> Pause
                      </button>
                    )}
                    {(dl.state === 'paused' || dl.state === 'interrupted') && (
                      <button
                        onClick={() => resume(dl.id)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-success)',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="Resume download"
                      >
                        <Play size={10} /> Resume
                      </button>
                    )}
                    {dl.state === 'interrupted' && (
                      <button
                        onClick={() => retry(dl.id)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-info)',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="Retry download"
                      >
                        <RotateCw size={10} /> Retry
                      </button>
                    )}
                    {dl.state !== 'completed' && (
                      <button
                        onClick={() => cancel(dl.id)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-danger)',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="Cancel download"
                      >
                        <X size={10} /> Cancel
                      </button>
                    )}
                    {dl.state === 'completed' && dl.downloadPath && (
                      <button
                        onClick={() => handleOpenFolder(dl.downloadPath)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-text-secondary)',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="Open folder"
                      >
                        <Folder size={10} /> Show in Folder
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {completedDownloads.length > 0 && (
          <div style={{ padding: '8px 12px' }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: 'var(--arix-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: 6
              }}
            >
              Completed
            </div>
            {completedDownloads.map((dl) => (
              <div
                key={dl.id}
                style={{
                  padding: '10px 14px',
                  marginBottom: 4,
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}
              >
                <CheckCircle size={12} color="var(--arix-success)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--arix-text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                    title={dl.filename}
                  >
                    {dl.filename}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {formatBytes(dl.totalBytes)} · Completed
                  </div>
                </div>
                {dl.downloadPath && (
                  <button
                    onClick={() => handleOpenFolder(dl.downloadPath)}
                    style={{
                      padding: '4px 8px',
                      background: 'transparent',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 4,
                      color: 'var(--arix-text-secondary)',
                      fontSize: 10,
                      cursor: 'pointer'
                    }}
                    title="Open folder"
                  >
                    <Folder size={10} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
