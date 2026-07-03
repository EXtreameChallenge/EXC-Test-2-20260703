/**
 * Orbit ECharts Theme — Vercel Dark
 * Blue gradient palette
 */

export const orbitChartTheme = {
  backgroundColor: 'transparent',
  color: ['#91c5ff', '#3a81f6', '#2563ef', '#1a4eda', '#1f3fad', '#a1a1a1'],
  textStyle: {
    fontFamily: '"Geist", "Noto Sans SC", ui-sans-serif, system-ui, sans-serif',
    color: 'rgba(250, 250, 250, 0.6)'
  },
  title: {
    textStyle: { color: 'rgba(250,250,250,0.95)', fontSize: 17, fontWeight: 600 },
    subtextStyle: { color: 'rgba(250,250,250,0.35)', fontSize: 13 }
  },
  legend: {
    textStyle: { color: 'rgba(250,250,250,0.6)', fontSize: 12 },
    itemGap: 16, itemWidth: 12, itemHeight: 12, icon: 'circle'
  },
  tooltip: {
    backgroundColor: 'rgba(23, 23, 23, 0.95)',
    borderColor: '#282828',
    borderWidth: 1,
    padding: [12, 16],
    borderRadius: 8,
    textStyle: { color: 'rgba(250,250,250,0.9)', fontSize: 13 },
    extraCssText: 'box-shadow: 0 4px 12px rgba(0,0,0,0.4);'
  },
  grid: {
    left: '0%', right: '4%', top: '10%', bottom: '10%',
    containLabel: true, borderWidth: 0,
    splitLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.04)', type: [5, 5] } }
  },
  xAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 11, margin: 16 },
    splitLine: { show: false }
  },
  yAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 11, margin: 12 },
    splitLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.04)', type: [5, 5] } }
  }
}

/**
 * Orbit ECharts Light Theme — Claude (Anthropic Design)
 * Terracotta, lavender, warm black, deep indigo, burnt sienna
 */
export const orbitChartThemeLight = {
  backgroundColor: 'transparent',
  color: ['#b05730', '#9c87f5', '#d97757', '#8ca06f', '#2f2b48', '#e08d6f'],
  textStyle: {
    fontFamily: '"Poppins", "Noto Sans SC", ui-sans-serif, system-ui, sans-serif',
    color: 'rgba(27, 27, 25, 0.65)'
  },
  title: {
    textStyle: { color: '#1b1b19', fontSize: 17, fontWeight: 600 },
    subtextStyle: { color: 'rgba(27, 27, 25, 0.4)', fontSize: 13 }
  },
  legend: {
    textStyle: { color: 'rgba(27, 27, 25, 0.6)', fontSize: 12 },
    itemGap: 16, itemWidth: 12, itemHeight: 12, icon: 'circle'
  },
  tooltip: {
    backgroundColor: 'rgba(250, 249, 245, 0.95)',
    borderColor: '#e2e0d8',
    borderWidth: 1,
    padding: [12, 16],
    borderRadius: 16,
    textStyle: { color: '#1b1b19', fontSize: 13 },
    extraCssText: 'box-shadow: 0 4px 12px rgba(27,27,25,0.06);'
  },
  grid: {
    left: '0%', right: '4%', top: '10%', bottom: '10%',
    containLabel: true, borderWidth: 0,
    splitLine: { show: true, lineStyle: { color: 'rgba(27, 27, 25, 0.06)', type: [5, 5] } }
  },
  xAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: 'rgba(27, 27, 25, 0.4)', fontSize: 11, margin: 16 },
    splitLine: { show: false }
  },
  yAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: 'rgba(27, 27, 25, 0.4)', fontSize: 11, margin: 12 },
    splitLine: { show: true, lineStyle: { color: 'rgba(27, 27, 25, 0.06)', type: [5, 5] } }
  }
}

export function registerOrbitChartTheme() {
  if (typeof window !== 'undefined' && window.echarts) {
    window.echarts.registerTheme('orbit', orbitChartTheme)
    console.log('[Orbit] Chart theme registered')
  }
}

export function registerOrbitChartThemeLight() {
  if (typeof window !== 'undefined' && window.echarts) {
    window.echarts.registerTheme('orbit-light', orbitChartThemeLight)
    console.log('[Orbit] Light chart theme registered')
  }
}
