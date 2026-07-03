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

  // Remove lines with "from 'i18n'" but NOT "from '../i18n'" or "from '../../i18n'"
  // Split into lines, filter out bad ones
  const lines = content.split('\n')
  const filtered = lines.filter(line => {
    // Skip lines that import from bare 'i18n' (no relative path prefix)
    if (line.includes("from 'i18n'") && !line.includes("from '../i18n'") && !line.includes("from '../../i18n'")) {
      return false
    }
    return true
  })

  content = filtered.join('\n')

  // Clean up double blank lines
  content = content.replace(/\n{3,}/g, '\n\n')

  if (content !== original) {
    writeFileSync(file, content)
    fixed++
    console.log(`FIXED: ${file.split('/').pop()}`)
  }
}

console.log(`\nFixed ${fixed} files`)
