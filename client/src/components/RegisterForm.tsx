// src/components/RegisterForm.tsx
import { useState, useContext } from "react";
import { useAuth } from "../hooks/useAuth";
import { getZxcvbn } from "../utils/zxcvbn-setup";
import AuthAlert from "./AuthAlert";
import { ColorContext } from "../providers/colorContext";

export default function RegisterForm({ onSuccess }: { onSuccess?: () => void }) {
    const colors = useContext(ColorContext);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [telefonnummer, setTelefonnummer] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordScore, setPasswordScore] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const { message, actions } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        actions.clearMessage();


        if (password !== confirmPassword) {
            setError("Passwörter stimmen nicht überein.");
            return;
        }

        try {
            await actions.register({
                firstName: firstName,
                lastName: lastName,
                email: email,
                phoneNumber: telefonnummer,
                password: password,
            });
            // Call success callback to switch back to login
            if (onSuccess) {
                onSuccess();
            }
            // Navigation and success message are handled in AuthProvider
            
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("Ein Fehler ist aufgetreten.");
            }
            console.error("Registrierung fehlgeschlagen:", err);
        }
    };

    const handlePasswordChange = (value: string) => {
        setPassword(value);

        if (!value) {
            setPasswordScore(null);
            return;
        }

        const zxcvbn = getZxcvbn();
        const result = zxcvbn(value);
        setPasswordScore(result.score);
    };

    const getPasswordStrengthLabel = () => {
        if (passwordScore === null) return null;

        if (passwordScore <= 1) {
            return { text: "Passwortstärke: Schwach", color: "text-red-600" };
        }

        if (passwordScore === 2) {
            return { text: "Passwortstärke: Mittel", color: "text-yellow-500" };
        }

        // score 3–4
        return { text: "Passwortstärke: Stark", color: "text-green-600" };
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {message && <AuthAlert message={message} />}

            {error && (
                <div className="mb-4 rounded-md bg-red-50 p-3">
                    <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
            )}

            <h2 className="text-center text-2xl font-bold">Registrieren</h2>

            <div>
                <label htmlFor="firstName">Vorname</label>
                <input
                    id="firstName"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
            </div>
            <div>
                <label htmlFor="lastName">Nachname</label>
                <input
                    id="lastName"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
            </div>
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
                <label htmlFor="telefonnummer">Telefonnummer</label>
                <input
                    id="telefonnummer"
                    type="telefonnummer"
                    value={telefonnummer}
                    onChange={(e) => setTelefonnummer(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
            </div>
            <div>
                <label htmlFor="password">Passwort</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                        handlePasswordChange(e.target.value);
                    }}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
                {(() => {
                    const strength = getPasswordStrengthLabel();
                    if (!strength) return null;
                    return <p className={`mt-1 text-sm ${strength.color}`}>{strength.text}</p>;
                })()}
            </div>
            <div>
                <label htmlFor="confirmPassword">Passwort bestätigen</label>
                <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 px-1 shadow-sm"
                />
            </div>
            <button
                type="submit"
                className="w-full rounded-md px-4 py-2 text-white"
                style={{ backgroundColor: colors.primary }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
            >
                Registrieren
            </button>
        </form>
    );
}
