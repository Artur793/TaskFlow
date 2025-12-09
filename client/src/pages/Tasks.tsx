import { Link } from 'react-router-dom'

export default function Projects() {
    const id = 0;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl fon font-bold text-gray-900">Tasks</h1>
            </div>

            <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Projekt: Webdesign</h2>
            </div>

            <div className="flex flex-col gap-4">
                <Link to={`/task/${id}`}>
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">Website Design</h3>
                        <div className="grid lg:grid-cols-2 lg:grid-rows-2 bg: w-3/4 ">
                            <div className="text-bg text-gray-500">Status: </div>
                            <div className="text-bg font-semibold text-gray-900">In Bearbeitung</div>
                            <div className="text-bg text-gray-500">Autor:</div>
                            <div className="text-bg font-semibold text-gray-900">Max Mustermann</div>
                        </div>  

                        <div>
                            <div className="text-bg text-gray-500 md-0">Beschreibung: </div>
                            <div className="text-bg font-semibold text-gray-900">Hier können Sie alle Details eingeben</div>
                        </div>
                    </div>
                </Link>

                <Link to={`/task/${id}`}>
                    <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">Website Design</h3>
                        <div className="grid lg:grid-cols-2 lg:grid-rows-2 bg: w-3/4 ">
                            <div className="text-bg text-gray-500">Status: </div>
                            <div className="text-bg font-semibold text-gray-900">In Bearbeitung</div>
                            <div className="text-bg text-gray-500">Autor:</div>
                            <div className="text-bg font-semibold text-gray-900">Max Mustermann</div>
                        </div>  

                        <div>
                            <div className="text-bg text-gray-500 md-0">Beschreibung: </div>
                            <div className="text-bg font-semibold text-gray-900">Hier können Sie alle Details eingeben</div>
                        </div>
                    </div>
                </Link>

                <div className="px-3">
                    <hr className="border-t  border-gray-300 my-5"></hr> 
                </div>

                <div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Projekt: Desktopdesign</h2>
                </div>


                <Link to={`/task/${id}`}>
                    <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">Handy App Entwicklung</h3>
                        <div className="grid lg:grid-cols-2 lg:grid-rows-2 bg: w-3/4 ">
                            <div className="text-bg text-gray-500">Status: </div>
                            <div className="text-bg font-semibold text-gray-900">Abgeschlossen</div>
                            <div className="text-bg text-gray-500">Autor:</div>
                            <div className="text-bg font-semibold text-gray-900">Max Mustermann</div>
                        </div>  

                        <div>
                            <div className="text-bg text-gray-500 md-0">Beschreibung: </div>
                            <div className="text-bg font-semibold text-gray-900">Hier können Sie alle Details eingeben</div>
                        </div>
                    </div>
                </Link>
            </div>
        </div>
    )
}