import axios from "axios"
import { GET_ORDERS_SUCCESS, ORDER_FAILURE, ORDER_REQUEST } from "./actionType"
import { BASE_URL, getHeaders } from "./api"
import { logout } from "./userAction"

// params -> { page, limit, status, search }
export const getOrders=(params={})=>(dispatch)=>{
    dispatch({type:ORDER_REQUEST})
    return axios
      .get(`${BASE_URL}/orders`, { ...getHeaders(), params })
      .then((res) => {
        dispatch({ type: GET_ORDERS_SUCCESS, payload: res.data });
        return res;
      })
      .catch((error) => {
        dispatch({ type: ORDER_FAILURE });
        if(error?.response?.status===401){
            dispatch(logout())
        }
        throw error;
      });
}

// obj -> { customerName, customerEmail, items:[{productID, quantity}] }
export const createOrder=(obj)=>()=>{
    return axios.post(`${BASE_URL}/orders`, obj, getHeaders())
}

// status -> "completed" | "cancelled"
export const updateOrderStatus=(id,status)=>()=>{
    return axios.patch(`${BASE_URL}/orders/${id}/status`, { status }, getHeaders())
}
