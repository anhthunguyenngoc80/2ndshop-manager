import { supabase, unwrap } from '../lib/supabase'
const SELECT = '*, product_group_items(id,product_id,position, products(id,status,sale_price,brand,measurements,product_media(url,position,media_type)))'
export const groupRepository = {
  list: async () => unwrap(await supabase.from('product_groups').select(SELECT).order('created_at', { ascending: false })),
  get: async (id) => unwrap(await supabase.from('product_groups').select(SELECT).eq('id', id).single()),
  listIds: async () => unwrap(await supabase.from('product_groups').select('id, created_at')),
  create: async (g) => unwrap(await supabase.from('product_groups').insert(g).select().single()),
  update: async (id, patch) => unwrap(await supabase.from('product_groups').update(patch).eq('id', id)),
  remove: async (id) => unwrap(await supabase.from('product_groups').delete().eq('id', id)),
  insertItems: async (rows) => rows.length && unwrap(await supabase.from('product_group_items').insert(rows)),
  deleteItems: async (ids) => ids.length && unwrap(await supabase.from('product_group_items').delete().in('id', ids)),
}