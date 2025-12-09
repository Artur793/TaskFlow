import { useParams } from "react-router-dom"

export default function Project() {
    const { id } = useParams();
    const task = [

    ]

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Project</h2>
            </div>

            <div className="grid lg:grid-cols-2 lg:grid-rows-4 bg: w-3/4 ">
                <div className="text-bg text-gray-500">Status: </div>
                <div className="text-bg font-semibold text-gray-900">In Bearbeitung</div>
                <div className="text-bg text-gray-500">Zugewiesen an:</div>
                <div className="text-bg font-semibold text-gray-900">Anna</div>
                <div className="text-bg text-gray-500">Fällig am:</div>
                <div className="text-bg font-semibold text-gray-900">10.12.2025</div>
                <div className="text-bg text-gray-500">Prorität</div>
                <div className="text-bg font-semibold text-gray-900">Hoch</div>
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
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 4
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