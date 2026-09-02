import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import authApis from "@/services/auth/authApis";
import { logout } from "@/states/slices/authReducer";

export const useLogout = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await authApis.logout();
        } catch (error) {
            console.error("Logout request failed:", error);
        } finally {
            dispatch(logout());
            void navigate("/login");
        }
    };

    return handleLogout;
};