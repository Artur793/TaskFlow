import { Link } from 'react-router-dom';
import { useState } from 'react';

const projects = [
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
        author: 'Erika Mustermann',
        description: 'Entwicklung einer nativen App für iOS und Android'
    },
    {
        id: 3,
        title: 'Datenbank Migration',
        status: 'Geplant',
        author: 'John Doe',
        description: 'Migration der alten MySQL-Datenbank zu PostgreSQL'
    }
];

export default function Projects() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredProjects = projects.filter(project =>
        project.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Projekte</h1>

                {/* Search Input */}
                <input
                    type="search"
                    placeholder="Projekte suchen..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none w-64"
                />
            </div>

            <div className="flex flex-col gap-4">
                {filteredProjects.map((project) => (
                    <Link to={`/project/${project.id}`} key={project.id}>
                        <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                            <h3 className="text-xl font-semibold text-gray-900">{project.title}</h3>
                            <div className="grid w-3/4 lg:grid-cols-2 lg:grid-rows-2">
                                <div className="text-bg text-gray-500">Status: </div>
                                <div className="text-bg font-semibold text-gray-900">{project.status}</div>
                                <div className="text-bg text-gray-500">Autor:</div>
                                <div className="text-bg font-semibold text-gray-900">{project.author}</div>
                            </div>

                            <div>
                                <div className="text-bg text-gray-500 md-0">Beschreibung: </div>
                                <div className="text-bg font-semibold text-gray-900">{project.description}</div>
                            </div>
                        </div>
                    </Link>
                ))}

                {filteredProjects.length === 0 && (
                    <div className="text-center text-gray-500">
                        Keine Projekte gefunden.
                    </div>
                )}
            </div>
        </div>
    );
}