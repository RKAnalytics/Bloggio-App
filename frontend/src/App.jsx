import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Blog from "./pages/Blog";
import AddBlog from "./pages/AddBlog";
import Signin from "./pages/Signin";
import Signup from "./pages/Signup";
import UserHome from "./pages/UserHome";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <div className="container mt-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog/:id" element={<Blog />} />
          <Route path="/add-blog" element={<AddBlog />} />
          <Route path="/signin" element={<Signin />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/user-home" element={<UserHome />} />
        </Routes>
      </div>

      <Footer />
    </BrowserRouter>
    
  );
}

export default App;