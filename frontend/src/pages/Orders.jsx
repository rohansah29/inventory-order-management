import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { getOrders, updateOrderStatus } from '../redux/orderAction';
import { getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import Pagination from '../components/Pagination';
import '../styles/Orders.css';

const tabs = ['', 'pending', 'completed', 'cancelled'];

export default function Orders() {
    const { orders, page, totalPages, total, isloading } = useSelector((store) => store.orderReducer);

    const dispatch = useDispatch();

    const [status, setStatus] = useState('');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [expanded, setExpanded] = useState(null);

    useEffect(() => {
        const id = setTimeout(() => {
            setDebouncedSearch(search);
            setCurrentPage(1);
        }, 400);
        return () => clearTimeout(id);
    }, [search]);

    const fetchOrders = () => {
        const params = { page: currentPage, limit: 10 };
        if (status) params.status = status;
        if (debouncedSearch) params.search = debouncedSearch;
        dispatch(getOrders(params)).catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    useEffect(() => {
        fetchOrders();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, status, debouncedSearch]);

    const changeStatus = (order, newStatus) => {
        const text = newStatus === 'cancelled'
            ? `Cancel ${order.orderNumber}? Stock will be restored.`
            : `Mark ${order.orderNumber} as completed?`;
        if (!window.confirm(text)) return;

        dispatch(updateOrderStatus(order._id, newStatus))
            .then((res) => {
                showToast(res.data.msg, 'success');
                fetchOrders();
            })
            .catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    return (
        <div>
            <div className="page-head">
                <h2 className="page-title">Orders <small>({total})</small></h2>
                <Link to="/orders/new" className="btn btn-primary">+ Create Order</Link>
            </div>

            <div className="filters">
                <div className="tabs">
                    {tabs.map((t) => (
                        <button
                            key={t || 'all'}
                            className={`tab ${status === t ? 'active' : ''}`}
                            onClick={() => {
                                setStatus(t);
                                setCurrentPage(1);
                            }}
                        >
                            {t || 'all'}
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    placeholder="Search customer or order no..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="card table-wrap">
                {isloading && <p className="muted">Loading...</p>}
                {!isloading && orders.length === 0 && <p className="muted">No orders found.</p>}
                {!isloading && orders.length > 0 && (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Order No.</th>
                                <th>Customer</th>
                                <th>Items</th>
                                <th>Total</th>
                                <th>Status</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((o) => (
                                <React.Fragment key={o._id}>
                                    <tr>
                                        <td><strong>{o.orderNumber}</strong></td>
                                        <td>{o.customerName}</td>
                                        <td>{o.items.length}</td>
                                        <td>₹{o.totalAmount}</td>
                                        <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                                        <td className="small">{new Date(o.createdAt).toLocaleString()}<div className="muted">by {o.createdByName}</div></td>
                                        <td className="actions">
                                            <button className="btn btn-light btn-sm" onClick={() => setExpanded(expanded === o._id ? null : o._id)}>
                                                {expanded === o._id ? 'Hide' : 'View'}
                                            </button>
                                            {o.status === 'pending' && (
                                                <>
                                                    <button className="btn btn-success btn-sm" onClick={() => changeStatus(o, 'completed')}>Complete</button>
                                                    <button className="btn btn-danger btn-sm" onClick={() => changeStatus(o, 'cancelled')}>Cancel</button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                    {expanded === o._id && (
                                        <tr className="details-row">
                                            <td colSpan="7">
                                                <div className="order-details">
                                                    <div>
                                                        <h4>Items</h4>
                                                        <table className="table inner">
                                                            <thead>
                                                                <tr><th>Product</th><th>SKU</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr>
                                                            </thead>
                                                            <tbody>
                                                                {o.items.map((it) => (
                                                                    <tr key={it.productID}>
                                                                        <td>{it.name}</td>
                                                                        <td>{it.sku}</td>
                                                                        <td>₹{it.price}</td>
                                                                        <td>{it.quantity}</td>
                                                                        <td>₹{it.subtotal}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                        {o.customerEmail && <p className="muted small">Customer email: {o.customerEmail}</p>}
                                                    </div>
                                                    <div>
                                                        <h4>History</h4>
                                                        <ul className="timeline">
                                                            {o.statusHistory.map((h, i) => (
                                                                <li key={i}>
                                                                    <span className={`badge badge-${h.status}`}>{h.status}</span>
                                                                    <span className="small"> {new Date(h.date).toLocaleString()} by {h.username}</span>
                                                                    {h.note && <div className="muted small">{h.note}</div>}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <Pagination page={page} totalPages={totalPages} onChange={setCurrentPage} />
        </div>
    );
}
