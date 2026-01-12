// src/pages/LoginPage.tsx
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import LoginForm from "../components/LoginForm";
import RegisterForm from "../components/RegisterForm";

export default function LoginPage() {
    const [isLoginView, setIsLoginView] = useState(true);
    const { message, actions } = useAuth();

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100">
            <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
                {message && (
                    <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
                        {message}
                    </div>
                )}

                {isLoginView ? (
                    <>
                        <LoginForm />
                        <p className="mt-4 text-center text-sm">
                            Haben Sie noch kein Konto?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(false);
                                }}
                                className="font-medium text-indigo-600 hover:text-indigo-500"
                            >
                                Registrieren
                            </button>
                        </p>
                    </>
                ) : (
                    <>
                        <RegisterForm />
                        <p className="mt-4 text-center text-sm">
                            Haben Sie schon ein Konto?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(true);
                                }}
                                className="font-medium text-indigo-600 hover:text-indigo-500"
                            >
                                Anmelden
                            </button>
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
