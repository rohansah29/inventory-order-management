import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { bulkAddProducts } from '../redux/productAction';
import { getErrorMsg } from '../redux/api';
import { showToast } from '../components/Toast';
import '../styles/Products.css';

const HEADERS = ['name', 'sku', 'category', 'price', 'quantity', 'lowStockThreshold', 'description'];

const SAMPLE = `name,sku,category,price,quantity,lowStockThreshold,description
Laptop Bag,BAG-001,Accessories,1299,40,8,Fits 15.6 inch laptop
Mouse Pad,ACC-001,Accessories,199,150,20,
"Printer Ink, Black",INK-001,Printer Supplies,899,25,5,Compatible with HP`;

// splits one CSV line, supports "quoted, values"
const splitCsvLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === ',' && !inQuotes) {
            out.push(cur.trim());
            cur = '';
        } else {
            cur += ch;
        }
    }
    out.push(cur.trim());
    return out;
};

const parseCsv = (text) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return { rows: [], error: 'Add a header line and at least one product line' };

    const header = splitCsvLine(lines[0]).map((h) => h.trim());
    const missing = ['name', 'sku', 'category', 'price', 'quantity'].filter((h) => !header.includes(h));
    if (missing.length) return { rows: [], error: `Missing columns: ${missing.join(', ')}` };

    const rows = lines.slice(1).map((line) => {
        const cells = splitCsvLine(line);
        const obj = {};
        header.forEach((h, i) => {
            if (HEADERS.includes(h)) obj[h] = cells[i] ?? '';
        });
        const product = {
            name: obj.name,
            sku: obj.sku,
            category: obj.category,
            price: Number(obj.price),
            quantity: Number(obj.quantity),
        };
        if (obj.lowStockThreshold !== undefined && obj.lowStockThreshold !== '') product.lowStockThreshold = Number(obj.lowStockThreshold);
        if (obj.description) product.description = obj.description;
        return product;
    });
    return { rows, error: '' };
};

export default function BulkUpload() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [text, setText] = useState('');
    const [rows, setRows] = useState([]);
    const [errors, setErrors] = useState([]);
    const [uploading, setUploading] = useState(false);

    const handlePreview = (value = text) => {
        const { rows: parsed, error } = parseCsv(value);
        setErrors(error ? [error] : []);
        setRows(parsed);
    };

    const handleFile = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            setText(reader.result);
            handlePreview(reader.result);
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const downloadTemplate = () => {
        const blob = new Blob([SAMPLE], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'products-template.csv';
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const handleUpload = () => {
        if (rows.length === 0) return showToast('Preview the products first', 'error');
        setUploading(true);
        setErrors([]);
        dispatch(bulkAddProducts(rows))
            .then((res) => {
                showToast(res.data.msg, 'success');
                navigate('/products');
            })
            .catch((err) => {
                const data = err?.response?.data;
                setErrors(data?.details?.length ? data.details : [getErrorMsg(err)]);
                showToast(data?.error || getErrorMsg(err), 'error');
            })
            .finally(() => setUploading(false));
    };

    return (
        <div className="form-page wide">
            <h2 className="page-title">Bulk Upload Products</h2>

            <div className="card">
                <p className="muted" style={{ marginBottom: 10 }}>
                    Paste CSV below or choose a <strong>.csv</strong> file (Excel → Save As → CSV).
                    Required columns: <code>name, sku, category, price, quantity</code>.
                    Optional: <code>lowStockThreshold, description</code>.
                    If any row is invalid or a SKU already exists, <strong>nothing</strong> is added.
                </p>
                <div className="bulk-actions">
                    <button type="button" className="btn btn-light btn-sm" onClick={downloadTemplate}>Download template</button>
                    <button type="button" className="btn btn-light btn-sm" onClick={() => { setText(SAMPLE); handlePreview(SAMPLE); }}>Use sample</button>
                    <label className="btn btn-light btn-sm file-btn">
                        Choose CSV file
                        <input type="file" accept=".csv,text/csv" onChange={handleFile} />
                    </label>
                </div>
                <textarea
                    rows="10"
                    className="csv-input"
                    placeholder={SAMPLE}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />
                <div className="form-actions" style={{ marginTop: 12 }}>
                    <button type="button" className="btn btn-light" onClick={() => handlePreview()}>Preview</button>
                    <button type="button" className="btn btn-primary" disabled={uploading || rows.length === 0} onClick={handleUpload}>
                        {uploading ? 'Uploading...' : `Upload ${rows.length || ''} Products`}
                    </button>
                </div>
            </div>

            {errors.length > 0 && (
                <div className="error-box">
                    <strong>Nothing was added. Fix these and try again:</strong>
                    <ul>
                        {errors.map((er) => <li key={er}>{er}</li>)}
                    </ul>
                </div>
            )}

            {rows.length > 0 && (
                <div className="card table-wrap">
                    <h3>Preview ({rows.length})</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Name</th>
                                <th>SKU</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Qty</th>
                                <th>Low at</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={i}>
                                    <td>{i + 1}</td>
                                    <td>{r.name}</td>
                                    <td>{r.sku}</td>
                                    <td>{r.category}</td>
                                    <td>{isNaN(r.price) ? <span className="text-danger">invalid</span> : `₹${r.price}`}</td>
                                    <td>{isNaN(r.quantity) ? <span className="text-danger">invalid</span> : r.quantity}</td>
                                    <td>{r.lowStockThreshold ?? 10}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
