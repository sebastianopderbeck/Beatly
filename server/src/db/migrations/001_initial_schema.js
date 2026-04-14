export const up = async (knex) => {
  // === categories ===
  await knex.schema.createTable('categories', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.string('slug').unique().notNullable()
    t.string('label').notNullable()
    t.boolean('is_active').defaultTo(true).notNullable()
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })

  // === beatmakers ===
  await knex.schema.createTable('beatmakers', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.string('email').unique().notNullable()
    t.string('password_hash').notNullable()
    t.string('display_name').notNullable()
    t.string('slug').unique().notNullable()
    t.text('bio')
    t.string('avatar_url')
    t.string('contact_email').notNullable()
    t.string('whatsapp_number')
    t.jsonb('social_links').defaultTo('[]')
    t.enum('status', ['active', 'suspended']).defaultTo('active').notNullable()
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
    t.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable()
  })

  // === beats ===
  await knex.schema.createTable('beats', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.uuid('beatmaker_id').notNullable().references('id').inTable('beatmakers').onDelete('CASCADE')
    t.string('title').notNullable()
    t.string('slug').notNullable()
    t.uuid('category_id').notNullable().references('id').inTable('categories')
    t.integer('bpm')
    t.string('cover_url').notNullable()
    t.string('preview_url')
    t.string('master_storage_key').notNullable()
    t.integer('preview_start_seconds').defaultTo(30).notNullable()
    t.enum('status', ['draft', 'published', 'sold_exclusive', 'unpublished'])
      .defaultTo('draft')
      .notNullable()
    t.timestamp('published_at')
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
    t.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable()

    t.unique(['beatmaker_id', 'slug'])
    t.index(['status', 'category_id', 'published_at'])
    t.index(['beatmaker_id', 'status'])
  })

  // === licenses ===
  await knex.schema.createTable('licenses', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.uuid('beat_id').notNullable().references('id').inTable('beats').onDelete('CASCADE')
    t.enum('type', ['basic', 'premium', 'exclusive']).notNullable()
    t.decimal('price_amount', 10, 2).notNullable()
    t.enum('price_currency', ['ARS', 'USD']).defaultTo('ARS').notNullable()
    t.text('description')
    t.boolean('is_active').defaultTo(true).notNullable()
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()

    t.unique(['beat_id', 'type'])
  })

  // === license_presets ===
  await knex.schema.createTable('license_presets', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.uuid('beatmaker_id').notNullable().references('id').inTable('beatmakers').onDelete('CASCADE')
    t.string('name').notNullable()
    t.jsonb('items').notNullable()
    t.boolean('is_default').defaultTo(false).notNullable()
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })

  // === buyers ===
  await knex.schema.createTable('buyers', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.string('email').unique().notNullable()
    t.string('password_hash').notNullable()
    t.string('display_name')
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })

  // === reservations ===
  await knex.schema.createTable('reservations', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.uuid('beat_id').notNullable().references('id').inTable('beats')
    t.uuid('beatmaker_id').notNullable().references('id').inTable('beatmakers')
    t.uuid('license_id').notNullable().references('id').inTable('licenses')
    t.string('license_type_snapshot').notNullable()
    t.decimal('price_snapshot', 10, 2).notNullable()
    t.string('currency_snapshot').notNullable()
    t.string('buyer_name').notNullable()
    t.enum('buyer_contact_channel', ['email', 'whatsapp']).notNullable()
    t.string('buyer_contact_value').notNullable()
    t.text('buyer_message')
    t.uuid('buyer_account_id').references('id').inTable('buyers')
    t.enum('status', ['pending', 'contacted', 'confirmed', 'cancelled'])
      .defaultTo('pending')
      .notNullable()
    t.text('status_notes')
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
    t.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable()

    t.index(['beatmaker_id', 'status', 'created_at'])
  })

  // === platform_admins ===
  await knex.schema.createTable('platform_admins', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.string('email').unique().notNullable()
    t.string('password_hash').notNullable()
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })

  // === refresh_tokens ===
  await knex.schema.createTable('refresh_tokens', (t) => {
    t.uuid('id').primary().defaultTo(knex.fn.uuid())
    t.uuid('user_id').notNullable()
    t.string('user_role').notNullable()
    t.string('token_hash').notNullable()
    t.timestamp('expires_at').notNullable()
    t.timestamp('revoked_at')
    t.string('user_agent')
    t.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()

    t.index(['token_hash'])
    t.index(['user_id', 'user_role'])
  })
}

export const down = async (knex) => {
  await knex.schema.dropTableIfExists('refresh_tokens')
  await knex.schema.dropTableIfExists('platform_admins')
  await knex.schema.dropTableIfExists('reservations')
  await knex.schema.dropTableIfExists('buyers')
  await knex.schema.dropTableIfExists('license_presets')
  await knex.schema.dropTableIfExists('licenses')
  await knex.schema.dropTableIfExists('beats')
  await knex.schema.dropTableIfExists('beatmakers')
  await knex.schema.dropTableIfExists('categories')
}
