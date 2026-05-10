const { query } = require("../config/db");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toUserDocument(user) {
  if (!user) return null;
  return {
    ...user,
    _id: user.id,
  };
}

function toBlogDocument(blog) {
  if (!blog) return null;
  return {
    ...blog,
    _id: blog.id,
  };
}

function toCommentDocument(comment) {
  if (!comment) return null;
  return {
    ...comment,
    _id: comment.id,
    blogID: comment.blogID || comment.blogId,
    createdBy: comment.createdById,
  };
}

function isUuid(value) {
  return UUID_PATTERN.test(value);
}

function commentSelect(prefix = "c") {
  return `
    ${prefix}.id,
    ${prefix}.legacy_mongo_id AS "legacyMongoId",
    ${prefix}.content,
    ${prefix}.blog_id AS "blogID",
    ${prefix}.created_by_id AS "createdById",
    ${prefix}.created_at AS "createdAt",
    ${prefix}.updated_at AS "updatedAt"
  `;
}

function userSelect(prefix) {
  return `
    ${prefix}.id AS "createdBy_id",
    ${prefix}.legacy_mongo_id AS "createdBy_legacyMongoId",
    ${prefix}.name AS "createdBy_name",
    ${prefix}.email AS "createdBy_email",
    ${prefix}.salt AS "createdBy_salt",
    ${prefix}.password AS "createdBy_password",
    ${prefix}.profile_pic_url AS "createdBy_profilePicUrl",
    ${prefix}.created_at AS "createdBy_createdAt",
    ${prefix}.updated_at AS "createdBy_updatedAt"
  `;
}

function blogSelect(prefix) {
  return `
    ${prefix}.id AS "blog_id",
    ${prefix}.legacy_mongo_id AS "blog_legacyMongoId",
    ${prefix}.title AS "blog_title",
    ${prefix}.body AS "blog_body",
    ${prefix}.cover_image_url AS "blog_coverImageUrl",
    ${prefix}.created_by_id AS "blog_createdById",
    ${prefix}.created_at AS "blog_createdAt",
    ${prefix}.updated_at AS "blog_updatedAt"
  `;
}

function userFromRow(row) {
  if (!row.createdBy_id) return null;
  return toUserDocument({
    id: row.createdBy_id,
    legacyMongoId: row.createdBy_legacyMongoId,
    name: row.createdBy_name,
    email: row.createdBy_email,
    salt: row.createdBy_salt,
    password: row.createdBy_password,
    profilePicUrl: row.createdBy_profilePicUrl,
    createdAt: row.createdBy_createdAt,
    updatedAt: row.createdBy_updatedAt,
  });
}

function blogFromRow(row) {
  if (!row.blog_id) return null;
  return toBlogDocument({
    id: row.blog_id,
    legacyMongoId: row.blog_legacyMongoId,
    title: row.blog_title,
    body: row.blog_body,
    coverImageUrl: row.blog_coverImageUrl,
    createdById: row.blog_createdById,
    createdAt: row.blog_createdAt,
    updatedAt: row.blog_updatedAt,
  });
}

function whereFromFilter(filter = {}, values = []) {
  const where = [];

  if (filter.blogID) {
    if (isUuid(filter.blogID)) {
      values.push(filter.blogID, filter.blogID);
      where.push(
        `(c.blog_id = $${values.length - 1}::uuid OR b.legacy_mongo_id = $${values.length})`,
      );
    } else {
      values.push(filter.blogID);
      where.push(`b.legacy_mongo_id = $${values.length}`);
    }
  }

  if (filter.createdBy) {
    if (isUuid(filter.createdBy)) {
      values.push(filter.createdBy, filter.createdBy);
      where.push(
        `(c.created_by_id = $${values.length - 1}::uuid OR u.legacy_mongo_id = $${values.length})`,
      );
    } else {
      values.push(filter.createdBy);
      where.push(`u.legacy_mongo_id = $${values.length}`);
    }
  }

  return where.length ? `WHERE ${where.join(" AND ")}` : "";
}

async function findEntityIdByIdentity(table, value) {
  if (!value) return null;
  const result = await query(
    isUuid(value)
      ? `SELECT id FROM ${table} WHERE id = $1::uuid OR legacy_mongo_id = $2 LIMIT 1`
      : `SELECT id FROM ${table} WHERE legacy_mongo_id = $1 LIMIT 1`,
    isUuid(value) ? [value, value] : [value],
  );
  return result.rows[0]?.id ?? null;
}

class CommentQuery {
  constructor(filter) {
    this.filter = filter;
    this.populateField = null;
  }

  populate(field) {
    this.populateField = field;
    return this;
  }

  async exec() {
    const shouldPopulateUser = this.populateField === "createdBy";
    const shouldPopulateBlog = this.populateField === "blogID";
    const selects = [commentSelect("c")];
    if (shouldPopulateUser) selects.push(userSelect("u"));
    if (shouldPopulateBlog) selects.push(blogSelect("b"));

    const values = [];
    const result = await query(
      `
        SELECT ${selects.join(", ")}
        FROM comments c
        LEFT JOIN blogs b ON b.id = c.blog_id
        LEFT JOIN users u ON u.id = c.created_by_id
        ${whereFromFilter(this.filter, values)}
        ORDER BY c.created_at ASC
      `,
      values,
    );

    return result.rows.map((row) => {
      const comment = toCommentDocument(row);
      if (comment && shouldPopulateUser) comment.createdBy = userFromRow(row);
      if (comment && shouldPopulateBlog) comment.blogID = blogFromRow(row);
      return comment;
    });
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

const Comment = {
  async create(data) {
    const [blogId, userId] = await Promise.all([
      findEntityIdByIdentity("blogs", data.blogID),
      findEntityIdByIdentity("users", data.createdBy),
    ]);

    const result = await query(
      `
        INSERT INTO comments (content, blog_id, created_by_id)
        VALUES ($1, $2, $3)
        RETURNING ${commentSelect("comments")}
      `,
      [data.content, blogId, userId],
    );
    return toCommentDocument(result.rows[0]);
  },

  find(filter = {}) {
    return new CommentQuery(filter);
  },
};

module.exports = Comment;
