import { Link } from 'react-router-dom'

export default function Projects() {
    let id = 0;

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Projecten</h2>
            </div>

            <div className="flex flex-col gap-4">
                <Link to={`/project/${id}`}>
                    <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">Title: Landing Page Design</h3>
                        <div className="grid lg:grid-cols-2 lg:grid-rows-2 bg: w-3/4 ">
                            <div className="text-bg text-gray-500">Status: </div>
                            <div className="text-bg font-semibold text-gray-900">Done</div>
                            <div className="text-bg text-gray-500">Author:</div>
                            <div className="text-bg font-semibold text-gray-900">someone</div>
                        </div>  

                        <div>
                            <div className="text-bg text-gray-500 md-0">description: </div>
                            <div className="text-bg font-semibold text-gray-900">Hier können alle Detail eingeben</div>
                        </div>
                    </div>
                </Link>


                <Link to={`/project/${id}`}>
                    <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">Title: Landing Page Design</h3>
                        <div className="grid lg:grid-cols-2 lg:grid-rows-2 bg: w-3/4 ">
                            <div className="text-bg text-gray-500">Status: </div>
                            <div className="text-bg font-semibold text-gray-900">Done</div>
                            <div className="text-bg text-gray-500">Author:</div>
                            <div className="text-bg font-semibold text-gray-900">someone</div>
                        </div>  

                        <div>
                            <div className="text-bg text-gray-500 md-0">description: </div>
                            <div className="text-bg font-semibold text-gray-900">Hier können alle Detail eingeben</div>
                        </div>
                    </div>
                </Link>
            </div>
        </div>
    )
}