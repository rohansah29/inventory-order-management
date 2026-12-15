import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { createOrder } from '../redux/orderAction';
import { BASE_URL, getHeaders, getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import '../styles/Orders.css';

export default function CreateOrder() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [allProducts, setAllProducts] = useState([]);
    const [customer, setCustomer] = useState({ customerName: '', customerEmail: '' });
    const [selected, setSelected] = useState('');
    const [qty, setQty] = useState(1);
    const [cart, setCart] = useState([]);
    const [errors, setErrors] = useState([]);
    const [placing, setPlacing] = useState(false);

    // load products for the picker
    const loadProducts = () => {
        axios
            .get(`${BASE_URL}/products`, { ...getHeaders(), params: { limit: 100 } })
            .then((res) => setAllProducts(res.data.products))
            .catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    useEffect(() => {
        loadProducts();
    }, []);

    const handleCustomer = (e) => {
        const { name, value } = e.target;
        setCustomer({
            ...customer,
            [name]: value,
        });
    };

    const addToCart = () => {
        const product = allProducts.find((p) => p._id === selected);
        const quantity = parseInt(qty);
        if (!product) return showToast('Select a product', 'error');
        if (!quantity || quantity < 1) return showToast('Quantity must be at least 1', 'error');

        const existing = cart.find((c) => c.productID === product._id);
        if (existing) {
            setCart(cart.map((c) => (c.productID === product._id ? { ...c, quantity: c.quantity + quantity } : c)));
        } else {
            setCart([...cart, { productID: product._id, name: product.name, sku: product.sku, price: product.price, stock: product.quantity, quantity }]);
        }
        setSelected('');
        setQty(1);
    };

    const updateQty = (productID, value) => {
        setCart(cart.map((c) => (c.productID === productID ? { ...c, quantity: Math.max(1, parseInt(value) || 1) } : c)));
    };

    const removeItem = (productID) => {
        setCart(cart.filter((c) => c.productID !== productID));
    };

    const total = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

    const handleSubmit = (e) => {
        e.preventDefault();
        setErrors([]);
        if (!customer.customerName.trim()) return showToast('Customer name is required', 'error');
        if (cart.length === 0) return showToast('Add at least one product', 'error');

        const obj = {
            customerName: customer.customerName.trim(),
            customerEmail: customer.customerEmail.trim(),
            items: cart.map((c) => ({ productID: c.productID, quantity: c.quantity })),
        };

        setPlacing(true);
        dispatch(createOrder(obj))
            .then((res) => {
                showToast(`Order ${res.data.order.orderNumber} placed. Total ₹${res.data.order.totalAmount}`, 'success');
                navigate('/orders');
            })
            .catch((err) => {
                // whole order rejected -> show which products are short
                const data = err?.response?.data;
                setErrors(data?.details?.length ? data.details : [getErrorMsg(err)]);
                showToast(data?.error || getErrorMsg(err), 'error');
                loadProducts();
            })
            .finally(() => setPlacing(false));
    };

    return (
        <div className="form-page wide">
            <h2 className="page-title">Create Order</h2>

            {errors.length > 0 && (
                <div className="error-box">
                    <strong>Order failed. No stock was deducted.</strong>
                    <ul>
                        {errors.map((er) => <li key={er}>{er}</li>)}
                    </ul>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="card">
                    <h3>Customer</h3>
                    <div className="form-grid">
                        <div className="field">
                            <label>Customer name *</label>
                            <input type="text" name="customerName" value={customer.customerName} onChange={handleCustomer} placeholder="John Doe" />
                        </div>
                        <div className="field">
                            <label>Customer email</label>
                            <input type="email" name="customerEmail" value={customer.customerEmail} onChange={handleCustomer} placeholder="john@example.com" />
                        </div>
                    </div>
                </div>

                <div className="card">
                    <h3>Products</h3>
                    <div className="add-row">
                        <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                            <option value="">Select product...</option>
                            {allProducts.map((p) => (
                                <option key={p._id} value={p._id} disabled={p.quantity === 0}>
                                    {p.name} ({p.sku}) - ₹{p.price} - {p.quantity === 0 ? 'Out of stock' : `${p.quantity} in stock`}
                                </option>
                            ))}
                        </select>
                        <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
                        <button type="button" className="btn btn-light" onClick={addToCart}>Add</button>
                    </div>

                    {cart.length === 0 ? (
                        <p className="muted">No products added yet.</p>
                    ) : (
                        <div className="table-wrap">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Price</th>
                                        <th>Qty</th>
                                        <th>Subtotal</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map((c) => (
                                        <tr key={c.productID}>
                                            <td>
                                                {c.name} <span className="muted small">({c.sku})</span>
                                                {c.quantity > c.stock && <div className="text-danger small">Only {c.stock} in stock</div>}
                                            </td>
                                            <td>₹{c.price}</td>
                                            <td>
                                                <input className="qty-input" type="number" min="1" value={c.quantity} onChange={(e) => updateQty(c.productID, e.target.value)} />
                                            </td>
                                            <td>₹{(c.price * c.quantity).toFixed(2)}</td>
                                            <td>
                                                <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(c.productID)}>Remove</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="order-total">
                        Total: <strong>₹{total.toFixed(2)}</strong>
                        <small className="muted"> (final amount is calculated on the server)</small>
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="btn btn-light" onClick={() => navigate('/orders')}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={placing}>
                        {placing ? 'Placing order...' : 'Place Order'}
                    </button>
                </div>
            </form>
        </div>
    );
}
