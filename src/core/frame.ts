import type { AsciiFrame } from './types.ts'

export function frameToText(frame: AsciiFrame): string {
  return frame.rows.join('\n')
}
