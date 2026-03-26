 
 
import { Route, Routes } from "react-router-dom";

import { agentDashboardRoutes } from '@/data/agentDashboard';
import { farmerDashboardRoutes } from '@/data/farmerDashboard';
import { membershipDashboardRoutes } from '@/data/membershipDashboard';
import { organizationDashboardRoutes } from '@/data/organizationDashboard';
import { useAppSelector } from '@/hooks/useRedux';
import DashboardLayout from '@/layouts/Dashboard';
import { selectRoles } from '@/states/slices/authReducer';
import { getSuperRole, UserType } from '@/utils/functions/Enums';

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

              case UserType.MEMBERSHIP:
                return membershipDashboardRoutes.map((route, index) => (
                  <Route key={index} path={route.path} element={<route.element />} />
                ));

              case UserType.ORGANIZATION:
                return organizationDashboardRoutes.map((route, index) => (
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
