import React, { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'

export const TerminalView: React.FC = () => {
  const terminalRef = useRef<HTMLDivElement>(null)
  const terminalIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!terminalRef.current) return

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: 'Consolas, "Courier New", monospace',
      fontSize: 14,
      theme: {
        background: '#1e1e1e'
      }
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.open(terminalRef.current)
    fitAddon.fit()

    let cleanupDataListener: (() => void) | null = null

    const initTerminal = async () => {
      try {
        const id = await (window as any).arix.createTerminal()
        terminalIdRef.current = id

        cleanupDataListener = (window as any).arix.onTerminalData(id, (data: string) => {
          term.write(data)
        })

        term.onData((data) => {
          ;(window as any).arix.writeTerminal(id, data)
        })

        term.onResize(({ cols, rows }) => {
          ;(window as any).arix.resizeTerminal(id, cols, rows)
        })
      } catch (err) {
        console.error('Failed to create terminal process', err)
        term.write('\r\n\x1b[31mFailed to start terminal process.\x1b[0m\r\n')
      }
    }

    initTerminal()

    const resizeObserver = new ResizeObserver(() => {
      fitAddon.fit()
    })
    resizeObserver.observe(terminalRef.current)

    return () => {
      resizeObserver.disconnect()
      if (cleanupDataListener) cleanupDataListener()
      term.dispose()
      if (terminalIdRef.current) {
        ;(window as any).arix.killTerminal(terminalIdRef.current)
        terminalIdRef.current = null
      }
    }
  }, [])

  return <div ref={terminalRef} style={{ width: '100%', height: '100%', overflow: 'hidden' }} />
}
