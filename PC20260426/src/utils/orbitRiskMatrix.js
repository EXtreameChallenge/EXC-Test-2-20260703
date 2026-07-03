/**
 * Orbit Design System - Risk Matrix & Regression Test Plan
 * Ensure 100% backward compatibility during migration
 */

// ═══════════════════════════════════════════════════════════
// RISK MATRIX
// ═══════════════════════════════════════════════════════════

export const riskMatrix = [
  {risk: 'Element Plus CSS variable naming conflicts',probability: 'Low',impact: 'High',mitigation: 'Use --orbit-* prefix for all new variables, keep old variables intact'},
  {risk: 'backdrop-filter performance issue on low-end devices',probability: 'Medium',impact: 'Medium',mitigation: 'Detect low-end devices and fallback to solid backgrounds'},
  {risk: 'Word-break on Chinese text with new typography system',probability: 'Medium',impact: 'Low',mitigation: 'Test with real Chinese content, add word-break: keep-all for headings'},
  {risk: 'ECharts custom theme breaks existing chart configuration',probability: 'Low',impact: 'High',mitigation: 'Keep default theme as fallback, test all chart types before deploy'},
  {risk: 'Hugeicons size bundle increase',probability: 'Low',impact: 'Medium',mitigation: 'Import icons individually, use tree shaking in build step'},
  {risk: 'Color contrast not meeting WCAG in dark theme',probability: 'Low',impact: 'High',mitigation: 'Audit all text/background combinations with contrast ratio tool'},
  {risk: 'Spring animation causing motion sickness in sensitive users',probability: 'Low',impact: 'Medium',mitigation: 'Respect prefers-reduced-motion media query'},
]

// ═══════════════════════════════════════════════════════════
// REGRESSION TEST PLAN
// ═══════════════════════════════════════════════════════════

export const regressionTestPlan = {
  preRelease: [
    'Verify all 41 source files compile without error',
    'Check all routes load correctly (\/admin\/dashboard, \/admin\/fleet, etc.)',
    'Test theme switch (light ↔ dark) on all major components',
    'Verify WebSocket reconnect still functions',
    'Test form submission (login, task creation)',
  ],
  visualRegression: [
    'Screenshot comparison: Dashboard KPI cards alignment',
    'Screenshot comparison: Table hover states',
    'Screenshot comparison: Dialog modal entrance animation',
    'Screenshot comparison: Chart rendering consistency',
    'Screenshot comparison: Sidebar menu collapse/expand',
  ],
  performanceTests: [
    'First Contentful Paint < 1.5s',
    'Largest Contentful Paint < 2.5s',
    'Animation frame rate consistently 60fps',
    'Memory leak check after prolonged usage (30min)',
  ],
  crossBrowser: [
    'Chrome 120+ - Primary',
    'Firefox 121+ - Secondary',
    'Safari 17+ - Secondary',
    'Edge 120+ - Verify',
  ],
  deviceTests: [
    'Desktop 1920x1080',
    'Desktop 1440x900',
    'Tablet 768x1024',
    'Mobile 375x812 (sidebar behavior)',
  ]
}

// ═══════════════════════════════════════════════════════════
// GRAYSCALE DEPLOYMENT CHECKLIST
// ═══════════════════════════════════════════════════════════

export const grayscaleChecklist = [
  'Step 1: Deploy to staging environment',
  'Step 2: Internal team testing (3 days)',
  'Step 3: Deploy to 10% of production users',
  'Step 4: Monitor error tracking (Sentry) for new errors',
  'Step 5: Monitor performance metrics',
  'Step 6: Collect user feedback via in-app survey',
  'Step 7: If no critical issues for 48 hours, increase to 50%',
  'Step 8: If stable for another 48 hours, deploy to 100%',
  'Step 9: Monitor for 1 week after full deployment',
]
