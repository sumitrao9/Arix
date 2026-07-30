// src/main/autoLaunch.js
//
// Manage app auto-launch on system startup using auto-launch package.

const AutoLaunch = require('auto-launch')
const path = require('path')
const log = require('electron-log')

let autoLaunchInstance = null

/**
 * Initialize auto-launch manager.
 * @param {Object} app - Electron app object
 * @returns {Object} Auto-launch instance
 */
function initAutoLaunch(app) {
  if (autoLaunchInstance) {
    return autoLaunchInstance
  }

  try {
    const exePath = path.dirname(app.getPath('exe'))
    const appName = app.getName()

    autoLaunchInstance = new AutoLaunch({
      name: appName,
      path: app.getPath('exe'),
      isHidden: true // Start minimized
    })

    log.info('[autoLaunch] Initialized for', appName)
    return autoLaunchInstance
  } catch (err) {
    log.error('[autoLaunch] Init failed:', err)
    return null
  }
}

/**
 * Enable auto-launch on system startup.
 * @param {Object} app - Electron app object
 * @returns {Promise<Object>} Result
 */
async function enableAutoLaunch(app) {
  try {
    const launcher = initAutoLaunch(app)
    if (!launcher) {
      return { ok: false, error: 'Auto-launch not available' }
    }

    const isEnabled = await launcher.isEnabled()
    if (!isEnabled) {
      await launcher.enable()
      log.info('[autoLaunch] Enabled auto-launch')
    }

    return { ok: true, message: 'Auto-launch enabled' }
  } catch (err) {
    log.error('[autoLaunch] Enable failed:', err)
    return { ok: false, error: err.message }
  }
}

/**
 * Disable auto-launch on system startup.
 * @param {Object} app - Electron app object
 * @returns {Promise<Object>} Result
 */
async function disableAutoLaunch(app) {
  try {
    const launcher = initAutoLaunch(app)
    if (!launcher) {
      return { ok: false, error: 'Auto-launch not available' }
    }

    const isEnabled = await launcher.isEnabled()
    if (isEnabled) {
      await launcher.disable()
      log.info('[autoLaunch] Disabled auto-launch')
    }

    return { ok: true, message: 'Auto-launch disabled' }
  } catch (err) {
    log.error('[autoLaunch] Disable failed:', err)
    return { ok: false, error: err.message }
  }
}

/**
 * Check if auto-launch is enabled.
 * @param {Object} app - Electron app object
 * @returns {Promise<boolean>} Enabled status
 */
async function isAutoLaunchEnabled(app) {
  try {
    const launcher = initAutoLaunch(app)
    if (!launcher) {
      return false
    }

    return await launcher.isEnabled()
  } catch (err) {
    log.error('[autoLaunch] Check failed:', err)
    return false
  }
}

/**
 * Toggle auto-launch status.
 * @param {Object} app - Electron app object
 * @returns {Promise<Object>} Result
 */
async function toggleAutoLaunch(app) {
  try {
    const isEnabled = await isAutoLaunchEnabled(app)

    if (isEnabled) {
      return await disableAutoLaunch(app)
    } else {
      return await enableAutoLaunch(app)
    }
  } catch (err) {
    log.error('[autoLaunch] Toggle failed:', err)
    return { ok: false, error: err.message }
  }
}

module.exports = {
  initAutoLaunch,
  enableAutoLaunch,
  disableAutoLaunch,
  isAutoLaunchEnabled,
  toggleAutoLaunch
}
