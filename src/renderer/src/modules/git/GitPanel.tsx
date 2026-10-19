import React, { useState, useEffect } from 'react'
import { GitBranch, GitCommit, CheckCircle, RefreshCw, Key, Eye, EyeOff } from 'lucide-react'
import { toast } from 'react-hot-toast'

interface GitStatus {
  current: string | null
  detached: boolean
  behind: number
  ahead: number
  files: Array<{
    path: string
    index: string
    working_dir: string
  }>
}

interface Commit {
  hash: string
  date: string
  message: string
  author_name: string
}

export const GitPanel: React.FC = () => {
  const [status, setStatus] = useState<GitStatus | null>(null)
  const [commits, setCommits] = useState<Commit[]>([])
  const [loading, setLoading] = useState(false)
  const [commitMsg, setCommitMsg] = useState('')

  // Git account config state
  const [username, setUsername] = useState('')
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [showConfig, setShowConfig] = useState(false)

  const loadGitData = async () => {
    setLoading(true)
    try {
      const s = await (window as any).electron?.ipcRenderer.invoke('git:status')
      if (s && !s.error) {
        setStatus(s)
      } else {
        console.error('Git status error:', s?.error)
      }

      const logRes = await (window as any).electron?.ipcRenderer.invoke('git:log')
      if (logRes && !logRes.error) {
        setCommits(logRes.all || [])
      }
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const loadCredentials = async () => {
    try {
      const creds = await (window as any).electron?.ipcRenderer.invoke('git:getCredentials')
      if (creds) {
        setUsername(creds.username || '')
        setToken(creds.token || '')
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadGitData()
    loadCredentials()
  }, [])

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await (window as any).electron?.ipcRenderer.invoke('git:saveCredentials', {
        username,
        token
      })
      toast.success('Git account credentials saved securely')
      setShowConfig(false)
    } catch (e) {
      toast.error('Failed to save credentials')
    }
  }

  const handleCommitAndPush = async () => {
    if (!commitMsg.trim()) {
      toast.error('Please enter a commit message')
      return
    }
    setLoading(true)
    try {
      const res = await (window as any).electron?.ipcRenderer.invoke('git:commitAndPush', {
        message: commitMsg
      })
      if (res && res.success) {
        toast.success('Successfully staged, committed, and pushed!')
        setCommitMsg('')
        loadGitData()
      } else {
        toast.error(`Push failed: ${res?.error || 'Unknown error'}`)
      }
    } catch (e: any) {
      toast.error(`Git push error: ${e.message}`)
    }
    setLoading(false)
  }

  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflowY: 'auto',
        color: 'var(--arix-text-primary)',
        background:
          'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
        fontFamily: 'Inter, system-ui, sans-serif',
        boxSizing: 'border-box'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.5px',
              background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Version Control & Git
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Stage, commit, and push updates directly to GitHub
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowConfig(!showConfig)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              background: showConfig ? 'rgba(255,255,255,0.08)' : 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 12
            }}
          >
            <Key size={14} /> Account Setup
          </button>
          <button
            onClick={loadGitData}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 12
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin-anim' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Account Settings Overlay/Form */}
      {showConfig && (
        <form
          onSubmit={handleSaveCredentials}
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Link GitHub Account</h3>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Enter your GitHub credentials to push directly. Your Personal Access Token (PAT) is
            stored securely in your OS credential store.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              placeholder="GitHub Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 12px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                borderRadius: 6,
                fontSize: 12,
                outline: 'none'
              }}
            />
            <div style={{ flex: 2, position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showToken ? 'text' : 'password'}
                placeholder="Personal Access Token (PAT)"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 40px 8px 12px',
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 6,
                  fontSize: 12,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                style={{
                  position: 'absolute',
                  right: 10,
                  background: 'none',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0
                }}
              >
                {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowConfig(false)}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                fontSize: 12
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '6px 12px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              Save Credentials
            </button>
          </div>
        </form>
      )}

      {/* Main Workspace Layout */}
      <div style={{ display: 'flex', gap: 16, flex: 1, minHeight: 0 }}>
        {/* Left: Commit & Stage status */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10,
            padding: 16
          }}
        >
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}
          >
            <GitBranch size={16} color="var(--arix-accent)" />
            <span>Branch: {status?.current || 'unknown'}</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}>
              Changes ({status?.files.length || 0})
            </h4>
            {status?.files && status.files.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {status.files.map((file) => (
                  <div
                    key={file.path}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'rgba(255,255,255,0.02)',
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.04)'
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontFamily: 'Consolas, monospace',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {file.path}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background:
                          file.working_dir === 'D'
                            ? 'rgba(239,68,68,0.15)'
                            : 'rgba(16,185,129,0.15)',
                        color:
                          file.working_dir === 'D' ? 'var(--arix-danger)' : 'var(--arix-success)',
                        border: `1px solid ${file.working_dir === 'D' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`
                      }}
                    >
                      {file.working_dir || 'Modified'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  gap: 8,
                  color: 'var(--arix-text-secondary)',
                  fontSize: 12
                }}
              >
                <CheckCircle size={24} color="var(--arix-success)" />
                No uncommitted changes. Working directory clean!
              </div>
            )}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--arix-border)',
              paddingTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            <input
              type="text"
              placeholder="Commit message (e.g. feat: add git support)"
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                borderRadius: 8,
                fontSize: 12,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            <button
              onClick={handleCommitAndPush}
              disabled={loading}
              style={{
                width: '100%',
                padding: '10px',
                background: 'var(--arix-accent)',
                color: 'var(--arix-on-accent)',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <GitCommit size={14} /> Commit & Push All Changes
            </button>
          </div>
        </div>

        {/* Right: Commit History logs */}
        <div
          style={{
            width: 320,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10,
            padding: 16
          }}
        >
          <h4
            style={{
              margin: '0 0 14px 0',
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              fontWeight: 700
            }}
          >
            Recent Commits
          </h4>
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            {commits.map((c) => (
              <div
                key={c.hash}
                style={{
                  background: 'rgba(255,255,255,0.01)',
                  border: '1px solid rgba(255,255,255,0.04)',
                  padding: 10,
                  borderRadius: 6
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--arix-accent)' }}>
                    {c.hash.substring(0, 7)}
                  </span>
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {new Date(c.date).toLocaleDateString()}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: 'var(--arix-text-primary)',
                    marginBottom: 4
                  }}
                >
                  {c.message}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  By: {c.author_name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
