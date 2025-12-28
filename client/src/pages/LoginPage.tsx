// src/pages/LoginPage.tsx
import { useState } from "react";
import LoginForm from "../components/LoginForm";
import RegisterForm from "../components/RegisterForm";

export default function LoginPage() {
    const [isLoginView, setIsLoginView] = useState(true);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100">
            <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
                {isLoginView ? (
                    <>
                        <LoginForm />
                        <p className="mt-4 text-center text-sm">
                            No account yet?{" "}
                            <button
                                onClick={() => setIsLoginView(false)}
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
                                onClick={() => setIsLoginView(true)}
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
