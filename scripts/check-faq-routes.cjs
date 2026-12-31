const assert = require('assert').strict
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const pages = path.join(root, 'src/pages')
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((out, entry) =>
    out.concat(entry.isDirectory() ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)), [])
}
function route(file) {
  // Mirror existing re-slug/replace-path configuration, including numeric prefixes.
  let name = path.relative(pages, file).split(path.sep).join('/')
  name = name.replace(/\.(jsx?|tsx?|mdx?)$/, '').replace(/\d+-/g, '')
  if (name === 'index') return '/'
  return '/' + name.replace(/\/index$/, '') + '/'
}
const routeFiles = new Set(files(pages).filter(f => /\.(jsx?|tsx?|mdx?)$/.test(f)).map(route))
const faqText = fs.readFileSync(path.join(pages, 'faq/index.md'), 'utf8')
const targets = [...faqText.matchAll(/\]\((\/(?!\/)[^\s)#?]+)\)/g)]
  .map(m => m[1].replace(/\/?$/, '/'))
assert.ok(targets.length > 0, 'FAQ internal links must not be silently skipped')
for (const target of targets) {
  assert.ok(routeFiles.has(target), `Missing FAQ source route: ${target}`)
}
if (process.argv.includes('--built')) {
  for (const target of new Set(['/faq/', ...targets])) {
    const html = path.join(root, 'public', target.slice(1), 'index.html')
    assert.ok(fs.existsSync(html) && fs.statSync(html).isFile() && fs.statSync(html).size > 0,
      `Missing generated HTML: ${target}`)
  }
}
console.log(`PASS: ${new Set(targets).size} FAQ routes (${process.argv.includes('--built') ? 'source and generated HTML' : 'source'})`)
