import { supabase, unwrap } from '../lib/supabase'
const SELECT = '*, outfit_images(id,url,storage_path,position), outfit_items(id,outfit_id,product_id,position,after_note, outfit_item_images(id,url,storage_path,position), products(id,name,sale_price,status,product_media(url,position,media_type)))'
export const outfitRepository = {
  list: async () => unwrap(await supabase.from('outfits').select(SELECT).order('created_at', { ascending: false })),
  listIds: async () => unwrap(await supabase.from('outfits').select('id, created_at')),
  get: async (id) => unwrap(await supabase.from('outfits').select(SELECT).eq('id', id).single()),
  create: async (o) => unwrap(await supabase.from('outfits').insert(o).select().single()),
  update: async (id, patch) => unwrap(await supabase.from('outfits').update(patch).eq('id', id)),
  remove: async (id) => unwrap(await supabase.from('outfits').delete().eq('id', id)),
  insertItems: async (rows) => rows.length && unwrap(await supabase.from('outfit_items').insert(rows)),
  deleteItems: async (ids) => ids.length && unwrap(await supabase.from('outfit_items').delete().in('id', ids)),
  updateItem: async (id, patch) => unwrap(await supabase.from('outfit_items').update(patch).eq('id', id)),
  insertItemImages: async (rows) => rows.length && unwrap(await supabase.from('outfit_item_images').insert(rows)),
  deleteItemImages: async (ids) => ids.length && unwrap(await supabase.from('outfit_item_images').delete().in('id', ids)),
  insertImages: async (rows) => rows.length && unwrap(await supabase.from('outfit_images').insert(rows)),
  deleteImages: async (ids) => ids.length && unwrap(await supabase.from('outfit_images').delete().in('id', ids)),
}