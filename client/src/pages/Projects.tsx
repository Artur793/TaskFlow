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

const projectTitles = ['Alle Projekte', ...Array.from(new Set(projects.map(p => p.title)))];
const authors = ['Alle Autoren', ...Array.from(new Set(projects.map(p => p.author)))];
const statuses = ['Alle Status', 'Geplant', 'In Bearbeitung', 'Abgeschlossen'];

export default function Projects() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProject, setSelectedProject] = useState('Alle Projekte');
    const [selectedAuthor, setSelectedAuthor] = useState('Alle Autoren');
    const [selectedStatus, setSelectedStatus] = useState('Alle Status');

    const filteredProjects = projects.filter(projects => {
        const matchesSearch = projects.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesProject = selectedProject === 'Alle Projekte' || projects.title === selectedProject;
        const matchesAuthor = selectedAuthor === 'Alle Autoren' || projects.author === selectedAuthor;
        const matchesStatus = selectedStatus === 'Alle Status' || projects.status === selectedStatus;

        return matchesSearch && matchesProject && matchesAuthor && matchesStatus;
    });

    return (
        <div className="space-y-8">
            {/* Header mit Filtern */}
            <div className="flex flex-col gap-6 mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Projekte</h1>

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