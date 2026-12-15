import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/userAction';
import { BASE_URL, getHeaders } from '../redux/api';
import '../styles/Navbar.css';

const Navbar = () => {
  const { user } = useSelector((store) => store.userReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  // refresh low-stock alerts on every page change
  useEffect(() => {
    axios
      .get(`${BASE_URL}/notifications`, getHeaders())
      .then((res) => {
        setNotifications(res.data.notifications);
        setUnread(res.data.unread);
      })
      .catch(() => {});
    setOpen(false);
  }, [location.pathname]);

  const markAllRead = () => {
    axios
      .patch(`${BASE_URL}/notifications/read-all`, {}, getHeaders())
      .then(() => {
        setUnread(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      })
      .catch(() => {});
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">📦 StockFlow</div>

      <div className="navbar-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/products" end>Products</NavLink>
        {user?.role === 'admin' && <NavLink to="/products/new">Add Product</NavLink>}
        <NavLink to="/orders/new">Create Order</NavLink>
        <NavLink to="/orders" end>Orders</NavLink>
      </div>

      <div className="navbar-right">
        <div className="bell-wrapper">
          <button className="bell" onClick={() => setOpen(!open)} title="Low stock alerts">
            🔔
            {unread > 0 && <span className="bell-count">{unread}</span>}
          </button>
          {open && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <strong>Low stock alerts</strong>
                {unread > 0 && <button onClick={markAllRead}>Mark all read</button>}
              </div>
              {notifications.length === 0 && <p className="notif-empty">No alerts</p>}
              {notifications.map((n) => (
                <div key={n._id} className={`notif-item ${n.isRead ? '' : 'unread'}`}>
                  <p>{n.message}</p>
                  <small>{new Date(n.updatedAt).toLocaleString()}</small>
                </div>
              ))}
            </div>
          )}
        </div>

        <span className="user-info">
          {user?.username} <span className={`role-badge role-${user?.role}`}>{user?.role}</span>
        </span>
        <button className="btn btn-light btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}

export default Navbar;
