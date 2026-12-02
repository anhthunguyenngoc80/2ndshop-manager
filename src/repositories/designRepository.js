import { supabase, unwrap } from '../lib/supabase'
const BUCKET = 'designs'
const SIGNED_TTL = 6 * 3600 // giây
export const designRepository = {
  list: async () => unwrap(await supabase.from('designs').select('*').order('created_at', { ascending: false })),
  create: async (row) => unwrap(await supabase.from('designs').insert(row).select().single()),
  update: async (id, patch) => unwrap(await supabase.from('designs').update(patch).eq('id', id)),
  remove: async (id) => unwrap(await supabase.from('designs').delete().eq('id', id)),
  async upload(file) {
    const { data } = await supabase.auth.getSession()
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase()
    const path = `${data.session.user.id}/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
    if (error) throw error
    return path
  },
  removeFile: async (path) => unwrap(await supabase.storage.from(BUCKET).remove([path])),
  /** Trả về { storage_path: signedUrl } */
  async signedUrls(paths) {
    if (!paths.length) return {}
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_TTL)
    if (error) throw error
    return Object.fromEntries(data.map((d) => [d.path, d.signedUrl]))
  },
  async downloadUrl(path, name) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120, { download: name })
    if (error) throw error
    return data.signedUrl
  },
}
