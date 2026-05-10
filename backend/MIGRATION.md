# MongoDB/Prisma to Direct PostgreSQL Migration

The backend now uses PostgreSQL directly through `pg` (`node-postgres`). Routes, controllers, rendered views, auth cookies, and response/view data shapes are preserved by the model compatibility layer.

## Schema Mapping

| Previous MongoDB collection | PostgreSQL table | Notes |
| --- | --- | --- |
| `users` | `users` | UUID primary key, unique `email`, optional `legacyMongoId` for imported Mongo ObjectIds. |
| `blogs` | `blogs` | UUID primary key, nullable `createdById` foreign key to `users`, legacy ObjectId preserved. |
| `comments` | `comments` | UUID primary key, required foreign keys to `blogs` and `users`, cascades on blog/user deletion. |

Indexes, constraints, foreign keys, and timestamp triggers are defined in `sql/schema.sql`.

## Environment

Set `DATABASE_URL` in `backend/.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bloggio
```

`MONGO_URL` is used only by the optional one-time export helper. It is not used by the application runtime. Prisma settings are not used anywhere.

## Install and Create Database

Create the database in PostgreSQL or pgAdmin:

```sql
CREATE DATABASE bloggio;
```

Then apply the schema:

```bash
cd backend
npm install
npm run db:schema
```

Optional demo seed data is disabled by default:

```bash
SEED_DEMO_DATA=true npm run db:seed
```

## Export MongoDB Data

Install MongoDB Database Tools, then export the existing collections as JSON arrays:

```bash
cd backend
MONGO_URL="mongodb://..." npm run db:export:mongo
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
