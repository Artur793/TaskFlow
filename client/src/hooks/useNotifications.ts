import React from "react";
import { NotificationContext } from "../providers/NotificationContext.tsx";

export function useNotifications() {
    const ctx = React.useContext(NotificationContext);
    if (!ctx) {
        throw new Error("useNotifications must be used within NotificationProvider");
    }
    return ctx;
}
