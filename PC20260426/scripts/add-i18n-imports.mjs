import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'

const SRC = 'C:/Users/Challenge/.trae-cn/worktrees/XClaw20260429/feat-android-voice-to-text-ranking-XKVl1S/PC20260426/src'

// Find all .vue files in views/ and components/ (excluding already-translated ones)
function findVueFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) results.push(...findVueFiles(full))
    else if (entry.endsWith('.vue')) results.push(full)
  }
  return results
}

const SKIP = new Set([
  'DashboardLayout.vue', // already done
  'CommandPalette.vue', // already done
  'ExportDialog.vue', // already done
  'StatusBadge.vue', // already done
  'DashboardEnhanced.vue', // already partially done
])

const vueFiles = [
  ...findVueFiles(join(SRC, 'views')),
  ...findVueFiles(join(SRC, 'components')),
].filter(f => {
  const name = f.split('/').pop()
  return !SKIP.has(name)
})

console.log(`Found ${vueFiles.length} files to process`)

// For each file, check if it needs i18n import added
let count = 0
for (const file of vueFiles) {
  let content = readFileSync(file, 'utf-8')
  
  // Skip files with no Chinese
  if (!/[\u4e00-\u9fff]/.test(content)) {
    console.log(`SKIP (no Chinese): ${file.split('/').pop()}`)
    continue
  }
  
  // Check if already has i18n import
  if (content.includes("from '../../i18n'") || content.includes('from "../i18n"') || content.includes("from '../../../i18n'")) {
    console.log(`SKIP (already has i18n): ${file.split('/').pop()}`)
    continue
  }
  
  // Determine relative path to i18n
  const relParts = file.replace(SRC + '/', '').split('/')
  const depth = relParts.length - 1
  const prefix = '../'.repeat(depth)
  
  // Add i18n import after the last import statement
  const importRegex = /^(import .+ from .+;?\s*)/gm
  let lastImportEnd = 0
  let match
  while ((match = importRegex.exec(content)) !== null) {
    lastImportEnd = match.index + match[0].length
  }
  
  if (lastImportEnd > 0) {
    const i18nImport = `\nimport { t, locale } from '${prefix}i18n'`
    content = content.slice(0, lastImportEnd) + i18nImport + content.slice(lastImportEnd)
  }
  
  writeFileSync(file, content)
  count++
  console.log(`ADDED import: ${file.split('/').pop()}`)
}

console.log(`\nDone. Added i18n import to ${count} files.`)
console.log(`Now manually replace Chinese strings with t() calls in each file.`)
