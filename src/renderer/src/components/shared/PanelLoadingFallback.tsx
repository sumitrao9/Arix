import React from 'react'

/** Shown while a lazily-imported panel's chunk is still downloading. */
export function PanelLoadingFallback(): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        color: 'var(--arix-text-secondary)'
      }}
    >
      <div
        className="animate-spin"
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          border: '2px solid transparent',
          borderTopColor: 'var(--arix-accent)',
          borderRightColor: 'var(--arix-accent)'
        }}
      />
    </div>
  )
}

export default PanelLoadingFallback
