function Signup() {
  return (
    <form>
      <h2>Sign Up</h2>

      <div className="mb-3">
        <label>Name</label>
        <input type="text" className="form-control" />
      </div>

      <div className="mb-3">
        <label>Email</label>
        <input type="email" className="form-control" />
      </div>

      <div className="mb-3">
        <label>Password</label>
        <input type="password" className="form-control" />
      </div>

      <button className="btn btn-primary">
        Sign Up
      </button>
    </form>
  );
}

export default Signup;