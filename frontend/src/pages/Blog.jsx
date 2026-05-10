import { useParams } from "react-router-dom";
import { blogs } from "../utils/data";

function Blog() {
  const { id } = useParams();

  const blog = blogs.find((b) => b.id === Number(id));

  if (!blog) {
    return <h2>Blog Not Found</h2>;
  }

  return (
    <div className="blog-post">
      <h1>{blog.title}</h1>

      <img
        src={blog.image}
        alt={blog.title}
        className="img-fluid"
      />

      <pre>{blog.content}</pre>
    </div>
  );
}

export default Blog;