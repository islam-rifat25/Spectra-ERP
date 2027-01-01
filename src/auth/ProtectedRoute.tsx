import {
    Navigate,
    Outlet
} from "react-router-dom";

import { useAuth } from "./AuthContext";

export default function ProtectedRoute() {

    const {
        user,
        loading
    } = useAuth();

    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#17191B",
                    color: "#fff",
                    fontSize: "20px"
                }}
            >
                Loading Spectra ERP...
            </div>
        );

    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }

    return <Outlet />;

}