// src/pages/Homepage.tsx
export default function Homepage() {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Willkommen bei Taskflow</h2>
          <p className="mt-2 text-lg text-gray-600">
            Dein Team- und Projektmanagement-Tool
          </p>
        </div>
  
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="text-2xl font-bold text-blue-600">12</div>
            <div className="text-sm text-gray-600">Offene Aufgaben</div>
          </div>
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="text-2xl font-bold text-green-600">5</div>
            <div className="text-sm text-gray-600">Aktive Projekte</div>
          </div>
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="text-2xl font-bold text-purple-600">8</div>
            <div className="text-sm text-gray-600">Teammitglieder</div>
          </div>
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="text-2xl font-bold text-orange-600">3</div>
            <div className="text-sm text-gray-600">Fällige Deadlines</div>
          </div>
        </div>
  
        <div className="rounded-lg bg-white p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-900">Letzte Aktivitäten</h3>
          <p className="mt-2 text-gray-600">Noch keine Aktivitäten vorhanden.</p>
        </div>
      </div>
    );
  }