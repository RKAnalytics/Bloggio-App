import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar">
      <div className="container d-flex justify-content-between align-items-center">
        <Link className="navbar-brand" to="/">
          MyBlog
        </Link>

        <div className="d-flex gap-3">
          <Link className="nav-link" to="/">
            Home
          </Link>

          <Link className="nav-link" to="/add-blog">
            Add Blog
          </Link>

          <Link className="nav-link" to="/signin">
            Sign In
          </Link>

          <Link className="nav-link" to="/signup">
            Sign Up
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;