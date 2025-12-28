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
                    <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-800">
                        {message}
                    </div>
                )}

                {isLoginView ? (
                    <>
                        <LoginForm />
                        <p className="mt-4 text-center text-sm">
                            No account yet?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(false);
                                }}
                                className="font-medium text-indigo-600 hover:text-indigo-500"
                            >
                                Register
                            </button>
                        </p>
                    </>
                ) : (
                    <>
                        <RegisterForm />
                        <p className="mt-4 text-center text-sm">
                            Already have an account?{" "}
                            <button
                                onClick={() => {
                                    actions.clearMessage();
                                    setIsLoginView(true);
                                }}
                                className="font-medium text-indigo-600 hover:text-indigo-500"
                            >
                                Login
                            </button>
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
