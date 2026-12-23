-- ==========================================================
-- EchoDigest PostgreSQL schema and fictional sample content
-- The existing database is named echodigest. Never drop or recreate it to apply this file.
-- This is a starter schema for a new, empty database, not an upgrade migration.
-- Example from the project root: psql -U postgres -d echodigest -f DATABASE_SCHEMA.sql
-- ==========================================================

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  category_id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  slug VARCHAR(60) NOT NULL UNIQUE,
  description VARCHAR(255),
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS podcasts (
  podcast_id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(category_id),
  title VARCHAR(150) NOT NULL,
  host_name VARCHAR(100) NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS episodes (
  episode_id SERIAL PRIMARY KEY,
  podcast_id INTEGER NOT NULL REFERENCES podcasts(podcast_id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  episode_number INTEGER,
  duration_minutes INTEGER,
  published_date DATE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS summaries (
  summary_id SERIAL PRIMARY KEY,
  episode_id INTEGER NOT NULL UNIQUE REFERENCES episodes(episode_id) ON DELETE CASCADE,
  summary_text TEXT NOT NULL,
  read_time_minutes INTEGER DEFAULT 5
);

CREATE TABLE IF NOT EXISTS takeaways (
  takeaway_id SERIAL PRIMARY KEY,
  episode_id INTEGER NOT NULL REFERENCES episodes(episode_id) ON DELETE CASCADE,
  takeaway_text VARCHAR(300) NOT NULL,
  sort_order INTEGER DEFAULT 1,
  UNIQUE (episode_id, sort_order)
);

CREATE TABLE IF NOT EXISTS favorites (
  favorite_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  episode_id INTEGER NOT NULL REFERENCES episodes(episode_id) ON DELETE CASCADE,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, episode_id)
);

INSERT INTO categories (category_id, name, slug, description) VALUES
 (1, 'Business', 'business', 'Startups, money and smart work'),
 (2, 'Technology', 'technology', 'Software, AI and the digital world'),
 (3, 'Career', 'career', 'Jobs, interviews and growth'),
 (4, 'Fitness', 'fitness', 'Exercise, strength and healthy routines'),
 (5, 'Personal Development', 'personal-development', 'Habits, focus and self-improvement'),
 (6, 'Mental Health', 'mental-health', 'Stress, calm and emotional wellbeing')
ON CONFLICT (category_id) DO NOTHING;

INSERT INTO podcasts (podcast_id, category_id, title, host_name, description) VALUES
 (1, 1, 'The Startup Shortcut', 'Hira Malik', 'Practical lessons for first-time founders.'),
 (2, 2, 'Byte Sized', 'Daniyal Khan', 'Tech ideas explained in plain language.'),
 (3, 3, 'Career Compass', 'Sana Riaz', 'Guidance for students and new graduates.'),
 (4, 4, 'Move Daily', 'Bilal Ahmed', 'Simple fitness habits for busy people.'),
 (5, 5, 'Better Habits Lab', 'Maryam Tariq', 'Small changes that build strong routines.'),
 (6, 6, 'Calm Minds', 'Usman Farooq', 'Everyday tools for stress and focus.')
ON CONFLICT (podcast_id) DO NOTHING;

INSERT INTO episodes (episode_id, podcast_id, title, episode_number, duration_minutes, published_date) VALUES
 (1, 1, 'Validate Your Idea Before You Build', 12, 58, '2026-03-04'),
 (2, 2, 'How APIs Quietly Run the Internet', 25, 47, '2026-04-10'),
 (3, 3, 'Preparing for Your First Interview', 8, 52, '2026-02-18'),
 (4, 4, 'Ten-Minute Workouts That Work', 31, 40, '2026-05-02'),
 (5, 5, 'The Two-Minute Habit Rule', 17, 44, '2026-01-27'),
 (6, 6, 'Managing Exam Stress', 9, 36, '2026-05-20')
ON CONFLICT (episode_id) DO NOTHING;

INSERT INTO summaries (episode_id, summary_text, read_time_minutes) VALUES
 (1, 'This episode argues that most startups fail by building before talking to customers. The host explains how to interview ten potential users, spot repeated problems, and test interest with a simple landing page before writing any serious code.', 5),
 (2, 'APIs are the messengers that let apps talk to each other. The episode explains requests, responses and JSON using everyday examples, and why well-designed APIs make software easier to build and change.', 5),
 (3, 'A first interview is about clear communication more than perfect answers. The host covers researching the company, preparing short stories about past projects, and asking good questions at the end.', 5),
 (4, 'Short workouts can still build fitness when done consistently. The episode shares a simple ten-minute routine and explains how to fit movement into a busy study or work day.', 5),
 (5, 'Habits stick when they start tiny. The host explains how shrinking a new habit to two minutes lowers the barrier to starting, and how repeating it daily builds momentum.', 5),
 (6, 'Exam stress is normal and manageable. The episode suggests planning study blocks, taking real breaks, sleeping enough, and talking to someone when pressure feels too heavy.', 5)
ON CONFLICT (episode_id) DO NOTHING;

INSERT INTO takeaways (episode_id, takeaway_text, sort_order) VALUES
 (1, 'Talk to real users before building anything.', 1), (1, 'Look for problems people mention again and again.', 2),
 (2, 'An API is a set of rules for apps to request and share data.', 1), (2, 'JSON is a common, readable format for API data.', 2),
 (3, 'Research the company and the role before the interview.', 1), (3, 'Prepare short stories that show your skills.', 2),
 (4, 'Consistency matters more than workout length.', 1), (4, 'Schedule movement like any other appointment.', 2),
 (5, 'Make a new habit so small it feels easy.', 1), (5, 'Attach the habit to something you already do daily.', 2),
 (6, 'Break revision into short, planned study blocks.', 1), (6, 'Sleep and breaks improve how well you remember.', 2)
ON CONFLICT (episode_id, sort_order) DO NOTHING;

SELECT setval(pg_get_serial_sequence('categories', 'category_id'), GREATEST((SELECT MAX(category_id) FROM categories), 1));
SELECT setval(pg_get_serial_sequence('podcasts', 'podcast_id'), GREATEST((SELECT MAX(podcast_id) FROM podcasts), 1));
SELECT setval(pg_get_serial_sequence('episodes', 'episode_id'), GREATEST((SELECT MAX(episode_id) FROM episodes), 1));
SELECT setval(pg_get_serial_sequence('summaries', 'summary_id'), GREATEST(COALESCE((SELECT MAX(summary_id) FROM summaries), 1), 1));
SELECT setval(pg_get_serial_sequence('takeaways', 'takeaway_id'), GREATEST(COALESCE((SELECT MAX(takeaway_id) FROM takeaways), 1), 1));
SELECT setval(pg_get_serial_sequence('favorites', 'favorite_id'), GREATEST(COALESCE((SELECT MAX(favorite_id) FROM favorites), 1), 1));
