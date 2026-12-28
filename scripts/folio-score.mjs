/* global document, window */
import { mkdirSync, writeFileSync } from "node:fs"
import { PNG } from "pngjs"
import puppeteer from "puppeteer-core"

const CHROME =
  process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"

const urls = []
let runs = 1
let shots = false
for (let index = 2; index < process.argv.length; index += 1) {
  const arg = process.argv[index]
  if (arg === "--shots") shots = true
  else if (arg === "--runs") {
    runs = Number(process.argv[index + 1])
    index += 1
  } else urls.push(arg)
}

if (urls.length === 0 || !Number.isFinite(runs) || runs < 1) {
  console.error("usage: node scripts/folio-score.mjs <url> [url...] [--runs N] [--shots]")
  process.exit(1)
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: [
    "--ignore-gpu-blocklist",
    "--enable-webgl",
    "--use-angle=default",
    "--window-size=1280,720",
    "--disable-background-timer-throttling",
  ],
  defaultViewport: { width: 1280, height: 720 },
})

const reports = []
for (const url of urls) {
  const samples = []
  for (let run = 0; run < runs; run += 1) {
    samples.push(await measure(url, shots && run === runs - 1))
  }
  reports.push(medianReport(url, samples))
}

await browser.close()
process.stdout.write(`${JSON.stringify(reports, null, 2)}\n`)

async function measure(url, save) {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", (error) => {
    errors.push(String(error))
  })
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })

  const started = Date.now()
  let readyMs = null
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 }).catch((error) => {
    errors.push(String(error))
  })
  await page
    .waitForSelector("canvas", { timeout: 15000 })
    .then(() => {
      readyMs = Date.now() - started
    })
    .catch(() => {})
  await waitForPicture(page)
  const landing = await page.screenshot({ type: "png" })
  const before = await readPage(page)
  await startExperience(page)
  const settled = await waitUntilStable(page)
  const moved = await walk(page, settled)
  const after = await readPage(page)
  await page.close()

  const landingPicture = pictureStats(landing)
  const movedPicture = pictureStats(moved.shot)
  const raw = {
    url,
    readyMs,
    canvasCoverage: before.canvasCoverage,
    consoleErrorCount: errors.length,
    consoleErrors: errors.slice(0, 6),
    metaLength: before.metaLength,
    title: before.title,
    namedStart: before.namedStart || after.namedStart,
    soundControl: before.soundControl || after.soundControl,
    contact: before.contact || after.contact,
    identity: before.identity || after.identity,
    sep: mean(landingPicture.sep, movedPicture.sep),
    pale: mean(landingPicture.pale, movedPicture.pale),
    bands: Math.max(landingPicture.bands, movedPicture.bands),
    pixelDiff: pixelDiff(settled, moved.shot),
    landingSep: landingPicture.sep,
    movedSep: movedPicture.sep,
    landingPale: landingPicture.pale,
    movedPale: movedPicture.pale,
  }
  if (save) saveShots(url, landing, settled, moved.shot)
  return { raw, folio: scoreFolio(raw), parts: parts(raw) }
}

function scoreFolio(raw) {
  return round(Object.values(parts(raw)).reduce((sum, value) => sum + value, 0))
}

function parts(raw) {
  const world = raw.canvasCoverage >= 0.85
  return {
    canvas: world ? 6 : 0,
    separation: world ? round(14 * clamp(raw.sep / 0.16)) : 0,
    road: world ? round(12 * clamp(1 - raw.pale / 0.1)) : 0,
    sound: raw.soundControl ? 12 : 0,
    motion: world ? round(12 * clamp(raw.pixelDiff / 0.12)) : 0,
    hues: world ? round(10 * clamp(raw.bands / 4)) : 0,
    start: raw.namedStart ? 6 : 0,
    contact: raw.contact ? 8 : 0,
    identity: raw.identity ? 6 : 0,
    meta: round(6 * clamp(raw.metaLength / 40)),
    console: raw.consoleErrorCount === 0 ? 8 : raw.consoleErrorCount === 1 ? 3 : 0,
  }
}

async function waitForPicture(page) {
  const canvas = await page.$("canvas")
  if (!canvas) {
    await sleep(800)
    return
  }
  let previous = 0
  const started = Date.now()
  while (Date.now() - started < 28000) {
    const shot = await page.screenshot({ type: "png" })
    const std = lumaStd(shot)
    const elapsed = Date.now() - started
    if (std >= 0.095 && Math.abs(std - previous) < 0.02 && elapsed > 3500) return
    previous = std
    await sleep(900)
  }
}

async function waitUntilStable(page) {
  let previous = await page.screenshot({ type: "png" })
  let calm = 0
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await sleep(600)
    const shot = await page.screenshot({ type: "png" })
    const diff = pixelDiff(previous, shot)
    previous = shot
    calm = diff < 0.045 ? calm + 1 : 0
    if (calm >= 2) return shot
  }
  return previous
}

async function startExperience(page) {
  const clicked = await page.evaluate(() => {
    const button = [...document.querySelectorAll("button")].find((candidate) =>
      /click to start/i.test(candidate.innerText || ""),
    )
    if (!button) return false
    button.click()
    return true
  })
  if (clicked) return
  const viewport = page.viewport()
  const width = viewport?.width ?? 1280
  const height = viewport?.height ?? 720
  await page.mouse.click(width * 0.4, height * 0.48)
  await page.mouse.click(width * 0.5, height * 0.5)
}

