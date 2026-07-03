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
  let changed = false

  // Fix wrong import path: "from 'i18n'" -> correct relative path
  const relParts = file.replace(SRC + '/', '').split('/')
  const depth = relParts.length - 1
  const prefix = '../'.repeat(depth)
  const correctPath = `${prefix}i18n`

  // Fix: missing newline before import
  if (content.includes("from 'i18n'")) {
    content = content.replace("from 'i18n'", `from '${correctPath}'`)
    changed = true
  }

  // Fix: import stuck on same line as previous statement
  // Pattern: "...;import { t, locale } from..." -> "...;\nimport { t, locale } from..."
  const badPattern = /;(import \{ t, locale \})/
  if (badPattern.test(content)) {
    content = content.replace(badPattern, ';\n$1')
    changed = true
  }

  if (changed) {
    writeFileSync(file, content)
    fixed++
    console.log(`FIXED: ${file.split('/').pop()}`)
  }
}

console.log(`\nFixed ${fixed} files`)
