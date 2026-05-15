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
  const document = {
    ...blog,
    _id: blog.id,
  };

  if (Object.prototype.hasOwnProperty.call(blog, "createdBy")) {
    document.createdBy = toUserDocument(blog.createdBy);
  }

  return document;
}

function isUuid(value) {
  return UUID_PATTERN.test(value);
}

function blogSelect(prefix = "b") {
  return `
    ${prefix}.id,
    ${prefix}."legacyMongoId",
    ${prefix}.title,
    ${prefix}.body,
    ${prefix}."coverImageUrl",
    ${prefix}."createdById",
    ${prefix}."createdAt",
    ${prefix}."updatedAt"
  `;
}

function userSelect(prefix) {
  return `
    ${prefix}.id AS "createdBy_id",
    ${prefix}."legacyMongoId" AS "createdBy_legacyMongoId",
    ${prefix}.name AS "createdBy_name",
    ${prefix}.email AS "createdBy_email",
    ${prefix}.salt AS "createdBy_salt",
    ${prefix}.password AS "createdBy_password",
    ${prefix}."profilePicUrl" AS "createdBy_profilePicUrl",
    ${prefix}."createdAt" AS "createdBy_createdAt",
    ${prefix}."updatedAt" AS "createdBy_updatedAt"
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

function whereFromFilter(filter = {}, values = []) {
  const where = [];
  if (filter.createdBy) {
    if (isUuid(filter.createdBy)) {
      values.push(filter.createdBy, filter.createdBy);
      where.push(
        `(b."createdById" = $${values.length - 1}::uuid OR u."legacyMongoId" = $${values.length})`,
      );
    } else {
      values.push(filter.createdBy);
      where.push(`u."legacyMongoId" = $${values.length}`);
    }
  }
  return where.length ? `WHERE ${where.join(" AND ")}` : "";
}

async function findUserIdByIdentity(value) {
  if (!value) return null;
  const result = await query(
    isUuid(value)
      ? `SELECT id FROM users WHERE id = $1::uuid OR legacy_mongo_id = $2 LIMIT 1`
      : `SELECT id FROM users WHERE legacy_mongo_id = $1 LIMIT 1`,
    isUuid(value) ? [value, value] : [value],
  );
  return result.rows[0]?.id ?? null;
}

class BlogQuery {
  constructor({ action, filter, id }) {
    this.action = action;
    this.filter = filter;
    this.id = id;
    this.sortField = null;
    this.populateField = null;
  }

  sort(field) {
    this.sortField = field;
    return this;
  }

  populate(field) {
    this.populateField = field;
    return this;
  }

  async exec() {
    const shouldPopulateUser = this.populateField === "createdBy";

    if (this.action === "findById") {
      const joins = shouldPopulateUser
        ? 'LEFT JOIN users u ON u.id = b."createdById"'
        : "";
      const select = shouldPopulateUser
        ? `${blogSelect("b")}, ${userSelect("u")}`
        : blogSelect("b");
      const values = isUuid(this.id) ? [this.id, this.id] : [this.id];
      const result = await query(
        `
          SELECT ${select}
          FROM blogs b
          ${joins}
          WHERE ${isUuid(this.id) ? 'b.id = $1::uuid OR b."legacyMongoId" = $2' : 'b."legacyMongoId" = $1'}
          LIMIT 1
        `,
        values,
      );
      const blog = toBlogDocument(result.rows[0]);
      if (blog && shouldPopulateUser)
        blog.createdBy = userFromRow(result.rows[0]);
      return blog;
    }

    const values = [];
    const joins = 'LEFT JOIN users u ON u.id = b."createdById"';
    const select = shouldPopulateUser
      ? `${blogSelect("b")}, ${userSelect("u")}`
      : blogSelect("b");
    const sortColumns = {
      createdAt: 'b."createdAt"',
      updatedAt: 'b."updatedAt"',
      title: "b.title",
    };
    const orderBy = this.sortField
      ? `ORDER BY ${sortColumns[this.sortField] || 'b."createdAt"'} ASC`
      : "";
    const result = await query(
      `
        SELECT ${select}
        FROM blogs b
        ${joins}
        ${whereFromFilter(this.filter, values)}
        ${orderBy}
      `,
      values,
    );
    return result.rows.map((row) => {
      const blog = toBlogDocument(row);
      if (blog && shouldPopulateUser) blog.createdBy = userFromRow(row);
      return blog;
    });
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

const Blog = {
  async create(data) {
    const userId = await findUserIdByIdentity(data.createdBy);

    const result = await query(
      `
        INSERT INTO blogs (title, body, "coverImageUrl", "createdById", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING ${blogSelect("blogs")}
      `,
      [data.title, data.body, data.coverImageUrl, userId],
    );
    return toBlogDocument(result.rows[0]);
  },

  find(filter = {}) {
    return new BlogQuery({ action: "find", filter });
  },

  findById(id) {
    return new BlogQuery({ action: "findById", id });
  },
};

module.exports = Blog;
