import React, { useEffect, useState } from 'react'

export const DownloadsList: React.FC = () => {
  const [downloadsList, setDownloadsList] = useState<any[]>([])

  useEffect(() => {
    const fetchDownloads = async () => {
      try {
        const list = (await (window as any).electron?.ipcRenderer.invoke('downloads:list')) || []
        setDownloadsList(list)
      } catch {}
    }
    fetchDownloads()
    const interval = setInterval(fetchDownloads, 3000)
    return () => clearInterval(interval)
  }, [])

  if (downloadsList.length === 0) {
    return (
      <p style={{ margin: 0, fontSize: 11, color: '#a09cbb', fontStyle: 'italic' }}>
        No active downloads
      </p>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {downloadsList.map((dl) => (
        <div key={dl.id} style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
          <div style={{ wordBreak: 'break-all' }}>{dl.filename}</div>
          <div
            style={{
              fontSize: 10,
              color: '#a09cbb',
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 2
            }}
          >
            <span>Status: {dl.state}</span>
            {dl.state === 'progressing' && <span>{dl.progress}%</span>}
          </div>
          {dl.state === 'progressing' && (
            <div
              style={{
                height: 3,
                background: 'rgba(255,255,255,0.1)',
                borderRadius: 1.5,
                overflow: 'hidden',
                marginTop: 4
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${dl.progress}%`,
                  background: 'var(--arix-accent)'
                }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
