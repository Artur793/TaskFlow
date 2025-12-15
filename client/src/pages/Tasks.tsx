import { Link } from 'react-router-dom'
import { useState } from 'react';

const tasks = [
    {
        id: 1,
        title: 'Website Design',
        status: 'In Bearbeitung',
        author: 'Max Mustermann',
        description: 'Hier können Sie alle Details eingeben'
    },
    {
        id: 2,
        title: 'Handy App Entwicklung',
        status: 'Abgeschlossen',
        author: 'Max Mustermann',
        description: 'Entwicklung einer nativen App für iOS und Android'
    },
    {
        id: 3,
        title: 'Desktopdesign erstellen',
        status: 'Geplant',
        author: 'Erika Mustermann',
        description: 'Design-Mockups für die neue Desktop-Anwendung erstellen'
    }
];

export default function Projects() {

    const [searchTerm, setSearchTerm] = useState('');

    const filteredTasks = tasks.filter(task =>
        task.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-bold text-gray-900">Aufgaben</h2>

                {/* Search Input */}
                <input
                    type="search"
                    placeholder="Aufgaben suchen..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none w-64"
                />
            </div>

            <div className="flex flex-col gap-4">
                {filteredTasks.map((task) => (
                    <Link to={`/task/${task.id}`} key={task.id}>
                        <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                            <h3 className="text-xl font-semibold text-gray-900">{task.title}</h3>
                            <div className="grid w-3/4 lg:grid-cols-2 lg:grid-rows-2">
                                <div className="text-bg text-gray-500">Status: </div>
                                <div className="text-bg font-semibold text-gray-900">{task.status}</div>
                                <div className="text-bg text-gray-500">Autor:</div>
                                <div className="text-bg font-semibold text-gray-900">{task.author}</div>
                            </div>

                            <div>
                                <div className="text-bg text-gray-500 md-0">Beschreibung: </div>
                                <div className="text-bg font-semibold text-gray-900">{task.description}</div>
                            </div>
                        </div>
                    </Link>
                ))}

                {filteredTasks.length === 0 && (
                    <div className="text-center text-gray-500">
                        Keine Aufgaben gefunden.
                    </div>
                )}
            </div>
        </div>
    )
}