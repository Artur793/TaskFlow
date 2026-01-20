// src/components/LoginForm.tsx
import { useState, useContext } from "react";
import { useAuth } from "../hooks/useAuth";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import AuthAlert from "./AuthAlert";
import { ColorContext } from "../providers/colorContext";

export default function LoginForm() {
    const colors = useContext(ColorContext);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { message, actions } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        actions.clearMessage();

        try {
            await actions.login({ email, password });
            // Navigation is handled inside AuthProvider
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("Ein Fehler ist aufgetreten.");
            }
            console.error("Login fehlgeschlagen:", err);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {message && <AuthAlert message={message} />}

            {error && (
                <div className="mb-4 rounded-md bg-red-50 p-3">
                    <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
            )}

            <h2 className="text-center text-2xl font-bold">Anmeldung</h2>

            <div>
                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
            </div>
            <div>
                <label htmlFor="password">Passwort</label>
                <div className="relative mt-1">
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="block w-full rounded-md border-gray-300 px-1 pr-10 shadow-sm"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 hover:text-gray-700"
                        aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                    >
                        {showPassword ? (
                            <EyeSlashIcon className="h-5 w-5" />
                        ) : (
                            <EyeIcon className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>
            <button
                type="submit"
                className="w-full rounded-md px-4 py-2 text-white"
                style={{ backgroundColor: colors.primary }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
            >
                Einloggen
            </button>
        </form>
    );
}
