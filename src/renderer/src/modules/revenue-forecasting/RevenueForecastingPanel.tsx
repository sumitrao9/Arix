import React, { useState, useEffect, useCallback } from 'react'
import { CurrencyDollarIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const RevenueForecastingPanel: React.FC = () => {
  const [forecast, setForecast] = useState<any>(null)
  const [velocity, setVelocity] = useState<any>(null)
  const [winRates, setWinRates] = useState<any>(null)
  const [targets, setTargets] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [targetInput, setTargetInput] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [forecastRes, velocityRes, winRatesRes, targetsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('revenue:forecast'),
        window.electron?.ipcRenderer.invoke('revenue:velocity'),
        window.electron?.ipcRenderer.invoke('revenue:winRates'),
        window.electron?.ipcRenderer.invoke('revenue:targets')
      ])
      if (forecastRes?.success) setForecast(forecastRes.forecast)
      if (velocityRes?.success) setVelocity(velocityRes.velocity)
      if (winRatesRes?.success) setWinRates(winRatesRes.rates)
      if (targetsRes?.success) {
        setTargets(targetsRes.targets)
        setTargetInput(String(targetsRes.targets?.monthly ?? ''))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSaveTarget = async () => {
    const monthly = Number(targetInput)
    if (!monthly) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('revenue:setTargets', { monthly })
      if (res?.success) {
        toast.success('Target saved')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
          <CurrencyDollarIcon className="h-5 w-5 mr-2" /> Revenue Forecasting
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Pipeline-weighted revenue prediction and win-rate analysis
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {forecast && (
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border border-arix-border bg-arix-surface p-4">
              <p className="text-xs text-arix-text-secondary">Total pipeline value</p>
              <p className="text-lg font-semibold text-arix-text-primary">
                ${forecast.totalPipelineValue?.toLocaleString() ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-arix-border bg-arix-surface p-4">
              <p className="text-xs text-arix-text-secondary">Weighted forecast</p>
              <p className="text-lg font-semibold text-green-500">
                ${forecast.predictedRevenue?.toLocaleString() ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-arix-border bg-arix-surface p-4">
              <p className="text-xs text-arix-text-secondary">Confidence</p>
              <p className="text-lg font-semibold text-arix-text-primary">
                {Math.round((forecast.confidence ?? 0) * 100)}%
              </p>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-arix-border bg-arix-surface p-4">
          <p className="text-sm font-medium text-arix-text-primary mb-2">Monthly target</p>
          <div className="flex items-center space-x-2">
            <input
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="e.g. 50000"
              className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-1.5 text-sm w-40 focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSaveTarget}
              className="text-xs px-3 py-1.5 rounded-md bg-arix-accent text-arix-on-accent"
            >
              Save
            </button>
            {targets?.monthly && forecast && (
              <span className="text-xs text-arix-text-secondary">
                {Math.round((forecast.predictedRevenue / targets.monthly) * 100)}% of target
              </span>
            )}
          </div>
        </div>

        {forecast?.byStage?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
              By stage
            </p>
            <div className="space-y-2">
              {forecast.byStage.map((s: any) => (
                <div
                  key={s.stage}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                >
                  <span className="text-sm text-arix-text-primary capitalize">{s.stage}</span>
                  <span className="text-xs text-arix-text-secondary">
                    {s.count} deals • ${s.value?.toLocaleString()} • {Math.round(s.winRate * 100)}%
                    win rate
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {winRates?.winRates?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
              Win rate by source
              {winRates.avgDealValue ? ` — avg deal $${Math.round(winRates.avgDealValue)}` : ''}
            </p>
            <div className="space-y-2">
              {winRates.winRates.map((w: any) => (
                <div
                  key={w.source}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                >
                  <span className="text-sm text-arix-text-primary">{w.source}</span>
                  <span className="text-sm font-semibold text-arix-accent">{w.winRate}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {velocity && (
          <div className="rounded-lg border border-arix-border bg-arix-surface p-4 flex items-center">
            <ArrowTrendingUpIcon className="h-5 w-5 mr-2 text-arix-accent" />
            <div>
              <p className="text-sm text-arix-text-primary">
                Avg sales cycle: {Math.round(velocity.avgDaysToClose ?? 0)} days
              </p>
              <p className="text-xs text-arix-text-secondary">
                {velocity.dealsInFlight ?? 0} deals currently in flight
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
