# MongoDB to PostgreSQL Migration

The backend now uses PostgreSQL through Prisma. Routes, controllers, rendered views, auth cookies, and response/view data shapes are preserved by the model compatibility layer.

## Schema Mapping

| MongoDB collection | PostgreSQL table | Notes |
| --- | --- | --- |
| `users` | `users` | UUID primary key, unique `email`, optional `legacyMongoId` for imported Mongo ObjectIds. |
| `blogs` | `blogs` | UUID primary key, nullable `createdById` foreign key to `users`, legacy ObjectId preserved. |
| `comments` | `comments` | UUID primary key, required foreign keys to `blogs` and `users`, cascades on blog/user deletion. |

Indexes and constraints are defined in `prisma/migrations/20260510000000_init_postgresql/migration.sql`.

## Environment

Set `DATABASE_URL` in `backend/.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bloggio
```

`MONGO_URL` is no longer used by the application.

## Install and Create Database

```bash
cd backend
npm install
npm run db:generate
npm run db:migrate
```

For local development while changing Prisma schema:

```bash
npm run db:migrate:dev
```

Optional demo seed data is disabled by default:

```bash
SEED_DEMO_DATA=true npm run db:seed
```

## Export MongoDB Data

Install MongoDB Database Tools, then export the existing collections as JSON arrays:

```bash
mkdir -p data/mongo-export
mongoexport --uri "$MONGO_URL" --collection users --jsonArray --out data/mongo-export/users.json
mongoexport --uri "$MONGO_URL" --collection blogs --jsonArray --out data/mongo-export/blogs.json
mongoexport --uri "$MONGO_URL" --collection comments --jsonArray --out data/mongo-export/comments.json
```

If your Mongo collections are named `user`, `blog`, and `comment`, use those names in the `--collection` arguments and keep the output filenames shown above.

## Import Into PostgreSQL

```bash
cd backend
npm run db:import
```

The importer reads from `backend/data/mongo-export` by default. Override with:

```bash
MONGO_EXPORT_DIR=/absolute/path/to/exports npm run db:import
```

The import is idempotent by `legacyMongoId`. It generates PostgreSQL UUIDs, preserves the original Mongo ObjectIds in `legacyMongoId`, and rewires blog/comment relationships to PostgreSQL foreign keys.

## Compatibility Notes

The backend still returns model-like objects with `_id`, `createdAt`, `updatedAt`, and populated nested objects where the templates expect them. Old blog URLs that contain a Mongo ObjectId continue to resolve when the row has `legacyMongoId`.
