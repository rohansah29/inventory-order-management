import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { addProduct, getProductById, updateProduct } from '../redux/productAction';
import { getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import '../styles/Products.css';

const emptyForm = {
    name: '',
    sku: '',
    category: '',
    description: '',
    price: '',
    quantity: '',
    lowStockThreshold: 10,
};

// same page for Add (/products/new) and Edit (/products/edit/:id)
export default function ProductForm() {
    const { id } = useParams();
    const isEdit = !!id;

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [formData, setFormData] = useState(emptyForm);
    const [errors, setErrors] = useState([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isEdit) {
            setFormData(emptyForm);
            return;
        }
        dispatch(getProductById(id))
            .then((res) => {
                const p = res.data.product;
                setFormData({
                    name: p.name,
                    sku: p.sku,
                    category: p.category,
                    description: p.description || '',
                    price: p.price,
                    quantity: p.quantity,
                    lowStockThreshold: p.lowStockThreshold,
                });
            })
            .catch((err) => {
                showToast(getErrorMsg(err), 'error');
                navigate('/products');
            });
    }, [id, isEdit, dispatch, navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value,
        });
    };

    // client side validation (server validates again)
    const validateForm = () => {
        const errs = [];
        if (!formData.name.trim()) errs.push('Name is required');
        if (!/^[A-Za-z0-9-_]{2,30}$/.test(formData.sku.trim())) errs.push('SKU must be 2-30 chars (letters, numbers, - or _)');
        if (!formData.category.trim()) errs.push('Category is required');
        if (formData.price === '' || Number(formData.price) < 0) errs.push('Price must be 0 or more');
        if (formData.quantity === '' || !Number.isInteger(Number(formData.quantity)) || Number(formData.quantity) < 0) errs.push('Quantity must be a whole number, 0 or more');
        if (!Number.isInteger(Number(formData.lowStockThreshold)) || Number(formData.lowStockThreshold) < 0) errs.push('Low stock threshold must be a whole number, 0 or more');
        return errs;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const errs = validateForm();
        setErrors(errs);
        if (errs.length) return;

        const obj = {
            name: formData.name.trim(),
            sku: formData.sku.trim(),
            category: formData.category.trim(),
            description: formData.description,
            price: Number(formData.price),
            quantity: Number(formData.quantity),
            lowStockThreshold: Number(formData.lowStockThreshold),
        };

        setSaving(true);
        const request = isEdit ? dispatch(updateProduct(id, obj)) : dispatch(addProduct(obj));
        request
            .then((res) => {
                showToast(res.data.msg, 'success');
                navigate('/products');
            })
            .catch((err) => {
                const details = err?.response?.data?.details;
                if (details) setErrors(details);
                showToast(getErrorMsg(err), 'error');
            })
            .finally(() => setSaving(false));
    };

    return (
        <div className="form-page">
            <h2 className="page-title">{isEdit ? 'Edit Product' : 'Add Product'}</h2>
            <div className="card">
                {errors.length > 0 && (
                    <ul className="error-box">
                        {errors.map((er) => <li key={er}>{er}</li>)}
                    </ul>
                )}
                <form onSubmit={handleSubmit} className="form-grid">
                    <div className="field">
                        <label>Name *</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Wireless Mouse" />
                    </div>
                    <div className="field">
                        <label>SKU *</label>
                        <input type="text" name="sku" value={formData.sku} onChange={handleChange} placeholder="ELEC-001" />
                    </div>
                    <div className="field">
                        <label>Category *</label>
                        <input type="text" name="category" value={formData.category} onChange={handleChange} placeholder="Electronics" />
                    </div>
                    <div className="field">
                        <label>Price (₹) *</label>
                        <input type="number" name="price" min="0" step="0.01" value={formData.price} onChange={handleChange} />
                    </div>
                    <div className="field">
                        <label>Quantity in stock *</label>
                        <input type="number" name="quantity" min="0" step="1" value={formData.quantity} onChange={handleChange} />
                    </div>
                    <div className="field">
                        <label>Low stock threshold</label>
                        <input type="number" name="lowStockThreshold" min="0" step="1" value={formData.lowStockThreshold} onChange={handleChange} />
                    </div>
                    <div className="field field-full">
                        <label>Description</label>
                        <textarea name="description" rows="3" value={formData.description} onChange={handleChange} />
                    </div>
                    <div className="field-full form-actions">
                        <button type="button" className="btn btn-light" onClick={() => navigate('/products')}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
