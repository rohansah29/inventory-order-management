import axios from "axios"
import { LOGIN_FAILURE, LOGIN_REQUEST, LOGIN_SUCCESS, LOGOUT, SIGNUP_SUCCESS } from "./actionType"
import { BASE_URL } from "./api"

export const loginReq=()=>{
    return {type:LOGIN_REQUEST}
}

export const loginSuc=(payload)=>{
    return {type:LOGIN_SUCCESS,payload:payload}
}

export const loginErr=()=>{
    return {type:LOGIN_FAILURE}
}

export const logout=()=>{
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    return {type:LOGOUT}
}

// returns the axios promise so the page can show toast + navigate
export const signup = (obj) => (dispatch) => {
    dispatch(loginReq())
    return axios
      .post(`${BASE_URL}/users/register`, obj)
      .then((res) => {
        dispatch({ type: SIGNUP_SUCCESS });
        return res;
      })
      .catch((error) => {
        dispatch(loginErr())
        throw error;
      });}

export const login=(obj)=>(dispatch)=>{
    dispatch(loginReq())
    return axios
      .post(`${BASE_URL}/users/login`, obj)
      .then((res) => {
        localStorage.setItem("token", res.data.token)
        localStorage.setItem("user", JSON.stringify(res.data.user))
        dispatch(loginSuc({ token: res.data.token, user: res.data.user }))
        return res;
      })
      .catch((error) => {
        dispatch(loginErr())
        throw error;
      });
}
