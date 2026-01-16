import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Store } from "@/states/store";

interface PrivateRoutesProps {
  children: React.ReactNode;
}

export const PrivateRoutes = (props: PrivateRoutesProps) => {
  const { children } = props;

  const token = Store.getState().auths.token;
  const location = useLocation();

  if (!token || token === null) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  return children;
};
