// Run with playwright-core installed and CHROMIUM_PATH set to Chromium.
// Capture the actual homepage canvas once so link previews don't need JS.
const { chromium } = require('playwright-core')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const root = path.resolve(__dirname, '..')

async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' })
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href)
    await page.waitForFunction(() => document.querySelector('#portrait').getContext('2d').getImageData(500,470,1,1).data[3] > 0)
    await page.evaluate(() => {
      const portrait = document.querySelector('#portrait')
      const logo = document.querySelector('.brand svg')
      const title = document.querySelector('h1')
      const role = document.createElement('p')
      role.textContent = 'Computer Vision Engineer'
      const domain = document.createElement('div')
      domain.textContent = 'valendrew.dev'
      document.body.replaceChildren(logo, title, role, domain, portrait)
    })
    await page.addStyleTag({ content: `
      body { width:1200px; max-width:none; height:630px; position:relative; overflow:hidden }
      body>* { position:absolute; left:65px; margin:0 }
      svg { top:67px; width:86px; height:auto }
      body h1 { top:231px; font:630 82px/1.1 Man; letter-spacing:-.056em; white-space:nowrap }
      h1 em { font-style:normal; font-weight:430; letter-spacing:-.052em }
      body p { top:344px; font:400 40px/1.2 Plex; color:#385561; letter-spacing:-.025em }
      body div { bottom:68px; font:500 27px/1.2 Plex; color:#525b58 }
      #portrait { left:auto; right:52px; top:86px; width:486px; height:auto; border-radius:4px; mix-blend-mode:multiply }
    ` })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path: path.join(root, 'assets/portfolio-preview.png')})
  } finally { await browser.close() }
}
render().catch(error => { console.error(error); process.exitCode = 1 })
