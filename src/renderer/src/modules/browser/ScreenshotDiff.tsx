import React, { useState, useEffect } from 'react'
import {
  Image,
  BarChart2,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Save,
  Download as DownloadIcon
} from 'lucide-react'

interface DiffResult {
  diffPercentage: number
  changedPixels: number
  totalPixels: number
  outputPath?: string
  width: number
  height: number
  pixels: Array<{ x: number; y: number; distance: number }>
}

interface HistoryEntry {
  name: string
  path: string
  timestamp: number
}

interface ScreenshotDiffProps {
  leadId?: string
}

export const ScreenshotDiff: React.FC<ScreenshotDiffProps> = ({ leadId }) => {
  const [currentImage, setCurrentImage] = useState<string | null>(null)
  const [historyImages, setHistoryImages] = useState<HistoryEntry[]>([])
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null)
  const [isComparing, setIsComparing] = useState(false)

  const loadHistory = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('screenshot:history', {
        leadId
      })
      setHistoryImages(result || [])
    } catch (e: any) {
      console.error('Failed to load screenshot history:', e)
    }
  }

  useEffect(() => {
    loadHistory()
  }, [leadId])

  const compareWith = async (historyPath: string) => {
    if (!currentImage) return
    setIsComparing(true)
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('screenshot:compare', {
        imageA: currentImage,
        imageB: historyPath
      })
      setDiffResult(result)
    } catch (e: any) {
      console.error('Failed to compare screenshots:', e)
    } finally {
      setIsComparing(false)
    }
  }

  const getCurrentScreenshot = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('screenshot:capture')
      if (result?.path) {
        setCurrentImage(result.path)
        await loadHistory()
      }
    } catch (e: any) {
      console.error('Failed to capture screenshot:', e)
    }
  }

  const downloadDiff = () => {
    if (!diffResult?.outputPath) return
    const link = document.createElement('a')
    link.href = `file://${diffResult.outputPath}`
    link.download = `diff-result-${Date.now()}.png`
    link.click()
  }

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)',
        overflow: 'hidden'
      }}
    >
      <div style={{ marginBottom: 12, flexShrink: 0 }}>
        <h3 style={{ margin: '0 0 4px 0', fontSize: 13, fontWeight: 600 }}>
          <Image size={13} style={{ marginRight: 6 }} /> Screenshot Diff Tool
        </h3>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          Compare screenshots to detect visual changes across browsing sessions.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexShrink: 0 }}>
        <button
          onClick={getCurrentScreenshot}
          style={{
            padding: '6px 12px',
            background: 'var(--arix-accent)',
            border: 'none',
            borderRadius: 6,
            color: '#fff',
            fontSize: 10,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Image size={10} /> Capture Current
        </button>
        <button
          onClick={loadHistory}
          style={{
            padding: '6px 10px',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-secondary)',
            fontSize: 10,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <RefreshCw size={10} /> Reload History
        </button>
      </div>

      {diffResult && (
        <div
          style={{
            marginBottom: 12,
            padding: 12,
            background: 'rgba(0,0,0,0.2)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            flexShrink: 0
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
            <h4 style={{ margin: 0, fontSize: 11, fontWeight: 600 }}>Comparison Results</h4>
            <button
              onClick={downloadDiff}
              style={{
                padding: '4px 8px',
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
            >
              <DownloadIcon size={10} /> Save Diff
            </button>
          </div>
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 11 }}
          >
            <StatCard
              label="Diff %"
              value={`${diffResult.diffPercentage}%`}
              color={diffResult.diffPercentage > 5 ? 'var(--arix-danger)' : 'var(--arix-success)'}
              icon={<BarChart2 size={12} />}
            />
            <StatCard
              label="Changed Pixels"
              value={diffResult.changedPixels.toLocaleString()}
              color="#fbbf24"
              icon={<AlertCircle size={12} />}
            />
            <StatCard
              label="Dimensions"
              value={`${diffResult.width}×${diffResult.height}`}
              color="var(--arix-text-secondary)"
              icon={<Image size={12} />}
            />
          </div>
          {diffResult.diffPercentage < 5 ? (
            <div
              style={{
                marginTop: 8,
                fontSize: 10,
                color: 'var(--arix-success)',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <CheckCircle size={10} /> Pages are visually similar
            </div>
          ) : (
            <div
              style={{
                marginTop: 8,
                fontSize: 10,
                color: 'var(--arix-danger)',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <AlertCircle size={10} /> Significant visual differences detected
            </div>
          )}
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {historyImages.length === 0 ? (
          <div
            style={{
              padding: 20,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            <Image size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No screenshots in history.</p>
            <p style={{ fontSize: 10, opacity: 0.6 }}>
              Capture a screenshot to start tracking changes.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
              Reference images ({historyImages.length})
            </div>
            {historyImages.map((h, i) => (
              <div
                key={h.path}
                style={{
                  padding: 8,
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Image size={12} color="var(--arix-text-secondary)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: '#fff' }}>{h.name}</div>
                  <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {new Date(h.timestamp).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={() => compareWith(h.path)}
                  disabled={isComparing || !currentImage}
                  style={{
                    padding: '3px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    fontSize: 9,
                    cursor: 'pointer'
                  }}
                >
                  Compare
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const StatCard: React.FC<{
  label: string
  value: string
  color: string
  icon: React.ReactNode
}> = ({ label, value, color, icon }) => (
  <div
    style={{
      padding: 8,
      background: 'rgba(0,0,0,0.3)',
      border: '1px solid var(--arix-border)',
      borderRadius: 6,
      textAlign: 'center'
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        marginBottom: 4,
        color
      }}
    >
      {icon}
      <span style={{ fontSize: 14, fontWeight: 700 }}>{value}</span>
    </div>
    <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>{label}</div>
  </div>
)
