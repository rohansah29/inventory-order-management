import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { login } from '../redux/userAction';
import { getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import '../styles/Auth.css';

export default function Login() {
    const { isloading, isAuth } = useSelector((store) => store.userReducer);

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const [formData, setFormData] = useState({ email: '', password: '' });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        dispatch(login(formData))
            .then((res) => {
                showToast(`Welcome ${res.data.user.username}!`, 'success');
                navigate('/dashboard');
            })
            .catch((err) => {
                showToast(getErrorMsg(err), 'error');
            });
    };

    if (isAuth) {
        return <Navigate to="/dashboard" />;
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1>📦 StockFlow</h1>
                <p className="auth-sub">Inventory & Order Management</p>
                <h2>Log In</h2>
                <form onSubmit={handleSubmit}>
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
                        placeholder="Password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                    <button className="btn btn-primary btn-block" type="submit" disabled={isloading}>
                        {isloading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
                <p className="auth-switch">
                    New here? <Link to="/signup">Create an account</Link>
                </p>
                <div className="demo-box">
                    <strong>Demo users (after npm run seed)</strong>
                    <p>Admin: admin@inventory.com / admin123</p>
                    <p>Employee: employee@inventory.com / employee123</p>
                </div>
            </div>
        </div>
    );
}
