import fs from 'node:fs'
import path from 'node:path'

// One local editor write is not a reason to refresh the active React app.
// Manual source edits must still trigger Vite HMR.
export function createPortfolioDiskSync(dataPath) {
  const target = path.resolve(dataPath)
  let internalWrite = null
  return {
    write(data) {
      const content = `export const DEFAULT_PORTFOLIO_DATA = ${JSON.stringify(data, null, 2)};\n`
      if (fs.existsSync(target) && fs.readFileSync(target, 'utf-8') === content) return false
      internalWrite = content
      fs.writeFileSync(target, content, 'utf-8')
      return true
    },
    shouldIgnoreHotUpdate(file) {
      if (path.resolve(file) !== target || internalWrite === null) return false
      const expected = internalWrite
      internalWrite = null
      return fs.existsSync(target) && fs.readFileSync(target, 'utf-8') === expected
    },
  }
}
