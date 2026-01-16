/* eslint-disable no-fallthrough */
/* eslint-disable react/react-in-jsx-scope */
import { Route, Routes } from "react-router-dom";

import { businessDashboardRoutes } from "@/data/businessDashboard";
import { agentDashboardRoutes } from "@/data/agentDashboard";
import DashboardLayout from "@/layouts/Dashboard";
import { selectRoles } from "@/states/slices/authReducer";
import { useAppSelector } from "@/hooks/useRedux";
import { getSuperRole, UserType } from "@/utils/functions/Enums";
import { financeRoutes } from "@/data/financeDashboard";
import { farmerDashboardRoutes } from "@/data/farmerDashboard";
import { cooperativeDashboardRoutes } from "@/data/cooperativeDashboard";
import { operationsRoutes } from "@/data/operationDashboard";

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
              case UserType.BUSINESS:
              case UserType.ADMIN:
                 case UserType.ORGANIZATION:
                return businessDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

              case UserType.AGENT:                
              case UserType.WAREHOUSE:
              case UserType.OPERATION:
                
              case UserType.FIELD:
                return agentDashboardRoutes.map((route, index) => (

                  <Route key={index} path={route.path} element={<route.element />} />
                ));
              case UserType.COOPERATIVE:
                return cooperativeDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));
              case UserType.FARMER:
                return farmerDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

       
              case UserType.SALES:
              case UserType.SUPERVISOR:
                return operationsRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

              case UserType.FINANCE:
                return financeRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

              default:
                return null;
            }
          })()}
        </Routes>

      </DashboardLayout>
    </div>
  );
};

export default MainRoutes;
