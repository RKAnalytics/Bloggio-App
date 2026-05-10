function AddBlog() {
  return (
    <form>
      <h2>Add Blog</h2>

      <div className="mb-3">
        <label>Title</label>
        <input className="form-control" type="text" />
      </div>

      <div className="mb-3">
        <label>Image URL</label>
        <input className="form-control" type="text" />
      </div>

      <div className="mb-3">
        <label>Content</label>
        <textarea
          className="form-control"
          rows="6"
        ></textarea>
      </div>

      <button className="btn btn-primary">
        Add Blog
      </button>
    </form>
  );
}

export default AddBlog;