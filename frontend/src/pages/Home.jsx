import BlogCard from "../components/BlogCard";
import { blogs } from "../utils/data";

function Home() {
  return (
    <div>
      <h1 className="mb-4">Latest Blogs</h1>

      <div className="row row-cols-1 row-cols-md-3 g-4">
        {blogs.map((blog) => (
          <BlogCard key={blog.id} blog={blog} />
        ))}
      </div>
    </div>
  );
}

export default Home;