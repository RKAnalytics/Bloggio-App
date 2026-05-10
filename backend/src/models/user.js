const { createHmac, randomBytes } = require("crypto");
const prisma = require("../config/prisma");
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
  if (error && error.code === "P2002" && error.meta?.target?.includes("email")) {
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
      const user = await prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          salt,
          password: hashedPassword,
          profilePicUrl: data.profilePicUrl ?? defaultProfilePicUrl(),
        },
      });
      return toUserDocument(user);
    } catch (error) {
      throw duplicateEmailError(error);
    }
  },

  async findOne(filter) {
    const user = await prisma.user.findFirst({
      where: filter,
    });
    return toUserDocument(user);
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
