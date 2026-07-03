import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'

const SRC = 'C:/Users/Challenge/.trae-cn/worktrees/XClaw20260429/feat-android-voice-to-text-ranking-XKVl1S/PC20260426/src'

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

const SKIP = new Set(['DashboardLayout.vue', 'CommandPalette.vue', 'ExportDialog.vue', 'StatusBadge.vue', 'DashboardEnhanced.vue', 'Login.vue'])

const vueFiles = [
  ...findVueFiles(join(SRC, 'views')),
  ...findVueFiles(join(SRC, 'components')),
].filter(f => !SKIP.has(f.split('/').pop()))

let fixed = 0
for (const file of vueFiles) {
  let content = readFileSync(file, 'utf-8')
  const original = content

  const relParts = file.replace(SRC + '/', '').split('/')
  const depth = relParts.length - 1
  const prefix = '../'.repeat(depth)
  const correctImport = `import { t, locale } from '${prefix}i18n'`

  // Step 1: Remove ALL lines containing "from 'i18n'" (with or without relative path)
  // but NOT lines with the correct relative path
  const lines = content.split('\n')
  const cleaned = []
  let hasCorrectImport = false
  let addedCorrect = false

  for (const line of lines) {
    // Check if this is an i18n import
    if (line.includes("import { t, locale }") && line.includes("i18n'")) {
      if (line.includes(correctImport)) {
        // This is the correct import - keep it
        if (!hasCorrectImport) {
          hasCorrectImport = true
          cleaned.push(line)
        }
        // Skip duplicate correct imports
      }
      // Skip all wrong imports (from 'i18n', from '../../i18n' etc.)
      continue
    }
    cleaned.push(line)
  }

  // Step 2: If no correct import, add one after the last import statement
  if (!hasCorrectImport) {
    let lastImportIdx = -1
    for (let i = 0; i < cleaned.length; i++) {
      if (cleaned[i].trim().startsWith('import ')) lastImportIdx = i
    }
    if (lastImportIdx >= 0) {
      cleaned.splice(lastImportIdx + 1, 0, correctImport)
      addedCorrect = true
    }
  }

  // Step 3: Clean up double blank lines
  content = cleaned.join('\n').replace(/\n{3,}/g, '\n\n')

  if (content !== original) {
    writeFileSync(file, content)
    fixed++
    console.log(`FIXED: ${file.split('/').pop()} (correct import: ${hasCorrectImport || addedCorrect})`)
  }
}

console.log(`\nFixed ${fixed} files`)
