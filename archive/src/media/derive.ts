// Private derivation of listening and display copies. Originals are never modified.
import { execFileSync } from 'child_process'
import fs from 'fs'

const ff = (args: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'] })

/** MP3 at about 192 kb/s with every tag and embedded picture removed. */
export function streamCopy(master: string, out: string) {
  ff(['-i', master, '-vn', '-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_id3v1', '0', '-write_xing', '1', out])
}
/** JPEG no larger than `max` on its long side, with EXIF, location and device data removed. */
export function displayCopy(master: string, out: string, max = 1600) {
  ff(['-i', master, '-map_metadata', '-1', '-vf', `scale='min(${max},iw)':'min(${max},ih)':force_original_aspect_ratio=decrease`, '-frames:v', '1', '-q:v', '3', out])
}
export function durationOf(file: string): number {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()
  return Math.round(parseFloat(out) * 100) / 100
}
/** Waveform outline: `n` values from 0 to 100. */
export function peaksOf(file: string, n = 200): number[] {
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 })
  const samples = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 2))
  const size = Math.max(1, Math.floor(samples.length / n)), out: number[] = []
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * size; j < Math.min(samples.length, (i + 1) * size); j++) m = Math.max(m, Math.abs(samples[j])); out.push(Math.round((m / 32768) * 100)) }
  return out
}
/** Synthetic test material. Not music by anyone. */
export function testTone(out: string, base: number, seconds: number, step = 4) {
  const e = `0.3*sin(2*PI*t*${base}*pow(2\\,floor(mod(t*2\\,4))*${step}/12))*exp(-3*mod(t*2\\,1))`
  ff(['-f', 'lavfi', '-i', `aevalsrc=${e}:d=${seconds}:s=44100`, '-c:a', 'pcm_s16le', out])
}
export function testCard(out: string, pattern: string, size = '1200x800') {
  ff(['-f', 'lavfi', '-i', `${pattern}=size=${size}:rate=1`, '-frames:v', '1', out])
}
export const exists = (f: string) => fs.existsSync(f)
