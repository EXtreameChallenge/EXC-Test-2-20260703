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

  const relParts = file.replace(SRC + '/', '').split('/')
  const depth = relParts.length - 1
  const prefix = '../'.repeat(depth)
  const correctPath = `${prefix}i18n`

  // Fix 1: wrong path "from 'i18n'" -> correct relative path
  const wrongPathRe = /from 'i18n'/g
  if (wrongPathRe.test(content)) {
    content = content.replace(/from 'i18n'/g, `from '${correctPath}'`)
    changed = true
  }

  // Fix 2: import stuck on same line as next statement
  // Pattern: "...from '../i18n'const ..." or "...from '../i18n'import ..."
  const stuckPattern = /(from '\.\.\/i18n')([a-zA-Z])/g
  if (stuckPattern.test(content)) {
    content = content.replace(/(from '\.\.\/i18n')([a-zA-Z])/g, `$1\n$2`)
    changed = true
  }

  // Fix 3: double blank lines before import
  content = content.replace(/\n\n\nimport \{ t, locale \}/g, '\nimport { t, locale }')

  if (changed) {
    writeFileSync(file, content)
    fixed++
    console.log(`FIXED: ${file.split('/').pop()}`)
  }
}

console.log(`\nFixed ${fixed} files`)
