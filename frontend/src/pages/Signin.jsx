function Signin() {
  return (
    <form>
      <h2>Sign In</h2>

      <div className="mb-3">
        <label>Email</label>
        <input type="email" className="form-control" />
      </div>

      <div className="mb-3">
        <label>Password</label>
        <input type="password" className="form-control" />
      </div>

      <button className="btn btn-primary">
        Sign In
      </button>
    </form>
  );
}

export default Signin;