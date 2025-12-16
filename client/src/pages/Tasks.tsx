import { Link } from 'react-router-dom';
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
        title: 'Desktop App Entwicklung',
        status: 'Geplant',
        author: 'Erika Mustermann',
        description: 'Design-Mockups für die neue Desktop-Anwendung erstellen'
    }
];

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
        title: 'Desktop App Entwicklung',
        status: 'Geplant',
        author: 'John Doe',
        description: 'Design-Mockups für die neue Desktop-Anwendung erstellen'
    }
];

const projectTitles = ['Alle Projekte', ...Array.from(new Set(projects.map(p => p.title)))];
const authors = ['Alle Autoren', ...Array.from(new Set(tasks.map(t => t.author)))];
const statuses = ['Alle Status', 'Geplant', 'In Bearbeitung', 'Abgeschlossen'];

export default function Tasks() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProject, setSelectedProject] = useState('Alle Projekte');
    const [selectedAuthor, setSelectedAuthor] = useState('Alle Autoren');
    const [selectedStatus, setSelectedStatus] = useState('Alle Status');

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesProject = selectedProject === 'Alle Projekte' || task.title === selectedProject;
        const matchesAuthor = selectedAuthor === 'Alle Autoren' || task.author === selectedAuthor;
        const matchesStatus = selectedStatus === 'Alle Status' || task.status === selectedStatus;

        return matchesSearch && matchesProject && matchesAuthor && matchesStatus;
    });

    return (
        <div className="space-y-8">
            {/* Header mit Filtern */}
            <div className="flex flex-col gap-6 mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Aufgaben</h1>

                {/* Filter-Zeile */}
                <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
                    {/* Projekt Filter */}
                    <select
                        value={selectedProject}
                        onChange={(e) => setSelectedProject(e.target.value)}
                        className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                        {projectTitles.map(title => (
                            <option key={title} value={title}>{title}</option>
                        ))}
                    </select>

                    {/* Autor Filter */}
                    <select
                        value={selectedAuthor}
                        onChange={(e) => setSelectedAuthor(e.target.value)}
                        className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                        {authors.map(author => (
                            <option key={author} value={author}>{author}</option>
                        ))}
                    </select>

                    {/* Status Filter */}
                    <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                        {statuses.map(status => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>

                    {/* Suchfeld (bleibt rechtsbündig auf größeren Bildschirmen) */}
                    <input
                        type="search"
                        placeholder="Aufgaben suchen..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none sm:ml-auto w-full sm:w-64"
                    />
                </div>
            </div>

            {/* Aufgabenliste */}
            <div className="flex flex-col gap-4">
                {filteredTasks.map((task) => (
                    <Link to={`/task/${task.id}`} key={task.id}>
                        <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100 cursor-pointer transition">
                            <h3 className="text-xl font-semibold text-gray-900">{task.title}</h3>
                            <div className="grid w-3/4 lg:grid-cols-2 lg:grid-rows-2 gap-2">
                                <div className="text-gray-500">Status:</div>
                                <div className="font-semibold text-gray-900">{task.status}</div>
                                <div className="text-gray-500">Autor:</div>
                                <div className="font-semibold text-gray-900">{task.author}</div>
                            </div>
                            <div>
                                <div className="text-gray-500">Beschreibung:</div>
                                <div className="font-semibold text-gray-900">{task.description}</div>
                            </div>
                        </div>
                    </Link>
                ))}

                {filteredTasks.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                        Keine Aufgaben gefunden.
                    </div>
                )}
            </div>
        </div>
    );
}