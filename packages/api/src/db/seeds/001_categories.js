import { DEFAULT_CATEGORIES } from '@beat-maker/shared'

export const seed = async (knex) => {
  // Upsert: insert only if slug doesn't exist
  for (const cat of DEFAULT_CATEGORIES) {
    const exists = await knex('categories').where({ slug: cat.slug }).first()
    if (!exists) {
      await knex('categories').insert({
        slug: cat.slug,
        label: cat.label,
        is_active: true,
      })
    }
  }
}
