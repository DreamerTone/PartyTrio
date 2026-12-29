import { cpSync, writeFileSync } from 'node:fs'
// Preserve older hashed chunks for clients still on a previous index.
cpSync('dist', '..', { recursive: true })
writeFileSync('../.nojekyll', '')
