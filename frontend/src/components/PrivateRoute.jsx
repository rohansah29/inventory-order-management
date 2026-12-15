import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

// role prop -> only that role can open the page
export default function PrivateRoute({ children, role }) {
  const { isAuth, user } = useSelector((store) => store.userReducer)

  if (!isAuth) {
    return <Navigate to="/" />
  }
  if (role && user?.role !== role) {
    return <Navigate to="/dashboard" />
  }
  return children
}
