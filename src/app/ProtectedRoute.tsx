import {
    ReactNode,
} from "react";

import {
    Navigate,
} from "react-router-dom";

import {
    useAuth,
} from "../auth/AuthContext";

interface ProtectedRouteProps {

    children: ReactNode;

}

export default function ProtectedRoute({

    children,

}: ProtectedRouteProps) {

    const {

        user,

        loading,

    } = useAuth();

    if (loading) {

        return (

            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100vh",
                    fontSize: "18px",
                    fontWeight: 600,
                }}
            >
                Loading...
            </div>

        );

    }

    if (!user) {

        return <Navigate to="/login" replace />;

    }

    return <>{children}</>;

}