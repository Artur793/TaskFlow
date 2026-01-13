// src/components/AuthAlert.tsx
import type { AuthMessage } from "../providers/AuthProvider";

interface AuthAlertProps {
    message: AuthMessage;
}

export default function AuthAlert({ message }: AuthAlertProps) {
    if (!message) return null;

    const isSuccess = message.type === "success";
    const bgClass = isSuccess ? "bg-green-50" : "bg-red-50";
    const textClass = isSuccess ? "text-green-800" : "text-red-800";

    return (
        <div className={`mb-4 rounded-md ${bgClass} p-3`}>
            <p className={`text-sm font-medium ${textClass}`}>{message.text}</p>
        </div>
    );
}
