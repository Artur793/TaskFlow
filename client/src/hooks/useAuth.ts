import React from "react";
import { authContext } from "../providers/authContext";

export const useAuth = () => {
    const context = React.useContext(authContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
