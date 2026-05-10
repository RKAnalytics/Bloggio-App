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
  const document = {
    ...blog,
    _id: blog.id,
  };

  if (Object.prototype.hasOwnProperty.call(blog, "createdBy")) {
    document.createdBy = toUserDocument(blog.createdBy);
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
  if (filter.createdBy) {
    where.createdBy = {
      is: identityWhere(filter.createdBy),
    };
  }
  return where;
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
    const include =
      this.populateField === "createdBy" ? { createdBy: true } : undefined;

    if (this.action === "findById") {
      const blog = await prisma.blog.findUnique({
        where: { id: this.id },
        include,
      }).catch(() => null);
      const legacyBlog =
        blog ||
        (await prisma.blog.findUnique({
          where: { legacyMongoId: this.id },
          include,
        }));
      return toBlogDocument(legacyBlog);
    }

    const orderBy = this.sortField ? { [this.sortField]: "asc" } : undefined;
    const blogs = await prisma.blog.findMany({
      where: whereFromFilter(this.filter),
      include,
      orderBy,
    });
    return blogs.map(toBlogDocument);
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
    const user = data.createdBy
      ? await prisma.user.findFirst({
          where: identityWhere(data.createdBy),
          select: { id: true },
        })
      : null;

    const blog = await prisma.blog.create({
      data: {
        title: data.title,
        body: data.body,
        coverImageUrl: data.coverImageUrl,
        createdById: user?.id,
      },
    });
    return toBlogDocument(blog);
  },

  find(filter = {}) {
    return new BlogQuery({ action: "find", filter });
  },

  findById(id) {
    return new BlogQuery({ action: "findById", id });
  },
};

module.exports = Blog;
