import axios from "axios"
import { GET_CATEGORIES_SUCCESS, GET_PRODUCTS_SUCCESS, PRODUCT_FAILURE, PRODUCT_REQUEST } from "./actionType"
import { BASE_URL, getHeaders } from "./api"
import { logout } from "./userAction"

// token expired -> logout
const handleAuthError=(error,dispatch)=>{
    if(error?.response?.status===401){
        dispatch(logout())
    }
}

// params -> { page, limit, search, category, lowStock }
export const getProducts=(params={})=>(dispatch)=>{
    dispatch({type:PRODUCT_REQUEST})
    return axios
      .get(`${BASE_URL}/products`, { ...getHeaders(), params })
      .then((res) => {
        dispatch({ type: GET_PRODUCTS_SUCCESS, payload: res.data });
        return res;
      })
      .catch((error) => {
        dispatch({ type: PRODUCT_FAILURE });
        handleAuthError(error,dispatch)
        throw error;
      });
}

export const getCategories=()=>(dispatch)=>{
    return axios
      .get(`${BASE_URL}/products/categories`, getHeaders())
      .then((res) => {
        dispatch({ type: GET_CATEGORIES_SUCCESS, payload: res.data.categories });
      })
      .catch((error) => {
        handleAuthError(error,dispatch)
      });
}

export const getProductById=(id)=>()=>{
    return axios.get(`${BASE_URL}/products/${id}`, getHeaders())
}

export const addProduct=(obj)=>()=>{
    return axios.post(`${BASE_URL}/products`, obj, getHeaders())
}

export const updateProduct=(id,obj)=>()=>{
    return axios.patch(`${BASE_URL}/products/${id}`, obj, getHeaders())
}

export const bulkAddProducts=(products)=>()=>{
    return axios.post(`${BASE_URL}/products/bulk`, { products }, getHeaders())
}

export const restockProduct=(id,quantity)=>()=>{
    return axios.patch(`${BASE_URL}/products/${id}/restock`, { quantity }, getHeaders())
}

export const deleteProduct=(id)=>()=>{
    return axios.delete(`${BASE_URL}/products/${id}`, getHeaders())
}
