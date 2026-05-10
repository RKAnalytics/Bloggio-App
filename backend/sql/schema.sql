CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    legacy_mongo_id TEXT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    salt TEXT,
    password TEXT NOT NULL,
    profile_pic_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS blogs (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    legacy_mongo_id TEXT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    cover_image_url TEXT,
    created_by_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT blogs_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS comments (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    legacy_mongo_id TEXT,
    content TEXT NOT NULL,
    blog_id UUID NOT NULL,
    created_by_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT comments_pkey PRIMARY KEY (id)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS legacy_mongo_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_pic_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE blogs ADD COLUMN IF NOT EXISTS legacy_mongo_id TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS created_by_id UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE comments ADD COLUMN IF NOT EXISTS legacy_mongo_id TEXT;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS blog_id UUID;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS created_by_id UUID;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS users_legacy_mongo_id_key ON users(legacy_mongo_id);
CREATE UNIQUE INDEX IF NOT EXISTS blogs_legacy_mongo_id_key ON blogs(legacy_mongo_id);
CREATE UNIQUE INDEX IF NOT EXISTS comments_legacy_mongo_id_key ON comments(legacy_mongo_id);
CREATE INDEX IF NOT EXISTS blogs_created_by_id_idx ON blogs(created_by_id);
CREATE INDEX IF NOT EXISTS blogs_created_at_idx ON blogs(created_at);
CREATE INDEX IF NOT EXISTS comments_blog_id_idx ON comments(blog_id);
CREATE INDEX IF NOT EXISTS comments_created_by_id_idx ON comments(created_by_id);
CREATE INDEX IF NOT EXISTS comments_created_at_idx ON comments(created_at);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blogs_created_by_id_fkey'
  ) THEN
    ALTER TABLE blogs
      ADD CONSTRAINT blogs_created_by_id_fkey
      FOREIGN KEY (created_by_id) REFERENCES users(id)
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'comments_blog_id_fkey'
  ) THEN
    ALTER TABLE comments
      ADD CONSTRAINT comments_blog_id_fkey
      FOREIGN KEY (blog_id) REFERENCES blogs(id)
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'comments_created_by_id_fkey'
  ) THEN
    ALTER TABLE comments
      ADD CONSTRAINT comments_created_by_id_fkey
      FOREIGN KEY (created_by_id) REFERENCES users(id)
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS blogs_set_updated_at ON blogs;
CREATE TRIGGER blogs_set_updated_at
BEFORE UPDATE ON blogs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS comments_set_updated_at ON comments;
CREATE TRIGGER comments_set_updated_at
BEFORE UPDATE ON comments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
