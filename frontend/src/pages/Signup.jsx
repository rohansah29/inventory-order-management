import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { signup } from "../redux/userAction";
import { getErrorMsg } from "../redux/api";
import { showToast } from "../components/Toast";
import "../styles/Auth.css";

export default function Signup() {
  const { isloading } = useSelector((store) => store.userReducer);

  const dispatch = useDispatch();

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    role: "employee",
    adminKey: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const obj = { ...formData };
    if (obj.role !== "admin") delete obj.adminKey;

    dispatch(signup(obj))
      .then(() => {
        showToast("Account created. Please login.", "success");
        navigate("/");
      })
      .catch((err) => {
        showToast(getErrorMsg(err), "error");
      });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>📦 StockFlow</h1>
        <p className="auth-sub">Inventory & Order Management</p>
        <h2>Sign Up</h2>
        <form onSubmit={handleSubmit}>
          <label>Username</label>
          <input
            type="text"
            name="username"
            placeholder="Username"
            value={formData.username}
            onChange={handleChange}
            minLength={3}
            required
          />
          <label>Email</label>
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Min 6 characters"
            value={formData.password}
            onChange={handleChange}
            minLength={6}
            required
          />
          <label>Role</label>
          <select name="role" value={formData.role} onChange={handleChange}>
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
          {formData.role === "admin" && (
            <>
              <label>Admin Key</label>
              <input
                type="password"
                name="adminKey"
                placeholder="Required to create an admin"
                value={formData.adminKey}
                onChange={handleChange}
                required
              />
            </>
          )}
          <button className="btn btn-primary btn-block" type="submit" disabled={isloading}>
            {isloading ? "Creating..." : "Create Account"}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/">Login</Link>
        </p>
      </div>
    </div>
  );
}
