const prisma = require("../config/prisma");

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
  const document = {
    ...comment,
    _id: comment.id,
    createdBy: comment.createdById,
  };

  if (Object.prototype.hasOwnProperty.call(comment, "createdBy")) {
    document.createdBy = toUserDocument(comment.createdBy);
  }

  if (Object.prototype.hasOwnProperty.call(comment, "blog")) {
    document.blogID = toBlogDocument(comment.blog);
    delete document.blog;
  }

  return document;
}

function identityWhere(value) {
  const filters = [{ legacyMongoId: value }];
  if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    filters.unshift({ id: value });
  }
  return { OR: filters };
}

function whereFromFilter(filter = {}) {
  const where = {};
  if (filter.blogID) {
    where.blog = {
      is: identityWhere(filter.blogID),
    };
  }
  if (filter.createdBy) {
    where.createdBy = {
      is: identityWhere(filter.createdBy),
    };
  }
  return where;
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
    const include = {};
    if (this.populateField === "createdBy") include.createdBy = true;
    if (this.populateField === "blogID") include.blog = true;

    const comments = await prisma.comment.findMany({
      where: whereFromFilter(this.filter),
      include: Object.keys(include).length ? include : undefined,
      orderBy: { createdAt: "asc" },
    });

    return comments.map(toCommentDocument);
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
    const [blog, user] = await Promise.all([
      prisma.blog.findFirst({
        where: identityWhere(data.blogID),
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: identityWhere(data.createdBy),
        select: { id: true },
      }),
    ]);

    const comment = await prisma.comment.create({
      data: {
        content: data.content,
        blogID: blog.id,
        createdById: user.id,
      },
    });
    return toCommentDocument(comment);
  },

  find(filter = {}) {
    return new CommentQuery(filter);
  },
};

module.exports = Comment;
