import {
  GET_ORDERS_SUCCESS,
  ORDER_FAILURE,
  ORDER_REQUEST,
} from "./actionType";

const initialState = {
  isloading: false,
  isError: false,
  orders: [],
  total: 0,
  page: 1,
  totalPages: 1,
};

export const orderReducer = (state = initialState, { type, payload }) => {
  switch (type) {
    case ORDER_REQUEST: {
      return {
        ...state,
        isloading: true,
        isError: false,
      };
    }
    case ORDER_FAILURE: {
      return {
        ...state,
        isloading: false,
        isError: true,
      };
    }
    case GET_ORDERS_SUCCESS: {
      return {
        ...state,
        isloading: false,
        isError: false,
        orders: payload.orders,
        total: payload.total,
        page: payload.page,
        totalPages: payload.totalPages,
      };
    }
    default: {
      return state;
    }
  }
};
