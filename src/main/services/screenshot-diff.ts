import * as fs from 'fs'
import { app, nativeImage } from 'electron'
import * as path from 'path'
import { randomUUID } from 'crypto'

export interface DiffPixel {
  x: number
  y: number
  r1: number
  g1: number
  b1: number
  a1: number
  r2: number
  g2: number
  b2: number
  a2: number
  distance: number
}

export interface DiffResult {
  diffPercentage: number
  changedPixels: number
  totalPixels: number
  outputPath?: string
  width: number
  height: number
  pixels: DiffPixel[]
}

function createPngRaw(width: number, height: number, rgbaBuffer: Buffer): Buffer {
  const zlib = require('zlib')
  const raw = Buffer.alloc(width * height * 4 + height)
  let j = 0
  for (let y = 0; y < height; y++) {
    raw[j] = 0
    j++
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4
      raw[j++] = rgbaBuffer[srcIdx]
      raw[j++] = rgbaBuffer[srcIdx + 1]
      raw[j++] = rgbaBuffer[srcIdx + 2]
      raw[j++] = rgbaBuffer[srcIdx + 3]
    }
  }
  const compressed = zlib.deflateRawSync(raw)
  const chunks: Buffer[] = []
  chunks.push(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8
  ihdrData[9] = 6
  ihdrData[10] = 0
  ihdrData[11] = 0
  ihdrData[12] = 0
  chunks.push(Buffer.from([0, 0, 0, 13]))
  chunks.push(Buffer.from('IHDR'))
  chunks.push(ihdrData)
  const ihdrCrc = zlib.crc32(Buffer.concat([Buffer.from('IHDR'), ihdrData]))
  chunks.push(Buffer.from([0, 0, 0, 0]))
  chunks.push(compressed)
  const idatCrc = zlib.crc32(compressed)
  chunks.push(Buffer.from([0, 0, 0, 13]))
  chunks.push(Buffer.from('IDAT'))
  chunks.push(compressed)
  chunks.push(Buffer.from([0, 0, 0, 0]))
  chunks.push(Buffer.from('IEND'))
  chunks.push(Buffer.from([0, 0, 0, 0]))

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    createChunk('IHDR', ihdrData),
    createChunk('IDAT', compressed),
    createChunk('IEND', Buffer.alloc(0))
  ])
}

export class ScreenshotDiffTool {
  private assetsDir: string

  constructor() {
    this.assetsDir = path.join(app.getPath('userData'), 'assets')
  }

  private loadImageBuffer(filepath: string): { data: Buffer; width: number; height: number } {
    const img = nativeImage.createFromBuffer(fs.readFileSync(filepath))
    if (img.isEmpty()) {
      throw new Error(`Could not load image: ${filepath}`)
    }
    const size = img.getSize()
    return { data: img.toBitmap(), width: size.width, height: size.height }
  }

