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

const vueFiles = [
  ...findVueFiles(join(SRC, 'views')),
  ...findVueFiles(join(SRC, 'components')),
]

let fixed = 0
for (const file of vueFiles) {
  let content = readFileSync(file, 'utf-8')
  const original = content

  const relParts = file.replace(SRC + '/', '').split('/')
  const depth = relParts.length - 1
  const prefix = '../'.repeat(depth)

  // Remove ALL occurrences of bad import lines entirely
  // Pattern: "import { t, locale } from 'i18n'" possibly stuck to next line
  content = content.replace(/import \{ t, locale \} from 'i18n'[\n]?/g, '')

  // Now check if we still have a correct import
  const hasCorrectImport = content.includes(`from '${prefix}i18n'`)

  if (!hasCorrectImport) {
    // Add correct import after last import statement
    const lines = content.split('\n')
    let lastImportIdx = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('import ')) lastImportIdx = i
    }
    if (lastImportIdx >= 0) {
      lines.splice(lastImportIdx + 1, 0, `import { t, locale } from '${prefix}i18n'`)
      content = lines.join('\n')
    }
  }

  // Remove duplicate blank lines
  content = content.replace(/\n{3,}/g, '\n\n')

  if (content !== original) {
    writeFileSync(file, content)
    fixed++
    console.log(`FIXED: ${file.split('/').pop()}`)
  }
}

console.log(`\nFixed ${fixed} files`)
