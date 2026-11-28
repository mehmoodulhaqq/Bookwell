BEGIN;

INSERT INTO categories (name, slug, description)
VALUES
  ('Fiction', 'fiction', 'Literary, historical, and contemporary fiction.'),
  ('Classics', 'classics', 'Classic literature from around the world.'),
  ('Fantasy & Science Fiction', 'fantasy-science-fiction', 'Fantasy, speculative fiction, and science fiction.'),
  ('Mystery & Thriller', 'mystery-thriller', 'Crime, detective, mystery, and thriller books.'),
  ('Romance', 'romance', 'Contemporary, historical, and fantasy romance.'),
  ('Horror', 'horror', 'Gothic, supernatural, and psychological horror.'),
  ('Non-Fiction', 'non-fiction', 'History, philosophy, psychology, and politics.'),
  ('Biography & Memoir', 'biography-memoir', 'Biographies, memoirs, and life stories.'),
  ('Self-Help', 'self-help', 'Personal development and practical guides.'),
  ('Business & Economics', 'business-economics', 'Business, management, and economics.'),
  ('Science & Technology', 'science-technology', 'Science, computing, and technology.'),
  ('Academic & Education', 'academic-education', 'Academic texts and educational resources.'),
  ('Children & Young Adults', 'children-young-adults', 'Books for children and young adult readers.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO store_settings (key, value) VALUES
  ('currency', '"PKR"'::JSONB),
  ('delivery_fee', '0'::JSONB),
  ('free_delivery_threshold', 'null'::JSONB),
  ('low_stock_threshold', '5'::JSONB),
  ('allow_guest_checkout', 'true'::JSONB)
ON CONFLICT (key) DO NOTHING;

COMMIT;