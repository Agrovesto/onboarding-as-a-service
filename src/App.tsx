/* eslint-disable react/react-in-jsx-scope */
import "./App.css";
import { Navigate, Route, Routes } from "react-router-dom";

import NotFound from "./components/ui/notfound";
import { Agent, Login, SignUp } from "./features/AuthPages";
import { useAppSelector } from "./hooks";
import { globalLoading } from "./states/slices/authReducer";
import { Toaster } from "react-hot-toast";
import MainRoutes from "./Routes";
import { PrivateRoutes } from "./Routes/private";
//import HomePage from "./features/LandingPage/HomePage";
import OrgSignUp from "./features/AuthPages/OrgSignUp";
import Cooperative from "./features/AuthPages/cooperative";
import SplashScreen from "./features/AuthPages/SplashScreen";
import ResetPassword from "./features/AuthPages/ResetPassword";
import ForgotPassword from "./features/AuthPages/ForgotPassword";
function App() {
  const isLoading = useAppSelector(globalLoading);
  return (
    <>
      <Routes>
        <Route
          element={
            <PrivateRoutes>
              <MainRoutes />
            </PrivateRoutes>
          }
          path="/*"
        />
        {/* <Route path="/*" element={<Login />} /> */}
        {/* <Route path="/" element={<Login />} />  */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/organization" element={<OrgSignUp />} />
        <Route path="/auth/cooperative" element={<Cooperative />} />
        <Route path="/auth/agent" element={<Agent />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        {/* <Route path="/" element={<HomePage />} /> */}
        <Route path="/" element={<SplashScreen />} /> 
        <Route path="*" element={<NotFound />} />

        <Route element={<Navigate replace to="/" />} path="/" />
      </Routes>
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="w-10 h-10 border-t-transparent border-b-transparent border-r-transparent border-l-green-500 border-4 rounded-full animate-spin"></div>
        </div>
      )}
      <Toaster position="top-right" reverseOrder={false} />
    </>
  );
}

export default App;
