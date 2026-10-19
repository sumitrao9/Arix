import React, { Suspense, lazy } from 'react'

const LazyBar = lazy(() =>
  Promise.all([import('chart.js'), import('react-chartjs-2')]).then(([chartJS, reactChart]) => {
    chartJS.Chart.register(
      chartJS.CategoryScale,
      chartJS.LinearScale,
      chartJS.BarElement,
      chartJS.Title,
      chartJS.Tooltip,
      chartJS.Legend
    )
    return { default: reactChart.Bar }
  })
)

const LazyDoughnut = lazy(() =>
  Promise.all([import('chart.js'), import('react-chartjs-2')]).then(([chartJS, reactChart]) => {
    chartJS.Chart.register(
      chartJS.ArcElement,
      chartJS.Tooltip,
      chartJS.Legend,
      chartJS.Title,
      chartJS.CategoryScale,
      chartJS.LinearScale
    )
    return { default: reactChart.Doughnut }
  })
)

const LazyLine = lazy(() =>
  Promise.all([import('chart.js'), import('react-chartjs-2')]).then(([chartJS, reactChart]) => {
    chartJS.Chart.register(
      chartJS.CategoryScale,
      chartJS.LinearScale,
      chartJS.PointElement,
      chartJS.LineElement,
      chartJS.Title,
      chartJS.Tooltip,
      chartJS.Legend,
      chartJS.Filler
    )
    return { default: reactChart.Line }
  })
)

const chartFallback: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 120,
  color: 'var(--arix-text-secondary)',
  fontSize: 11
}

export function LazyBarChart(props: any) {
  return (
    <Suspense fallback={<div style={chartFallback}>Loading chart...</div>}>
      <LazyBar {...props} />
    </Suspense>
  )
}

export function LazyDoughnutChart(props: any) {
  return (
    <Suspense fallback={<div style={chartFallback}>Loading chart...</div>}>
      <LazyDoughnut {...props} />
    </Suspense>
  )
}

export function LazyLineChart(props: any) {
  return (
    <Suspense fallback={<div style={chartFallback}>Loading chart...</div>}>
      <LazyLine {...props} />
    </Suspense>
  )
}
