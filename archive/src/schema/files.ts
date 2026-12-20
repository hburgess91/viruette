// Uploaded files are judged by their bytes, never by their names.
import { createHash } from 'crypto'
import type { CollectionBeforeChangeHook } from 'payload'

const SNIFF: [string, (b: Buffer) => boolean][] = [
  ['image/png', (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/webp', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
  ['image/gif', (b) => ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1'))],
  ['audio/wav', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WAVE'],
  ['audio/flac', (b) => b.subarray(0, 4).toString('latin1') === 'fLaC'],
  ['audio/mpeg', (b) => b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)],
  ['audio/aiff', (b) => b.subarray(0, 4).toString('latin1') === 'FORM' && b.subarray(8, 12).toString('latin1') === 'AIFF'],
  ['video/mp4', (b) => b.subarray(4, 8).toString('latin1') === 'ftyp'],
  ['application/pdf', (b) => b.subarray(0, 5).toString('latin1') === '%PDF-'],
  ['text/vtt', (b) => b.subarray(0, 6).toString('latin1') === 'WEBVTT'],
]
export const sniff = (b: Buffer): string | null => SNIFF.find(([, test]) => test(b))?.[0] ?? null
export const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex')

const LIMIT = 2 * 1024 * 1024 * 1024 // 2 GB per master

/** Checksum, size and real type for every upload; refuse a file that is not what it claims; flag duplicates. */
export const fileIntake = (collection: string): CollectionBeforeChangeHook => async ({ data, req, originalDoc }) => {
  const file = req.file
  if (!file?.data) return data
  const size = file.data.length
  if (size > LIMIT) throw new Error('File is larger than the 2 GB intake limit.')
  const real = sniff(file.data)
  if (!real) throw new Error('Unrecognised file contents. Accepted: PNG, JPEG, WebP, GIF, WAV, FLAC, AIFF, MP3, MP4, PDF, WebVTT.')
  const claimed = (file.mimetype || '').replace('audio/x-wav', 'audio/wav').replace('audio/mp3', 'audio/mpeg').replace('audio/x-flac', 'audio/flac').replace('audio/x-aiff', 'audio/aiff')
  if (claimed && claimed !== real && !(real === 'video/mp4' && claimed === 'audio/mp4'))
    throw new Error(`This file says it is ${claimed} but its contents are ${real}. Nothing was stored.`)
  data.sha256 = sha256(file.data)
  data.byteCount = size
  data.sniffedMime = real
  data.fileRevision = (originalDoc?.fileRevision ?? 0) + (originalDoc?.sha256 === data.sha256 ? 0 : 1)
  const same = await req.payload.find({ collection: collection as never, where: { sha256: { equals: data.sha256 } }, limit: 2, depth: 0, req })
  const other = same.docs.find((d) => (d as { id: unknown }).id !== originalDoc?.id) as { uid?: string } | undefined
  if (other && !data.allowDuplicate) throw new Error(`These exact bytes are already stored as ${other.uid}. Tick "Allow duplicate" to keep a second copy.`)
  data.duplicateOf = other?.uid ?? null
  return data
}
