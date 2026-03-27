/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
  pgm.createTable('user_categories', {
    id: 'id',
    user_id: {
      type: 'integer',
      notNull: true,
      references: 'users',
      onDelete: 'CASCADE',
    },
    category_id: {
      type: 'integer',
      notNull: true,
      references: 'categories',
      onDelete: 'CASCADE',
    },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });

  pgm.addConstraint('user_categories', 'user_categories_unique', {
    unique: ['user_id', 'category_id'],
  });

  pgm.createIndex('user_categories', 'user_id', { name: 'idx_user_categories_user' });
};

exports.down = pgm => {
  pgm.dropTable('user_categories');
};
