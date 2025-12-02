export default function Projects() {
    let task = [

    ]

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Kanban-board</h2>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">Offen</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                </div>
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">In Bearbeitung</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                </div>
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">Erledigt</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                </div>
            </div>
        </div>
    )
}