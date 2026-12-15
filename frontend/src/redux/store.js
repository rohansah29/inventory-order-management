import { applyMiddleware, combineReducers, legacy_createStore } from "redux";
import thunk from "redux-thunk";
import { userReducer } from "./userReducer";
import { productReducer } from "./productReducer";
import { orderReducer } from "./orderReducer";


const rootReducer=combineReducers({userReducer,productReducer,orderReducer})

export const store=legacy_createStore(rootReducer,applyMiddleware(thunk));
