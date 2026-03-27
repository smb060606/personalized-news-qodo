/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
  pgm.createTable('categories', {
    id: 'id',
    name: {
      type: 'varchar(100)',
      notNull: true,
      unique: true,
    },
    description: {
      type: 'text',
    },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });

  // Pre-populate with 10 categories
  pgm.sql(`
    INSERT INTO categories (name) VALUES 
      ('Technology'), 
      ('Sports'), 
      ('Politics'), 
      ('Business'), 
      ('Entertainment'), 
      ('Science'), 
      ('Health'), 
      ('World'), 
      ('Environment'), 
      ('Education');
  `);
};

exports.down = pgm => {
  pgm.dropTable('categories');
};
