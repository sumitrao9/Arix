import { EmailService } from '../services/email'

async function runEmailTest() {
  console.log('--- Starting Email Integration Test ---')

  const testAccount = {
    email: 'test@example.com',
    provider: 'gmail',
    authType: 'app_password',
    credentials: 'some-encrypted-string-base64'
  }

  try {
    console.log('[Test] Attempting to initialize SMTP transporter...')
    EmailService.createTransporter(testAccount)
    console.error(
      '[Test] Failure: Transporter succeeded but should have failed due to safeStorage unavailability in CLI environment.'
    )
    process.exit(1)
  } catch (err: any) {
    if (err.message.includes('safeStorage') || err.message.includes('OS-level')) {
      console.log(
        `[Test] Success: Correctly threw security error due to safeStorage absence: ${err.message}`
      )
    } else {
      console.error('[Test] Failure: Unexpected error message:', err)
      process.exit(1)
    }
  }

  console.log('--- Email Integration Test Passed ---')
  process.exit(0)
}

runEmailTest().catch((err) => {
  console.error('Email test crashed:', err)
  process.exit(1)
})
