/* eslint-disable no-fallthrough */
/* eslint-disable react/react-in-jsx-scope */
import { Route, Routes } from "react-router-dom";

import { agentDashboardRoutes } from "@/data/agentDashboard";
import DashboardLayout from "@/layouts/Dashboard";
import { selectRoles } from "@/states/slices/authReducer";
import { useAppSelector } from "@/hooks/useRedux";
import { getSuperRole, UserType } from "@/utils/functions/Enums";
import { farmerDashboardRoutes } from "@/data/farmerDashboard";

const MainRoutes = () => {
  const roles = useAppSelector(selectRoles);


  return (
    <div>
      <DashboardLayout>
        <Routes>
          {(() => {
            const superRole = getSuperRole(roles);
//console.log('super role', superRole);
            switch (superRole) {
              case UserType.AGENT:                
                return agentDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));
              
              case UserType.FARMER:
                return farmerDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

              default:
                // Other user types can sign up but don't have dashboard access
                return null;
            }
          })()}
        </Routes>

      </DashboardLayout>
    </div>
  );
};

export default MainRoutes;
