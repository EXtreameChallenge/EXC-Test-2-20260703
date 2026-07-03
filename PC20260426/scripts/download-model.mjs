import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const MODEL_DIR = join(__dirname, '..', 'public', 'models', 'Xenova', 'whisper-tiny')

const FILES = [
  ['config.json',                         'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/config.json'],
  ['preprocessor_config.json',            'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/preprocessor_config.json'],
  ['tokenizer.json',                      'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/tokenizer.json'],
  ['merges.txt',                          'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/merges.txt'],
  ['vocab.json',                          'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/vocab.json'],
  ['normalizer.json',                     'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/normalizer.json'],
  ['onnx/encoder_model_quantized.onnx',   'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/onnx/encoder_model_quantized.onnx'],
  ['onnx/decoder_model_merged_quantized.onnx', 'https://hf-mirror.com/Xenova/whisper-tiny/resolve/main/onnx/decoder_model_merged_quantized.onnx'],
]

async function download(url) {
  const resp = await fetch(url)
  if (resp.status >= 400) throw new Error(`HTTP ${resp.status} for ${url}`)
  if (resp.status >= 300 && resp.status < 400) {
    const redirectUrl = resp.headers.get('location')
    if (!redirectUrl) throw new Error(`Redirect without Location`)
    const resolved = new URL(redirectUrl, url).href
    return download(resolved)
  }
  const buffer = await resp.arrayBuffer()
  return Buffer.from(buffer)
}

async function main() {
  mkdirSync(join(MODEL_DIR, 'onnx'), { recursive: true })

  for (const [name, url] of FILES) {
    const dest = join(MODEL_DIR, name)
    if (existsSync(dest)) {
      console.log(`  [${name}] exists (${(await import('fs')).statSync(dest).size} bytes)`)
      continue
    }
    process.stdout.write(`  Downloading ${name}... `)
    try {
      const buf = await download(url)
      writeFileSync(dest, buf)
      console.log(`OK (${buf.length} bytes)`)
    } catch (err) {
      console.log(`FAILED: ${err.message}`)
    }
  }

  console.log('Done!')
}

main()