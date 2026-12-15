import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import Signup from '../pages/Signup'
import Dashboard from '../pages/Dashboard'
import Products from '../pages/Products'
import ProductForm from '../pages/ProductForm'
import BulkUpload from '../pages/BulkUpload'
import CreateOrder from '../pages/CreateOrder'
import Orders from '../pages/Orders'
import PrivateRoute from '../components/PrivateRoute'

export default function AllRoutes() {
  return (
    <div>
      <Routes>
        <Route path='/' element={<Login/>}/>
        <Route path='/signup' element={<Signup/>}/>
        <Route path='/dashboard' element={<PrivateRoute><Dashboard/></PrivateRoute>}/>
        <Route path='/products' element={<PrivateRoute><Products/></PrivateRoute>}/>
        <Route path='/products/new' element={<PrivateRoute role="admin"><ProductForm/></PrivateRoute>}/>
        <Route path='/products/bulk' element={<PrivateRoute role="admin"><BulkUpload/></PrivateRoute>}/>
        <Route path='/products/edit/:id' element={<PrivateRoute role="admin"><ProductForm/></PrivateRoute>}/>
        <Route path='/orders' element={<PrivateRoute><Orders/></PrivateRoute>}/>
        <Route path='/orders/new' element={<PrivateRoute><CreateOrder/></PrivateRoute>}/>
        <Route path='*' element={<Navigate to="/"/>}/>
      </Routes>
    </div>
  )
}
