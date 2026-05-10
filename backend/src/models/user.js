const { createHmac, randomBytes } = require("crypto");
const { query } = require("../config/db");
const { createTokenForUser } = require("../services/authentication");

function defaultProfilePicUrl() {
  return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/defaults/avatar.jpg`;
}

function toUserDocument(user) {
  if (!user) return null;
  return {
    ...user,
    _id: user.id,
  };
}

function duplicateEmailError(error) {
  if (
    error &&
    error.code === "23505" &&
    (error.constraint === "users_email_key" || error.detail?.includes("(email)"))
  ) {
    const mongoCompatibleError = new Error("Unique constraint failed on email");
    mongoCompatibleError.code = 11000;
    mongoCompatibleError.keyPattern = { email: 1 };
    return mongoCompatibleError;
  }
  return error;
}

const User = {
  async create(data) {
    const salt = randomBytes(16).toString();
    const hashedPassword = createHmac("sha256", salt)
      .update(data.password)
      .digest("hex");

    try {
      const result = await query(
        `
          INSERT INTO users (name, email, salt, password, profile_pic_url)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING
            id,
            legacy_mongo_id AS "legacyMongoId",
            name,
            email,
            salt,
            password,
            profile_pic_url AS "profilePicUrl",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
        `,
        [
          data.name,
          data.email,
          salt,
          hashedPassword,
          data.profilePicUrl ?? defaultProfilePicUrl(),
        ],
      );
      return toUserDocument(result.rows[0]);
    } catch (error) {
      throw duplicateEmailError(error);
    }
  },

  async findOne(filter) {
    const entries = Object.entries(filter || {});
    if (!entries.length) return null;

    const allowedColumns = new Map([
      ["id", "id"],
      ["legacyMongoId", "legacy_mongo_id"],
      ["email", "email"],
      ["name", "name"],
    ]);
    const where = [];
    const values = [];

    for (const [key, value] of entries) {
      const column = allowedColumns.get(key);
      if (!column) continue;
      values.push(value);
      where.push(`${column} = $${values.length}`);
    }

    if (!where.length) return null;

    const result = await query(
      `
        SELECT
          id,
          legacy_mongo_id AS "legacyMongoId",
          name,
          email,
          salt,
          password,
          profile_pic_url AS "profilePicUrl",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM users
        WHERE ${where.join(" AND ")}
        LIMIT 1
      `,
      values,
    );
    return toUserDocument(result.rows[0]);
  },

  async matchPasswordAndGenerateToken(email, password) {
    const user = await this.findOne({ email });
    if (!user) throw new Error("Incorrect Email or Password");

    const givePassword = createHmac("sha256", user.salt)
      .update(password)
      .digest("hex");

    if (user.password !== givePassword) throw new Error("Incorrect Password");

    return createTokenForUser(user);
  },
};

module.exports = User;
