import React from 'react'
import { useSelector } from 'react-redux'
import Navbar from './components/Navbar'
import Toast from './components/Toast'
import AllRoutes from './routes/AllRoutes'

export default function App() {
  const { isAuth } = useSelector((store) => store.userReducer)

  return (
    <div>
      {isAuth && <Navbar />}
      <div className="container">
        <AllRoutes />
      </div>
      <Toast />
    </div>
  )
}
