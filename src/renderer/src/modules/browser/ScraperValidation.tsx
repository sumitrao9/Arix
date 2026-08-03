import React, { useState, useEffect } from 'react'
import {
  ClipboardCheck,
  Filter,
  AlertTriangle,
  CheckCircle,
  XCircle,
  BarChart2,
  Download,
  ExternalLink,
  Tag
} from 'lucide-react'

interface ScraperFieldSelector {
  name: string
  selector: string
  attribute?: string
  regex?: string
}

interface ScraperTemplate {
  id: string
  name: string
  urlPattern: string
  selectors: {
    container: string
    fields: ScraperFieldSelector[]
  }
  version: number
  createdAt: number
  updatedAt: number
}

interface ValidationIssue {
  row: number
  field: string
  message: string
  severity: 'error' | 'warning' | 'info'
}

interface ScraperValidationProps {
  results: any[]
  onValidate: (rows: Record<string, any>[]) => void
  templates: ScraperTemplate[]
}

export const ScraperValidation: React.FC<ScraperValidationProps> = ({
  results,
  onValidate,
  templates
}) => {
  const [validated, setValidated] = useState<Record<string, any>[]>(results)
  const [errors, setErrors] = useState<ValidationIssue[]>([])
  const [activeFilter, setActiveFilter] = useState<'all' | 'errors' | 'valid'>('all')
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())

  useEffect(() => {
    setValidated(results)
  }, [results])

  const validate = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('scraper:validate', {
        rows: validated
      })
      if (result) {
        setValidated(result.validRows || validated)
        const issues: ValidationIssue[] = []

        ;(result.invalidRows || []).forEach(
          (rowInfo: { row: Record<string, any>; errors: string[] }, rowIdx: number) => {
            rowInfo.errors.forEach((err: string) => {
              issues.push({
                row: rowIdx,
                field: err.split(':')[0] || 'general',
                message: err,
                severity: 'error'
              })
            })
          }
        )

        setErrors(issues)
      }
    } catch (e: any) {
      console.error('Validation failed:', e)
    }
  }

  useEffect(() => {
    validate()
  }, [validated])

  const getRowErrors = (rowIdx: number): ValidationIssue[] => {
    return errors.filter((e) => e.row === rowIdx)
  }

  const hasErrors = (rowIdx: number): boolean => {
    return errors.some((e) => e.row === rowIdx)
  }

  const filteredRows = () => {
    if (activeFilter === 'valid') {
      return validated.filter((_, i) => !hasErrors(i))
    }
    if (activeFilter === 'errors') {
      return validated
        .map((row, i) => ({ row, idx: i }))
        .filter(({ idx }) => hasErrors(idx))
        .map(({ row }) => row)
    }
    return validated
  }

  const rowsToShow = filteredRows()

  const toggleRowSelection = (idx: number) => {
    const newSet = new Set(selectedRows)
    if (newSet.has(idx)) newSet.delete(idx)
    else newSet.add(idx)
    setSelectedRows(newSet)
  }

  const exportValid = () => {
    const validRows = validated.filter((_, i) => !hasErrors(i))
    const dataStr = JSON.stringify(validRows, null, 2)
    const link = document.createElement('a')
    link.href = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`
    link.download = `scraper-results-${Date.now()}.json`
    link.click()
  }

  const clearErrors = (rowIdx: number) => {
    const newErrors = errors.filter((e) => e.row !== rowIdx)
    setErrors(newErrors)
  }

  if (results.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--arix-text-secondary)',
          textAlign: 'center'
        }}
      >
        <ClipboardCheck size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p style={{ fontSize: 11 }}>No scraped data to validate yet.</p>
        <p style={{ fontSize: 10, opacity: 0.6, marginTop: 4 }}>
          Run a scrape operation to see extracted data here.
        </p>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          flexShrink: 0
        }}
      >
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
          <ClipboardCheck size={13} style={{ marginRight: 6 }} /> Data Validation
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <div style={{ display: 'flex', gap: 2 }}>
            <button
              onClick={() => setActiveFilter('all')}
              style={{
                padding: '4px 10px',
                background: activeFilter === 'all' ? 'var(--arix-accent)' : 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: activeFilter === 'all' ? '#fff' : 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer'
              }}
            >
              All ({validated.length})
            </button>
            <button
              onClick={() => setActiveFilter('errors')}
              style={{
                padding: '4px 10px',
                background: activeFilter === 'errors' ? '#ef4444' : 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: activeFilter === 'errors' ? '#fff' : 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer'
              }}
            >
              Errors ({errors.length})
            </button>
            <button
              onClick={() => setActiveFilter('valid')}
              style={{
                padding: '4px 10px',
                background: activeFilter === 'valid' ? '#22c55e' : 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: activeFilter === 'valid' ? '#fff' : 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer'
              }}
            >
              Valid ({validated.length - new Set(errors.map((e) => e.row)).size})
            </button>
          </div>
          <div style={{ width: 1, background: 'var(--arix-border)', margin: '0 4px' }} />
          <button
            onClick={exportValid}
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
            <Download size={10} /> Export Valid
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--arix-border)',
          borderRadius: 6,
          overflow: 'hidden'
        }}
      >
        {rowsToShow.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                <th
                  style={{
                    padding: '6px 8px',
                    textAlign: 'left',
                    color: 'var(--arix-text-secondary)',
                    fontWeight: 600
                  }}
                ></th>
                {Object.keys(rowsToShow[0] || {}).map((key) => (
                  <th
                    key={key}
                    style={{
                      padding: '6px 8px',
                      textAlign: 'left',
                      color: 'var(--arix-text-secondary)',
                      fontWeight: 600
                    }}
                  >
                    {key}
                  </th>
                ))}
                <th
                  style={{
                    padding: '6px 8px',
                    textAlign: 'left',
                    color: 'var(--arix-text-secondary)',
                    fontWeight: 600
                  }}
                >
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {rowsToShow.map((row, idx) => {
                const rowErrors = getRowErrors(validated.indexOf(row))
                const rowHasErrors = hasErrors(validated.indexOf(row))
                return (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid rgba(255,255,255,0.03)',
                      background: rowHasErrors ? 'rgba(239,68,68,0.05)' : undefined
                    }}
                  >
                    <td style={{ padding: '6px 8px' }}>
                      <button
                        onClick={() => toggleRowSelection(idx)}
                        style={{
                          padding: 0,
                          background: 'transparent',
                          border: 'none',
                          color: selectedRows.has(idx)
                            ? 'var(--arix-accent)'
                            : 'var(--arix-text-secondary)',
                          cursor: 'pointer'
                        }}
                      >
                        {selectedRows.has(idx) ? <CheckCircle size={10} /> : <XCircle size={10} />}
                      </button>
                    </td>
                    {Object.entries(row).map(([key, val]) => (
                      <td
                        key={key}
                        style={{
                          padding: '6px 8px',
                          color: 'var(--arix-text-primary)',
                          maxWidth: 120,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                        title={String(val || '')}
                      >
                        {String(val || '')}
                      </td>
                    ))}
                    <td style={{ padding: '6px 8px' }}>
                      {rowHasErrors ? (
                        <span title={rowErrors.map((e) => e.message).join('; ')}>
                          <XCircle size={10} color="#ef4444" />
                        </span>
                      ) : (
                        <CheckCircle size={10} color="#22c57e" />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <div
            style={{
              padding: 20,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No rows match the current filter
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            background: 'rgba(239,68,68,0.05)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 6,
            fontSize: 10,
            color: 'var(--arix-text-secondary)',
            maxHeight: 100,
            overflowY: 'auto',
            flexShrink: 0
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4, color: '#ef4444' }}>
            Validation Issues
          </div>
          {errors.slice(0, 10).map((e, i) => (
            <div key={i} style={{ marginBottom: 2 }}>
              Row {e.row + 1}: {e.message}
            </div>
          ))}
          {errors.length > 10 && <div>...and {errors.length - 10} more</div>}
        </div>
      )}
    </div>
  )
}
