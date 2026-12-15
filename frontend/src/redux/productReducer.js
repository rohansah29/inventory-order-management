import {
  GET_CATEGORIES_SUCCESS,
  GET_PRODUCTS_SUCCESS,
  PRODUCT_FAILURE,
  PRODUCT_REQUEST,
} from "./actionType";

const initialState = {
  isloading: false,
  isError: false,
  products: [],
  categories: [],
  total: 0,
  page: 1,
  totalPages: 1,
};

export const productReducer = (state = initialState, { type, payload }) => {
  switch (type) {
    case PRODUCT_REQUEST: {
      return {
        ...state,
        isloading: true,
        isError: false,
      };
    }
    case PRODUCT_FAILURE: {
      return {
        ...state,
        isloading: false,
        isError: true,
      };
    }
    case GET_PRODUCTS_SUCCESS: {
      return {
        ...state,
        isloading: false,
        isError: false,
        products: payload.products,
        total: payload.total,
        page: payload.page,
        totalPages: payload.totalPages,
      };
    }
    case GET_CATEGORIES_SUCCESS: {
      return {
        ...state,
        categories: payload,
      };
    }
    default: {
      return state;
    }
  }
};
