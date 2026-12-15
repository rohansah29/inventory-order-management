import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { deleteProduct, getCategories, getProducts, restockProduct } from '../redux/productAction';
import { getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import Pagination from '../components/Pagination';
import '../styles/Products.css';

export default function Products() {
    const { products, categories, page, totalPages, total, isloading } = useSelector((store) => store.productReducer);
    const { user } = useSelector((store) => store.userReducer);
    const isAdmin = user?.role === 'admin';

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [category, setCategory] = useState('');
    const [lowStock, setLowStock] = useState(searchParams.get('lowStock') === 'true');
    const [currentPage, setCurrentPage] = useState(1);

    // wait 400ms after typing before hitting the API
    useEffect(() => {
        const id = setTimeout(() => {
            setDebouncedSearch(search);
            setCurrentPage(1);
        }, 400);
        return () => clearTimeout(id);
    }, [search]);

    const fetchProducts = () => {
        const params = { page: currentPage, limit: 10 };
        if (debouncedSearch) params.search = debouncedSearch;
        if (category) params.category = category;
        if (lowStock) params.lowStock = 'true';
        dispatch(getProducts(params)).catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    useEffect(() => {
        dispatch(getCategories());
    }, [dispatch]);

    useEffect(() => {
        fetchProducts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, debouncedSearch, category, lowStock]);

    const handleRestock = (product) => {
        const value = window.prompt(`How many units to add to ${product.name}? (current stock: ${product.quantity})`);
        if (value === null) return;
        const quantity = parseInt(value);
        if (!quantity || quantity < 1) return showToast('Enter a whole number greater than 0', 'error');
        dispatch(restockProduct(product._id, quantity))
            .then((res) => {
                showToast(res.data.msg, 'success');
                fetchProducts();
            })
            .catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    const handleDelete = (product) => {
        if (!window.confirm(`Delete ${product.name} (${product.sku})?`)) return;
        dispatch(deleteProduct(product._id))
            .then((res) => {
                showToast(res.data.msg, 'success');
                fetchProducts();
                dispatch(getCategories());
            })
            .catch((err) => showToast(getErrorMsg(err), 'error'));
    };

    return (
        <div>
            <div className="page-head">
                <h2 className="page-title">Products <small>({total})</small></h2>
                {isAdmin && (
                    <div className="actions">
                        <Link to="/products/bulk" className="btn btn-light">⬆ Bulk Upload</Link>
                        <Link to="/products/new" className="btn btn-primary">+ Add Product</Link>
                    </div>
                )}
            </div>

            <div className="filters">
                <input
                    type="text"
                    placeholder="Search by name or SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    value={category}
                    onChange={(e) => {
                        setCategory(e.target.value);
                        setCurrentPage(1);
                    }}
                >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={lowStock}
                        onChange={(e) => {
                            setLowStock(e.target.checked);
                            setCurrentPage(1);
                        }}
                    />
                    Low stock only
                </label>
            </div>

            <div className="card table-wrap">
                {isloading && <p className="muted">Loading...</p>}
                {!isloading && products.length === 0 && <p className="muted">No products found.</p>}
                {!isloading && products.length > 0 && (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>SKU</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Stock</th>
                                {isAdmin && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((p) => {
                                const low = p.quantity <= p.lowStockThreshold;
                                return (
                                    <tr key={p._id} className={low ? 'row-low' : ''}>
                                        <td>
                                            <strong>{p.name}</strong>
                                            {p.description && <div className="muted small">{p.description}</div>}
                                        </td>
                                        <td>{p.sku}</td>
                                        <td>{p.category}</td>
                                        <td>₹{p.price}</td>
                                        <td>
                                            {p.quantity}
                                            {low && <span className="badge badge-low">Low</span>}
                                        </td>
                                        {isAdmin && (
                                            <td className="actions">
                                                <button className="btn btn-success btn-sm" onClick={() => handleRestock(p)}>+ Stock</button>
                                                <button className="btn btn-light btn-sm" onClick={() => navigate(`/products/edit/${p._id}`)}>Edit</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p)}>Delete</button>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            <Pagination page={page} totalPages={totalPages} onChange={setCurrentPage} />
        </div>
    );
}
