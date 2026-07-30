const BetterQueue = require('better-queue')
const SQLiteStore = require('better-queue-sqlite')
const path = require('path')
const { app } = require('electron')

// Job queue with SQLite persistence
const jobQueueStorePath = path.join(app.getPath('userData'), 'jobqueue.sqlite')

const jobQueue = new BetterQueue(
  async (task, cb) => {
    // Default handler — tasks are processed by their handler function
    try {
      if (typeof task.handler === 'function') {
        const result = await task.handler(task.data)
        cb(null, result)
      } else {
        cb(new Error('Task handler is not a function'))
      }
    } catch (err) {
      cb(err)
    }
  },
  {
    store: new SQLiteStore({
      path: jobQueueStorePath
    }),
    maxRetries: 3,
    retryDelay: 5000,
    batchSize: 1
  }
)

module.exports = { jobQueue }
