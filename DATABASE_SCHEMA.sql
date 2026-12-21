-- ==========================================================
-- EchoDigest - DATABASE_SCHEMA.sql
-- STATUS: PLANNED (written in Module 1, NOT yet connected).
-- The Express backend (Module 5) and the real MySQL connection
-- (Module 6) come later. Until then this file is documentation.
-- Module 6 will test it, expand the sample data and update it.
-- Run in MySQL Workbench or: mysql -u root -p < DATABASE_SCHEMA.sql
-- ==========================================================

DROP DATABASE IF EXISTS echodigest;
CREATE DATABASE echodigest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE echodigest;

-- ----------------------------------------------------------
-- 1. users: registered website users
--    password_hash stores a HASHED password, never plain text.
-- ----------------------------------------------------------
CREATE TABLE users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 2. categories: Business, Technology, Career, ...
-- ----------------------------------------------------------
CREATE TABLE categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50)  NOT NULL UNIQUE,
  slug        VARCHAR(60)  NOT NULL UNIQUE,   -- used in URLs, e.g. personal-development
  description VARCHAR(255)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 3. podcasts: a podcast show (one category, many episodes)
-- ----------------------------------------------------------
CREATE TABLE podcasts (
  podcast_id  INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  title       VARCHAR(150) NOT NULL,
  host_name   VARCHAR(100) NOT NULL,
  description TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 4. episodes: one episode belongs to one podcast
-- ----------------------------------------------------------
CREATE TABLE episodes (
  episode_id       INT AUTO_INCREMENT PRIMARY KEY,
  podcast_id       INT NOT NULL,
  title            VARCHAR(200) NOT NULL,
  episode_number   INT,
  duration_minutes INT,                        -- length of the original episode
  published_date   DATE,
  FOREIGN KEY (podcast_id) REFERENCES podcasts(podcast_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 5. summaries: one written summary per episode (1-to-1)
--    These are hand-written sample summaries, not AI generated.
-- ----------------------------------------------------------
CREATE TABLE summaries (
  summary_id        INT AUTO_INCREMENT PRIMARY KEY,
  episode_id        INT NOT NULL UNIQUE,
  summary_text      TEXT NOT NULL,
  read_time_minutes INT DEFAULT 5,
  FOREIGN KEY (episode_id) REFERENCES episodes(episode_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 6. takeaways: key points of an episode (1 episode -> many)
--    Added as a 7th table so takeaways stay properly relational.
-- ----------------------------------------------------------
CREATE TABLE takeaways (
  takeaway_id   INT AUTO_INCREMENT PRIMARY KEY,
  episode_id    INT NOT NULL,
  takeaway_text VARCHAR(300) NOT NULL,
  sort_order    INT DEFAULT 1,
  FOREIGN KEY (episode_id) REFERENCES episodes(episode_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 7. favorites: which user saved which episode (many-to-many)
--    UNIQUE pair stops a user saving the same episode twice.
-- ----------------------------------------------------------
CREATE TABLE favorites (
  favorite_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  episode_id  INT NOT NULL,
  saved_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, episode_id),
  FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
  FOREIGN KEY (episode_id) REFERENCES episodes(episode_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================================
-- SAMPLE DATA (starter set - Module 6 will expand it)
-- All podcasts, hosts and summaries below are FICTIONAL demo
-- content written for this project. They are not real shows.
-- users are NOT seeded: accounts are created by registration
-- (Module 7) so passwords are hashed properly.
-- ==========================================================

INSERT INTO categories (category_id, name, slug, description) VALUES
 (1, 'Business',             'business',             'Startups, money and smart work'),
 (2, 'Technology',           'technology',           'Software, AI and the digital world'),
 (3, 'Career',               'career',               'Jobs, interviews and growth'),
 (4, 'Fitness',              'fitness',              'Exercise, strength and healthy routines'),
 (5, 'Personal Development', 'personal-development', 'Habits, focus and self-improvement'),
 (6, 'Mental Health',        'mental-health',        'Stress, calm and emotional wellbeing');

INSERT INTO podcasts (podcast_id, category_id, title, host_name, description) VALUES
 (1, 1, 'The Startup Shortcut', 'Hira Malik',   'Practical lessons for first-time founders.'),
 (2, 2, 'Byte Sized',           'Daniyal Khan', 'Tech ideas explained in plain language.'),
 (3, 3, 'Career Compass',       'Sana Riaz',    'Guidance for students and new graduates.'),
 (4, 4, 'Move Daily',           'Bilal Ahmed',  'Simple fitness habits for busy people.'),
 (5, 5, 'Better Habits Lab',    'Maryam Tariq', 'Small changes that build strong routines.'),
 (6, 6, 'Calm Minds',           'Usman Farooq', 'Everyday tools for stress and focus.');

INSERT INTO episodes (episode_id, podcast_id, title, episode_number, duration_minutes, published_date) VALUES
 (1, 1, 'Validate Your Idea Before You Build', 12, 58, '2026-03-04'),
 (2, 2, 'How APIs Quietly Run the Internet',   25, 47, '2026-04-10'),
 (3, 3, 'Preparing for Your First Interview',   8, 52, '2026-02-18'),
 (4, 4, 'Ten-Minute Workouts That Work',       31, 40, '2026-05-02'),
 (5, 5, 'The Two-Minute Habit Rule',           17, 44, '2026-01-27'),
 (6, 6, 'Managing Exam Stress',                 9, 36, '2026-05-20');

INSERT INTO summaries (episode_id, summary_text, read_time_minutes) VALUES
 (1, 'This episode argues that most startups fail by building before talking to customers. The host explains how to interview ten potential users, spot repeated problems, and test interest with a simple landing page before writing any serious code.', 5),
 (2, 'APIs are the messengers that let apps talk to each other. The episode explains requests, responses and JSON using everyday examples, and why well-designed APIs make software easier to build and change.', 5),
 (3, 'A first interview is about clear communication more than perfect answers. The host covers researching the company, preparing short stories about past projects, and asking good questions at the end.', 5),
 (4, 'Short workouts can still build fitness when done consistently. The episode shares a simple ten-minute routine and explains how to fit movement into a busy study or work day.', 5),
 (5, 'Habits stick when they start tiny. The host explains how shrinking a new habit to two minutes lowers the barrier to starting, and how repeating it daily builds momentum.', 5),
 (6, 'Exam stress is normal and manageable. The episode suggests planning study blocks, taking real breaks, sleeping enough, and talking to someone when pressure feels too heavy.', 5);

INSERT INTO takeaways (episode_id, takeaway_text, sort_order) VALUES
 (1, 'Talk to real users before building anything.', 1),
 (1, 'Look for problems people mention again and again.', 2),
 (2, 'An API is a set of rules for apps to request and share data.', 1),
 (2, 'JSON is a common, readable format for API data.', 2),
 (3, 'Research the company and the role before the interview.', 1),
 (3, 'Prepare short stories that show your skills.', 2),
 (4, 'Consistency matters more than workout length.', 1),
 (4, 'Schedule movement like any other appointment.', 2),
 (5, 'Make a new habit so small it feels easy.', 1),
 (5, 'Attach the habit to something you already do daily.', 2),
 (6, 'Break revision into short, planned study blocks.', 1),
 (6, 'Sleep and breaks improve how well you remember.', 2);

-- ==========================================================
-- Handy test queries (for Module 6 testing)
-- ==========================================================
-- SELECT p.title, c.name FROM podcasts p JOIN categories c ON p.category_id = c.category_id;
-- SELECT e.title, s.summary_text FROM episodes e JOIN summaries s ON s.episode_id = e.episode_id;
