import { Link } from "react-router-dom";

function BlogCard({ blog }) {
  return (
    <div className="col">
      <div className="card">
        <img
          src={blog.image}
          className="card-img-top"
          alt={blog.title}
        />

        <div className="card-body">
          <h5 className="card-title">{blog.title}</h5>

          <p>{blog.description}</p>

          <Link className="btn btn-primary" to={`/blog/${blog.id}`}>
            Read More
          </Link>
        </div>
      </div>
    </div>
  );
}

export default BlogCard;