async function walk(page, settled) {
  let best = { shot: settled, diff: 0 }
  for (const key of ["KeyW", "ArrowUp"]) {
    await page.keyboard.down(key)
    await sleep(1100)
    const shot = await page.screenshot({ type: "png" })
    await page.keyboard.up(key)
    const diff = pixelDiff(settled, shot)
    if (diff >= best.diff) best = { shot, diff }
    await sleep(200)
  }
  return best
}

async function readPage(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas")
    const rect = canvas?.getBoundingClientRect()
    const viewArea = window.innerWidth * window.innerHeight
    const canvasArea = rect ? Math.max(0, rect.width) * Math.max(0, rect.height) : 0
    const controls = [...document.querySelectorAll("button, a")]
    const labels = controls.map(
      (element) => `${element.getAttribute("aria-label") || ""} ${element.textContent || ""}`,
    )
    const blob = `${document.body?.innerText || ""}\n${labels.join("\n")}`
    return {
      canvasCoverage: viewArea > 0 ? canvasArea / viewArea : 0,
      metaLength: document.querySelector('meta[name="description"]')?.content?.trim().length ?? 0,
      title: document.title,
      namedStart: /click to start/i.test(blob),
      soundControl: /sound|audio|mute|music/i.test(blob),
      contact: controls.some((element) =>
        /mailto:|github\.com|linkedin\.com/i.test(element.getAttribute("href") || ""),
      ),
      identity: document.title.trim().length > 3,
    }
  })
}

function pictureStats(buffer) {
  const png = PNG.sync.read(buffer)
  const { width, height, data } = png
  let inner = 0
  let innerCount = 0
  let outer = 0
  let outerCount = 0
  let pale = 0
  let paleCount = 0
  const hues = new Array(12).fill(0)
  let saturated = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const red = data[offset] / 255
      const green = data[offset + 1] / 255
      const blue = data[offset + 2] / 255
      const luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue
      const max = Math.max(red, green, blue)
      const min = Math.min(red, green, blue)
      const sat = max === 0 ? 0 : (max - min) / max
      const edge = x < width * 0.1 || x > width * 0.9 || y < height * 0.1 || y > height * 0.9
      const mid = x > width * 0.35 && x < width * 0.65 && y > height * 0.3 && y < height * 0.72
      if (edge) {
        outer += luma
        outerCount += 1
      }
      if (mid) {
        inner += luma
        innerCount += 1
      }
      if (y > height * 0.62) {
        paleCount += 1
        if (sat < 0.12 && luma > 0.25) pale += 1
      }
      if (sat > 0.18 && luma > 0.05) {
        saturated += 1
        let hue = 0
        const span = max - min
        if (max === red) hue = ((green - blue) / span) % 6
        else if (max === green) hue = (blue - red) / span + 2
        else hue = (red - green) / span + 4
        if (hue < 0) hue += 6
        hues[Math.min(11, Math.floor(hue * 2))] += 1
      }
    }
  }
  const count = width * height
  return {
    sep: inner / innerCount - outer / outerCount,
    pale: paleCount === 0 ? 0 : pale / paleCount,
    bands: hues.filter((bucket) => bucket / count > 0.02).length,
    saturated,
  }
}

function lumaStd(buffer) {
  const png = PNG.sync.read(buffer)
  const { width, height, data } = png
  let sum = 0
  let sumSq = 0
  let seen = 0
  const count = width * height
  for (let index = 0; index < count; index += 12) {
    const offset = index * 4
    const luma =
      0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2]
    const y = luma / 255
    sum += y
    sumSq += y * y
    seen += 1
  }
  const meanLuma = sum / seen
  return Math.sqrt(Math.max(0, sumSq / seen - meanLuma * meanLuma))
}

function pixelDiff(left, right) {
  const a = PNG.sync.read(left)
  const b = PNG.sync.read(right)
  const count = Math.min(a.width * a.height, b.width * b.height)
  let changed = 0
  let seen = 0
  for (let index = 0; index < count; index += 16) {
    const offset = index * 4
    const ay = 0.2126 * a.data[offset] + 0.7152 * a.data[offset + 1] + 0.0722 * a.data[offset + 2]
    const by = 0.2126 * b.data[offset] + 0.7152 * b.data[offset + 1] + 0.0722 * b.data[offset + 2]
    if (Math.abs(ay - by) > 8) changed += 1
    seen += 1
  }
  return seen === 0 ? 0 : changed / seen
}

function medianReport(url, samples) {
  const folios = samples.map((sample) => sample.folio).sort((a, b) => a - b)
  const mid = samples[Math.floor((samples.length - 1) / 2)]
  const chosen = samples.find((sample) => sample.folio === folios[Math.floor(folios.length / 2)]) ?? mid
  return { ...chosen, url, runs: samples.length, folios }
}

function saveShots(url, landing, settled, moved) {
  const slug = url.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60)
  const dir = `.audit/quality/shots/${slug}`
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${dir}/landing.png`, landing)
  writeFileSync(`${dir}/settled.png`, settled)
  writeFileSync(`${dir}/moved.png`, moved)
}

function mean(left, right) {
  return (left + right) / 2
}

function clamp(value) {
  return Math.min(1, Math.max(0, value))
}

function round(value) {
  return Math.round(value * 10) / 10
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
