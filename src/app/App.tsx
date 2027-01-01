import {
    RouterProvider
} from "react-router-dom";

import {
    Toaster
} from "react-hot-toast";

import router
    from "./router";

import {
    AuthProvider
} from "../auth/AuthContext";

export default function App() {

    console.log("APP RENDER");

    return (

        <AuthProvider>

            <RouterProvider
                router={router}
            />

            <Toaster
                position="top-right"
                reverseOrder={false}
            />

        </AuthProvider>

    );

}