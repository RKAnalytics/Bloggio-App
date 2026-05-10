CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "legacyMongoId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "salt" TEXT,
    "password" TEXT NOT NULL,
    "profilePicUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "blogs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "legacyMongoId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "coverImageUrl" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blogs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "comments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "legacyMongoId" TEXT,
    "content" TEXT NOT NULL,
    "blogID" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_legacyMongoId_key" ON "users"("legacyMongoId");
CREATE UNIQUE INDEX "blogs_legacyMongoId_key" ON "blogs"("legacyMongoId");
CREATE UNIQUE INDEX "comments_legacyMongoId_key" ON "comments"("legacyMongoId");
CREATE INDEX "blogs_createdById_idx" ON "blogs"("createdById");
CREATE INDEX "blogs_createdAt_idx" ON "blogs"("createdAt");
CREATE INDEX "comments_blogID_idx" ON "comments"("blogID");
CREATE INDEX "comments_createdById_idx" ON "comments"("createdById");
CREATE INDEX "comments_createdAt_idx" ON "comments"("createdAt");

ALTER TABLE "blogs" ADD CONSTRAINT "blogs_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "comments" ADD CONSTRAINT "comments_blogID_fkey"
    FOREIGN KEY ("blogID") REFERENCES "blogs"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "comments" ADD CONSTRAINT "comments_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
