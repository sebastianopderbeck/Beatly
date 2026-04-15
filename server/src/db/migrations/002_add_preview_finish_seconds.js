/**
 * @param {import('knex').Knex} knex
 */
export const up = async (knex) => {
  await knex.schema.alterTable('beats', (t) => {
    t.integer('preview_finish_seconds').defaultTo(45).notNullable()
  })

  // Backfill existing rows: finish = start + 15
  await knex.raw(
    'UPDATE beats SET preview_finish_seconds = preview_start_seconds + 15',
  )
}

/**
 * @param {import('knex').Knex} knex
 */
export const down = async (knex) => {
  await knex.schema.alterTable('beats', (t) => {
    t.dropColumn('preview_finish_seconds')
  })
}
