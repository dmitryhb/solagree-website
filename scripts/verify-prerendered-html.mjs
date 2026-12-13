import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = fileURLToPath(new URL('../.output/public', import.meta.url))
const webinar = 'webinar/index.html'

try {
  const files = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /\.html$/i.test(entry.name))
    .map(entry => relative(directory, join(entry.parentPath, entry.name)).split(sep).join('/'))

  if (!files.includes(webinar)) throw new Error(`${webinar} is missing`)

  for (const file of files) {
    // Latin-1 keeps a one-to-one mapping between the raw bytes and string positions.
    const html = readFileSync(join(directory, file), 'latin1')
    const closingTag = /<\/html>/i.exec(html)
    if (!closingTag) throw new Error(`${file} is missing </html>`)

    const tail = html.slice(closingTag.index + closingTag[0].length)
    if (/[^ \t\n\f\r]/.test(tail)) throw new Error(`${file} has non-whitespace bytes after </html>`)
  }
} catch (error) {
  console.error(`Prerendered HTML verification failed: ${error.message}`)
  process.exitCode = 1
}
