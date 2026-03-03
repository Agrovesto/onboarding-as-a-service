import { NavigateFunction } from "react-router-dom";

import { UserType, userTypeRoutes } from "./Enums";

export const handleNavigation = (userType: string, navigate: NavigateFunction) => {
  const path = userTypeRoutes[userType as UserType] || "/";
  
  void navigate(path);
};
