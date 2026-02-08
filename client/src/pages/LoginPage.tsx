// src/pages/LoginPage.tsx
import { useState, useContext } from "react";
import { useAuth } from "../hooks/useAuth";
import LoginForm from "../components/LoginForm";
import RegisterForm from "../components/RegisterForm";
import { ColorContext } from "../providers/colorContext";

export default function LoginPage() {
    const [isLoginView, setIsLoginView] = useState(true);
    const { actions } = useAuth();
    const colors = useContext(ColorContext);

    return (
        <div
            className="flex min-h-screen items-center justify-center"
            style={{ backgroundColor: colors.pageBg }}
        >
            <div
                className="w-full max-w-md rounded-lg p-8 shadow-md"
                style={{ backgroundColor: "#ffffff" }}
            >
                {isLoginView ? (
                    <>
                        <LoginForm />
                        <p
                            className="mt-4 text-center text-sm"
                            style={{ color: colors.contentText }}
                        >
                            Haben Sie noch kein Konto?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(false);
                                }}
                                className="font-medium hover:opacity-80"
                                style={{ color: colors.primary }}
                            >
                                Registrieren
                            </button>
                        </p>
                    </>
                ) : (
                    <>
                        <RegisterForm onSuccess={() => setIsLoginView(true)} />
                        <p
                            className="mt-4 text-center text-sm"
                            style={{ color: colors.contentText }}
                        >
                            Haben Sie schon ein Konto?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(true);
                                }}
                                className="font-medium hover:opacity-80"
                                style={{ color: colors.primary }}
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
