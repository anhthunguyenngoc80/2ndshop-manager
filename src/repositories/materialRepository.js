import { supabase, unwrap } from '../lib/supabase'
export const materialRepository = {
  list: async () => unwrap(await supabase.from('materials').select('*').order('purchased_on', { ascending: false }).order('created_at', { ascending: false })),
  create: async (m) => unwrap(await supabase.from('materials').insert(m)),
  update: async (id, m) => unwrap(await supabase.from('materials').update(m).eq('id', id)),
  remove: async (id) => unwrap(await supabase.from('materials').delete().eq('id', id)),
}
