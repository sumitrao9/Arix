import { Worker } from 'worker_threads'
import { findDuplicateGroups, SIMILARITY_THRESHOLD } from './dedupe'

interface DuplicateGroup {
  leadIds: string[]
  similarity: number
  matchType: string
}

export class DedupeWorkerPool {
  private workerPath: string

  constructor() {
    this.workerPath = require('path').join(__dirname, 'dedupe.worker.ts')
  }

  async findDuplicateGroups(
    leads: Array<{
      id: string
      businessName: string
      website?: string | null
      email?: string | null
    }>,
    threshold = SIMILARITY_THRESHOLD
  ): Promise<DuplicateGroup[]> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(this.workerPath, {
        workerData: { leads, threshold }
      })

      worker.on('message', (msg: any) => {
        worker.terminate()
        if (msg.ok) {
          resolve(msg.result as DuplicateGroup[])
        } else {
          reject(new Error(msg.error || 'Dedupe worker failed'))
        }
      })

      worker.on('error', (err) => {
        worker.terminate()
        reject(err)
      })

      worker.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`Dedupe worker stopped with exit code ${code}`))
        }
      })
    })
  }
}
