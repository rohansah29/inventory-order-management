import {
  LOGIN_FAILURE,
  LOGIN_REQUEST,
  LOGIN_SUCCESS,
  LOGOUT,
  SIGNUP_SUCCESS,
} from "./actionType";

const savedToken = localStorage.getItem("token") || "";
let savedUser = null;
try {
  savedUser = JSON.parse(localStorage.getItem("user"));
} catch (e) {
  savedUser = null;
}

const initialState = {
  isloading: false,
  isError: false,
  isAuth: !!savedToken,
  token: savedToken,
  user: savedUser,
};

export const userReducer = (state = initialState, { type, payload }) => {
  switch (type) {
    case LOGIN_FAILURE: {
      return {
        ...state,
        isloading: false,
        isError: true,
        isAuth: false,
        token: "",
        user: null,
      };
    }
    case LOGIN_REQUEST: {
      return {
        ...state,
        isloading: true,
        isError: false,
      };
    }
    case LOGIN_SUCCESS: {
      if (payload) {
        return {
          ...state,
          isloading: false,
          isError: false,
          isAuth: true,
          token: payload.token,
          user: payload.user,
        };
      }
      return state;
    }
    case SIGNUP_SUCCESS: {
      return {
        ...state,
        isloading: false,
        isError: false,
      };
    }
    case LOGOUT: {
      return {
        ...state,
        isloading: false,
        isError: false,
        isAuth: false,
        token: "",
        user: null,
      };
    }
    default: {
      return state;
    }
  }
};
