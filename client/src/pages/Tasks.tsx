export default function Tasks() {
    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Aufgabe Details</h2>
            </div>

            <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                <h3 className="text-xl font-semibold text-gray-900">Title: Landing Page Design</h3>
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

                <div>
                    <div className="text-bg text-gray-500 md-0">description: </div>
                    <div className="text-bg font-semibold text-gray-900">Hier können alle Detail eingeben</div>
                </div>

                <hr className="border-t border-gray-300 my-4"></hr>
                <div className="flex flex-col gap-4">
                    <div className="text-bg text-gray-500">Kommentare: </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Benutzer 1: Dies ist ein Kommentar
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Benutzer 2: Dies ist ein Kommentar
                    </div>
                </div>
            </div>
        </div>
    )
}