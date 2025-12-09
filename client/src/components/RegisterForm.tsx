// src/components/RegisterForm.tsx
import { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';

export default function RegisterForm() {
    const [vorname, setVorname] = useState('');
    const [nachname, setNachname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const { actions } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); // Vorherigen Fehler zurücksetzen
    
    try {
        await actions.register({ vorname, nachname, email, password });
        // Navigation wird vom AuthProvider übernommen
    } catch (err) {
        // 2. Fehler im Zustand speichern, damit er angezeigt werden kann
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Ein unbekannter Fehler ist aufgetreten.');
        }
        console.error("Registrierung fehlgeschlagen:", err);
      }
    };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-center text-2xl font-bold">Registrieren</h2>

        {/* 3. Fehlermeldung im Formular anzeigen */}
        {error && (
         <div className="rounded-md bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{error}</p>
         </div>
        )}

      <div>
      <label htmlFor="vorname">Vorname</label>
        <input
          id="vorname"
          type="text"
          value={vorname}
          onChange={(e) => setVorname(e.target.value)}
          required
          className="mt-1 block w-full px-1 rounded-md border-gray-300 shadow-sm"
        />
      </div>
      <div>
      <label htmlFor="nachname">Nachname</label>
        <input
          id="nachname"
          type="text"
          value={nachname}
          onChange={(e) => setNachname(e.target.value)}
          required
          className="mt-1 block w-full px-1 rounded-md border-gray-300 shadow-sm"
        />
      </div>
      <div>
      <label htmlFor="email">E-Mail</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="mt-1 block w-full px-1 rounded-md border-gray-300 shadow-sm"
        />
      </div>
      <div>
        <label htmlFor="password">Passwort</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mt-1 block w-full px-1 rounded-md border-gray-300 shadow-sm"
        />
      </div>
      <button
        type="submit"
        className="w-full rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
      >
        Registrieren
      </button>
    </form>
  );
}