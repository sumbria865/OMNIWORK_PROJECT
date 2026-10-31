import { useTheme } from '../context/ThemeContext'

// Chart colours that stay readable on both the light and dark surfaces.
const SERIES_DARK  = ['#818cf8', '#34d399', '#fbbf24', '#f87171', '#c084fc', '#22d3ee']
const SERIES_LIGHT = ['#4f46e5', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2']

// Meaningful categories keep the same colour everywhere (e.g. DONE is always green).
const SEMANTIC: Record<string, [string, string]> = {  // [dark, light]
  'TODO': ['#94a3b8', '#64748b'], 'PLANNING': ['#94a3b8', '#64748b'],
  'IN PROGRESS': ['#60a5fa', '#2563eb'], 'ACTIVE': ['#60a5fa', '#2563eb'],
  'REVIEW': ['#c084fc', '#7c3aed'], 'ON HOLD': ['#fbbf24', '#d97706'],
  'DONE': ['#34d399', '#059669'], 'COMPLETED': ['#34d399', '#059669'],
  'CANCELLED': ['#f87171', '#dc2626'],
  'LOW': ['#34d399', '#059669'], 'MEDIUM': ['#60a5fa', '#2563eb'],
  'HIGH': ['#fbbf24', '#d97706'], 'URGENT': ['#f87171', '#dc2626'], 'CRITICAL': ['#f87171', '#dc2626'],
  'PRESENT': ['#34d399', '#059669'], 'LATE': ['#fbbf24', '#d97706'], 'HALF DAY': ['#fb923c', '#c2410c'],
  'ABSENT': ['#f87171', '#dc2626'], 'ON LEAVE': ['#60a5fa', '#2563eb'],
}

export function useChartTheme() {
  const { isDark } = useTheme()
  const series = isDark ? SERIES_DARK : SERIES_LIGHT
  return {
    series,
    /** colour for a named category, falling back to the series palette */
    colorFor: (name: string, index: number) =>
      SEMANTIC[String(name).toUpperCase()]?.[isDark ? 0 : 1] ?? series[index % series.length],
    grid: isDark ? '#2a2d38' : '#e2e5ee',
    axis: { fill: isDark ? '#9ca3af' : '#4b5563', fontSize: 11 },
    tooltip: {
      contentStyle: {
        background: isDark ? '#1c1e27' : '#ffffff',
        border: `1px solid ${isDark ? '#363a47' : '#d9dde7'}`,
        borderRadius: '8px',
        color: isDark ? '#f9fafb' : '#111827',
        fontSize: '12px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
      },
      itemStyle: { color: isDark ? '#e5e7eb' : '#374151' },
      labelStyle: { color: isDark ? '#f9fafb' : '#111827', fontWeight: 600 },
      cursor: { fill: isDark ? 'rgba(129,140,248,0.08)' : 'rgba(79,70,229,0.06)' },
    },
  }
}
