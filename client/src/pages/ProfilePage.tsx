import { useEffect, useState, useContext } from "react";
import { useAuth } from "../hooks/useAuth";
import { authService } from "../services/authService";
import { getZxcvbn } from "../utils/zxcvbn-setup";
import { ColorContext } from "../providers/colorContext";

type PasswordStrength = {
    text: string;
    color: string;
};

function getPasswordStrength(
    password: string,
    errorColor: string,
    warningColor: string,
    successColor: string,
): PasswordStrength | null {
    if (!password) return null;

    const zxcvbn = getZxcvbn();
    const result = zxcvbn(password);
    const score = result.score;

    if (password.length < 8 || score <= 1) {
        return { text: "Passwortstärke: Schwach", color: errorColor };
    }

    if (score === 2) {
        return { text: "Passwortstärke: Mittel", color: warningColor };
    }

    return { text: "Passwortstärke: Stark", color: successColor };
}

export default function ProfilePage() {
    const { user, accessToken, actions } = useAuth();
    const colors = useContext(ColorContext);

    const [firstName, setFirstName] = useState(user?.firstName ?? "");
    const [lastName, setLastName] = useState(user?.lastName ?? "");
    const [email] = useState(user?.email ?? "");
    const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? "");
    
    const [imageUrl, setImageUrl] = useState(user?.imageUrl ?? "");
    const [imageFile, setImageFile] = useState<File | null>(null);

    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");
    const [passwordStrength, setPasswordStrength] = useState<PasswordStrength | null>(null);

    const [isSaving, setIsSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            setFirstName(user.firstName);
            setLastName(user.lastName);
            setPhoneNumber(user.phoneNumber ?? "");
            setImageUrl(user.imageUrl ?? "");
        }
    }, [user]);

    if (!user || !accessToken) {
        return null; 
    }

    const handlePasswordChange = (value: string) => {
        setNewPassword(value);
        const strength = getPasswordStrength(value, colors.error, colors.warning, colors.success);
        setPasswordStrength(strength);
        if (!value) {
            setConfirmNewPassword("");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            // Erstelle eine temporäre URL für die Vorschau
            setImageUrl(URL.createObjectURL(file)); 
        }
    };

    const handleDiscard = () => {
        if (!user) return;
        setFirstName(user.firstName);
        setLastName(user.lastName);
        setPhoneNumber(user.phoneNumber ?? "");
        setImageUrl(user.imageUrl ?? "");
        setImageFile(null);
        setNewPassword("");
        setConfirmNewPassword("");
        setPasswordStrength(null);
        setSuccessMessage(null);
        setErrorMessage(null);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        setIsSaving(true);
        setSuccessMessage(null);
        setErrorMessage(null);

        if (newPassword && newPassword !== confirmNewPassword) {
            setErrorMessage("Die neuen Passwörter stimmen nicht überein.");
            setIsSaving(false);
            return;
        }

        try {
            const updated = await authService.updateUser(user.id, accessToken, {
                firstName,
                lastName,
                phoneNumber: phoneNumber || undefined,
                imageUrl: imageUrl || undefined, 
                imageFile: imageFile || undefined,
            });

            if (newPassword) {
                await authService.changePassword(user.id, accessToken, newPassword);
            }

            actions.updateUserInContext(updated);

            setSuccessMessage("Änderungen wurden erfolgreich gespeichert.");
            setImageFile(null);
            setNewPassword("");
            setConfirmNewPassword("");
            setPasswordStrength(null);
        } catch (err) {
            setErrorMessage("Fehler beim Speichern der Änderungen.");
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <h1 className="text-2xl font-bold">Profil</h1>

            {successMessage && (
                <div
                    className="rounded-md p-3 text-sm"
                    style={{
                        backgroundColor: colors.success + "20",
                        color: colors.success,
                    }}
                >
                    {successMessage}
                </div>
            )}

            {errorMessage && (
                <div
                    className="rounded-md p-3 text-sm"
                    style={{ backgroundColor: colors.error + "20", color: colors.error }}
                >
                    {errorMessage}
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* Avatar + Datei Upload */}
                <div className="flex items-center gap-4">
                    <div className="relative">
                        {imageUrl ? (
                            <img
                                src={imageUrl}
                                alt={`${firstName} ${lastName}`}
                                className="h-20 w-20 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-300 text-2xl font-semibold text-gray-700">
                                {firstName?.[0] ?? "U"}
                            </div>
                        )}
                    </div>
                    <div className="flex-1">
                        <input
                            id="imageFile"
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden" 
                        />

                        <div className="flex flex-col gap-2">
                            <span className="block text-sm font-medium text-gray-700">
                                Profilbild
                            </span>
                            
                            <div className="flex items-center gap-3">
                                <label
                                    htmlFor="imageFile"
                                    className="cursor-pointer rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 active:bg-gray-100"
                                >
                                    Datei auswählen
                                </label>

                                {imageFile && (
                                    <span className="text-sm text-gray-500 max-w-50 truncate">
                                        {imageFile.name}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Persönliche Daten */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label
                            htmlFor="firstName"
                            className="block text-sm font-medium text-gray-700"
                        >
                            Vorname
                        </label>
                        <input
                            id="firstName"
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="mt-1 block w-full rounded-md border-gray-300 px-2 py-1 shadow-sm"
                            required
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="lastName"
                            className="block text-sm font-medium text-gray-700"
                        >
                            Nachname
                        </label>
                        <input
                            id="lastName"
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="mt-1 block w-full rounded-md border-gray-300 px-2 py-1 shadow-sm"
                            required
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            E-Mail
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            disabled
                            className="mt-1 block w-full rounded-md border-gray-300 bg-gray-100 px-2 py-1 shadow-sm"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="phoneNumber"
                            className="block text-sm font-medium text-gray-700"
                        >
                            Telefonnummer
                        </label>
                        <input
                            id="phoneNumber"
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="mt-1 block w-full rounded-md border-gray-300 px-2 py-1 shadow-sm"
                            placeholder="+49 123 456789"
                        />
                    </div>
                </div>

                {/* Passwort ändern */}
                <div>
                    <label
                        htmlFor="newPassword"
                        className="block text-sm font-medium text-gray-700"
                    >
                        Neues Passwort
                    </label>
                    <input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(e) => handlePasswordChange(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 px-2 py-1 shadow-sm"
                        placeholder="Leer lassen, um das Passwort nicht zu ändern"
                    />
                    {passwordStrength && (
                        <p className={`mt-1 text-sm ${passwordStrength.color}`}>
                            {passwordStrength.text}
                        </p>
                    )}

                    {newPassword && (
                        <div className="mt-3">
                            <label
                                htmlFor="confirmNewPassword"
                                className="block text-sm font-medium text-gray-700"
                            >
                                Neues Passwort wiederholen
                            </label>
                            <input
                                id="confirmNewPassword"
                                type="password"
                                value={confirmNewPassword}
                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 px-2 py-1 shadow-sm"
                            />
                        </div>
                    )}
                </div>

                {/* Buttons */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={handleDiscard}
                        className="rounded-md border px-4 py-2 text-sm font-medium cursor-pointer"
                        style={{
                            borderColor: colors.border,
                            color: colors.contentText,
                            backgroundColor: "#ffffff",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = colors.hover)}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                    >
                        Änderungen verwerfen
                    </button>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-70 cursor-pointer"
                        style={{ backgroundColor: colors.primary }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                    >
                        {isSaving ? "Speichern..." : "Änderungen übernehmen"}
                    </button>
                </div>
            </form>
        </div>
    );
}