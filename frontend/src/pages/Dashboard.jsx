import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { BASE_URL, getHeaders, getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import '../styles/Dashboard.css';

const formatMoney = (num) => `₹${Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [lowStock, setLowStock] = useState([]);
    const [recentOrders, setRecentOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            axios.get(`${BASE_URL}/dashboard/summary`, getHeaders()),
            axios.get(`${BASE_URL}/dashboard/low-stock`, getHeaders()),
            axios.get(`${BASE_URL}/dashboard/recent-orders`, getHeaders()),
        ])
            .then(([summaryRes, lowRes, recentRes]) => {
                setSummary(summaryRes.data);
                setLowStock(lowRes.data.products);
                setRecentOrders(recentRes.data.orders);
            })
            .catch((err) => {
                showToast(getErrorMsg(err), 'error');
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <p className="loading">Loading dashboard...</p>;
    if (!summary) return <p className="loading">Could not load dashboard.</p>;

    const cards = [
        { label: 'Total Products', value: summary.totalProducts, color: 'blue' },
        { label: 'Total Orders', value: summary.totalOrders, color: 'purple' },
        { label: 'Pending Orders', value: summary.pendingOrders, color: 'orange' },
        { label: 'Completed Orders', value: summary.completedOrders, color: 'green' },
        { label: 'Low Stock Products', value: summary.lowStockCount, color: 'red' },
        { label: 'Total Revenue', value: formatMoney(summary.totalRevenue), color: 'teal', hint: 'from completed orders' },
    ];

    return (
        <div>
            <h2 className="page-title">Dashboard</h2>

            <div className="stat-grid">
                {cards.map((c) => (
                    <div key={c.label} className={`stat-card stat-${c.color}`}>
                        <p className="stat-label">{c.label}</p>
                        <p className="stat-value">{c.value}</p>
                        {c.hint && <small>{c.hint}</small>}
                    </div>
                ))}
            </div>

            <div className="dash-panels">
                <div className="card">
                    <div className="card-head">
                        <h3>⚠️ Low Stock Products</h3>
                        <Link to="/products?lowStock=true">View all</Link>
                    </div>
                    {lowStock.length === 0 ? (
                        <p className="muted">All products are well stocked.</p>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>SKU</th>
                                    <th>Stock</th>
                                    <th>Threshold</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lowStock.map((p) => (
                                    <tr key={p._id}>
                                        <td>{p.name}</td>
                                        <td>{p.sku}</td>
                                        <td className="text-danger"><strong>{p.quantity}</strong></td>
                                        <td>{p.lowStockThreshold}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="card">
                    <div className="card-head">
                        <h3>🧾 Recent Orders</h3>
                        <Link to="/orders">View all</Link>
                    </div>
                    {recentOrders.length === 0 ? (
                        <p className="muted">No orders yet.</p>
                    ) : (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentOrders.map((o) => (
                                    <tr key={o._id}>
                                        <td>{o.orderNumber}</td>
                                        <td>{o.customerName}</td>
                                        <td>{formatMoney(o.totalAmount)}</td>
                                        <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
