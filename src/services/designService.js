import { designRepository as repo } from '../repositories/designRepository'

export const DESIGN_MIME = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
export const DESIGN_ACCEPT = DESIGN_MIME.join(',')
const MAX_BYTES = 20 * 1024 * 1024
const kindOf = (f) => (f.type === 'application/pdf' ? 'pdf' : 'image')
const baseName = (n) => n.replace(/\.[^.]+$/, '')

export const formatSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
export const defaultTitle = (file) => baseName(file.name)
/** Trả về chuỗi lỗi hoặc null nếu hợp lệ. */
export function validateFile(f) {
  if (!DESIGN_MIME.includes(f.type)) return 'Chỉ hỗ trợ ảnh PNG, JPG, WebP, GIF hoặc PDF'
  if (f.size > MAX_BYTES) return 'File quá lớn (tối đa 20MB)'
  return null
}

export const designService = {
  async list() {
    const rows = await repo.list()
    const urls = await repo.signedUrls(rows.map((r) => r.storage_path))
    return rows.map((r) => ({ ...r, url: urls[r.storage_path] }))
  },
  /** items: [{ file, title }] – mỗi file thành một bản vẽ. Trả về số file thành công và danh sách file lỗi. */
  async upload({ items, note, onProgress }) {
    const failed = []
    let created = 0
    for (const [i, { file, title }] of items.entries()) {
      try {
        const bad = validateFile(file)
        if (bad) throw new Error(bad)
        const path = await repo.upload(file)
        try {
          await repo.create({ title: title.trim() || defaultTitle(file), note: note?.trim() || null, storage_path: path, file_type: kindOf(file), file_name: file.name, size_bytes: file.size })
        } catch (e) { await repo.removeFile(path).catch(() => {}); throw e } // không để lại file mồ côi
        created++
      } catch (e) { console.error(e); failed.push({ file, title, reason: e.message }) }
      onProgress?.(i + 1, items.length)
    }
    return { created, failed }
  },
  async update(id, { title, note }) {
    if (!title.trim()) throw new Error('Vui lòng nhập tên bản vẽ')
    return repo.update(id, { title: title.trim(), note: note?.trim() || null })
  },
  async remove(d) { await repo.remove(d.id); await repo.removeFile(d.storage_path).catch(() => {}) },
  downloadUrl: (d) => repo.downloadUrl(d.storage_path, d.file_name),
}
