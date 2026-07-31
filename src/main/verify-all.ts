import { db } from './db/client'
import { leads, workspaces, emailAccounts, jobQueue } from './db/schema'
import * as fs from 'fs'
import * as path from 'path'

async function runVerification() {
  console.log('==================================================')
  console.log('         ARIX SYSTEM INTEGRITY VERIFICATION       ')
  console.log('==================================================\n')

  let errors = 0
  let warnings = 0

  // 1. Environment & Dependencies Checks
  console.log('Checking Environment & Packages...')
  try {
    const pkgPath = path.join(__dirname, '../../package.json')
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
      console.log(`  ✓ package.json found. App Name: "${pkg.name}", Version: "${pkg.version}"`)
      if (pkg.dependencies['@heroicons/react']) {
        console.log('  ✓ @heroicons/react dependency: present')
      } else {
        console.log('  ⚠️ @heroicons/react dependency: missing in package.json!')
        warnings++
      }
      if (pkg.dependencies['chart.js']) {
        console.log('  ✓ chart.js dependency: present')
      } else {
        console.log('  ⚠️ chart.js dependency: missing in package.json!')
        warnings++
      }
    } else {
      console.log('  ⚠️ package.json not found in expected location!')
      warnings++
    }
  } catch (e: any) {
    console.log(`  ❌ Failed checking package files: ${e.message}`)
    errors++
  }

  // 2. Database Connectivity and Schema Verification
  console.log('\nVerifying Local SQLite Database & Schema...')
  try {
    // Check Leads Table
    const leadsData = await db.select().from(leads).limit(1)
    console.log('  ✓ leads table: accessible')

    // Check Workspaces Table
    const workspaceData = await db.select().from(workspaces).limit(1)
    console.log('  ✓ workspaces table: accessible')

    // Check Email Accounts Table
    const accountsData = await db.select().from(emailAccounts).limit(1)
    console.log('  ✓ emailAccounts table: accessible')

    // Check Job Queue Table
    const jobsData = await db.select().from(jobQueue).limit(1)
    console.log('  ✓ jobQueue table: accessible')

    // Fetch stats
    const allLeads = await db.select().from(leads)
    const allWorkspaces = await db.select().from(workspaces)
    const allAccounts = await db.select().from(emailAccounts)
    const allJobs = await db.select().from(jobQueue)

    console.log(`\nDatabase Statistics:`)
    console.log(`  • Total Leads: ${allLeads.length}`)
    console.log(`  • Saved Workspaces: ${allWorkspaces.length}`)
    console.log(`  • Registered Email Inbox Accounts: ${allAccounts.length}`)
    console.log(`  • Total Queue Jobs: ${allJobs.length}`)

  } catch (e: any) {
    console.log(`  ❌ Database verification failed: ${e.message}`)
    errors++
  }

  // 3. Front-end Source Build Configurations Check
  console.log('\nChecking Build Configuration Files...')
  const filesToCheck = [
    'electron.vite.config.ts',
    'tsconfig.json',
    'tsconfig.node.json',
    'tsconfig.web.json',
    'eslint.config.mjs'
  ]

  for (const file of filesToCheck) {
    const fPath = path.join(__dirname, '../../', file)
    if (fs.existsSync(fPath)) {
      console.log(`  ✓ ${file}: present`)
    } else {
      console.log(`  ⚠️ ${file}: missing!`)
      warnings++
    }
  }

  console.log('\n==================================================')
  if (errors === 0) {
    console.log(`  VERIFICATION PASSED SUCCESSFULY (${warnings} Warning(s))`)
  } else {
    console.log(`  VERIFICATION FAILED with ${errors} Error(s) and ${warnings} Warning(s)`)
  }
  console.log('==================================================')
  
  process.exit(errors === 0 ? 0 : 1)
}

runVerification()
