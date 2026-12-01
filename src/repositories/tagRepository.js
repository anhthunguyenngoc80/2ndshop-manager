import { supabase, unwrap } from '../lib/supabase'
export const tagRepository = {
  list: async () => unwrap(await supabase.from('tags').select('*').order('name')),
  create: async (name) => unwrap(await supabase.from('tags').insert({ name }).select().single()),
  remove: async (id) => unwrap(await supabase.from('tags').delete().eq('id', id)), // product_tags tự xóa theo (on delete cascade)
  /** Thay toàn bộ tag của một sản phẩm. */
  async setProductTags(productId, tagIds) {
    unwrap(await supabase.from('product_tags').delete().eq('product_id', productId))
    if (tagIds.length) unwrap(await supabase.from('product_tags').insert(tagIds.map((tag_id) => ({ product_id: productId, tag_id }))))
  },
}