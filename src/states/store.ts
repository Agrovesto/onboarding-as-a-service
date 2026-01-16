import { combineReducers, configureStore, Reducer } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";

import { persistReducer, persistStore } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { authReducer } from "./slices/authReducer";
import { businessReducer } from "./slices/businessReducer";

const persistConfig = {
  key: "root",
  version: 1,
  storage,
  whitelist: ["auths", "business"],
};

const appReducer = combineReducers({
  // all reducers here
  auths: authReducer,
  business: businessReducer,
});

const persistedAuthReducer = persistReducer(persistConfig, appReducer);

const rootReducer: Reducer = (state, action) => {
  if (action.type === "auths/reset") {
    storage.removeItem("persist:root");

    state = {};
  }
  return persistedAuthReducer(state, action);
};

export const Store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => 
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

setupListeners(Store.dispatch);
export const persistor = persistStore(Store);

export type RootState = ReturnType<typeof Store.getState>;
export type AppDispatch = typeof Store.dispatch;
