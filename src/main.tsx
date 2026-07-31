 
import { createRoot } from "react-dom/client";

import "./index.css";
import { QueryClientProvider } from "react-query";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { PersistGate } from "redux-persist/integration/react";

import App from "./App.tsx";
import { queryClient } from "./config";
import { persistor, Store } from "./states/store";

import 'leaflet/dist/leaflet.css';

createRoot(document.getElementById("root")!).render(
  <Provider store={Store}>
    <QueryClientProvider client={queryClient}>
      <PersistGate loading={null} persistor={persistor}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </PersistGate>
    </QueryClientProvider>
  </Provider>
);