  async compareScreenshots(
    imagePathA: string,
    imagePathB: string,
    outputPath?: string
  ): Promise<DiffResult> {
    if (!fs.existsSync(imagePathA)) {
      throw new Error(`Image not found: ${imagePathA}`)
    }
    if (!fs.existsSync(imagePathB)) {
      throw new Error(`Image not found: ${imagePathB}`)
    }

    const imgA = this.loadImageBuffer(imagePathA)
    const imgB = this.loadImageBuffer(imagePathB)

    const width = Math.min(imgA.width, imgB.width)
    const height = Math.min(imgA.height, imgB.height)

    const dataA = imgA.data
    const dataB = imgB.data

    let changedPixels = 0
    const diffPixels: DiffPixel[] = []
    const diffImageData = Buffer.alloc(width * height * 4, 0)

    const threshold = 32

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (width * y + x) * 4
        const r1 = dataA[idx],
          g1 = dataA[idx + 1],
          b1 = dataA[idx + 2],
          a1 = dataA[idx + 3]
        const r2 = dataB[idx],
          g2 = dataB[idx + 1],
          b2 = dataB[idx + 2],
          a2 = dataB[idx + 3]

        const distance = Math.sqrt(
          Math.pow(r1 - r2, 2) + Math.pow(g1 - g2, 2) + Math.pow(b1 - b2, 2)
        )

        if (distance > threshold) {
          changedPixels++
          if (diffPixels.length < 100) {
            diffPixels.push({ x, y, r1, g1, b1, a1, r2, g2, b2, a2, distance })
          }

          diffImageData[idx] = 255
          diffImageData[idx + 1] = 0
          diffImageData[idx + 2] = 0
          diffImageData[idx + 3] = 255
        }
      }
    }

    const totalPixels = width * height
    const diffPercentage = totalPixels > 0 ? (changedPixels / totalPixels) * 100 : 0

    let resultPath: string | undefined

    if (!fs.existsSync(this.assetsDir)) {
      fs.mkdirSync(this.assetsDir, { recursive: true })
    }
    resultPath = outputPath || path.join(this.assetsDir, `diff-${Date.now()}.png`)

    const pngBuffer = createPngFromRgba(diffImageData, width, height)
    fs.writeFileSync(resultPath, pngBuffer)

    return {
      diffPercentage: Math.round(diffPercentage * 100) / 100,
      changedPixels,
      totalPixels,
      outputPath: resultPath,
      width,
      height,
      pixels: diffPixels
    }
  }

  async compareWithHistory(currentPath: string, leadId: string): Promise<DiffResult[]> {
    const historyDir = path.join(this.assetsDir, 'history', leadId)
    if (!fs.existsSync(historyDir)) return []

    const files = fs
      .readdirSync(historyDir)
      .filter((f) => f.endsWith('.png'))
      .sort()
      .reverse()

    const results: DiffResult[] = []
    const historyFiles = files.slice(0, 5)

    for (const file of historyFiles) {
      const historyPath = path.join(historyDir, file)
      try {
        const result = await this.compareScreenshots(currentPath, historyPath)
        results.push(result)
      } catch (e: any) {
        console.error(`Failed to compare with ${file}:`, e.message)
      }
    }

    return results
  }

  async saveScreenshotToHistory(webContents: any, leadId?: string): Promise<string> {
    const image = await webContents.capturePage()
    const buffer = image.toPNG()

    const historyDir = leadId
      ? path.join(this.assetsDir, 'history', leadId)
      : path.join(this.assetsDir, 'history', 'default')

    if (!fs.existsSync(historyDir)) {
      fs.mkdirSync(historyDir, { recursive: true })
    }

    const filename = `screenshot-${Date.now()}.png`
    const filePath = path.join(historyDir, filename)
    fs.writeFileSync(filePath, buffer)
    return filePath
  }

  async getHistory(
    leadId?: string
  ): Promise<Array<{ name: string; path: string; timestamp: number }>> {
    const historyDir = leadId
      ? path.join(this.assetsDir, 'history', leadId)
      : path.join(this.assetsDir, 'history', 'default')

    if (!fs.existsSync(historyDir)) return []

    return fs
      .readdirSync(historyDir)
      .filter((f) => f.endsWith('.png'))
      .map((file) => {
        const filePath = path.join(historyDir, file)
        const stats = fs.statSync(filePath)
        return {
          name: file,
          path: `file://${filePath}`,
          timestamp: stats.mtimeMs
        }
      })
      .sort((a, b) => b.timestamp - a.timestamp)
  }
}

function createPngFromRgba(rgba: Buffer, width: number, height: number): Buffer {
  const zlib = require('zlib')

  const raw = Buffer.alloc(width * height * 4 + height)
  let j = 0
  for (let y = 0; y < height; y++) {
    raw[j++] = 0
    for (let x = 0; x < width * 4; x++) {
      raw[j++] = rgba[(y * width + Math.floor(x / 4)) * 4 + (x % 4)]
    }
  }

  const compressed = zlib.deflateRawSync(raw)

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    createChunk('IHDR', ihdr),
    createChunk('IDAT', compressed),
    createChunk('IEND', Buffer.alloc(0))
  ])
}

function createChunk(type: string, data: Buffer): Buffer {
  const zlib = require('zlib')
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(zlib.crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

export const screenshotDiffTool = new ScreenshotDiffTool()
