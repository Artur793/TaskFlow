import { useState, useEffect } from 'react';
import { Modal } from '../components/MemberDialog';

interface Member {
    id: string;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
}

const projects = [
    {
        id: 1,
        title: 'Website Design',
        status: 'In Bearbeitung',
        author: 'Max Mustermann',
        description: 'Hier können Sie alle Details eingeben',
        members: [
            { id: '1', firstname: 'Max', lastname: 'Mustermann', email: "a@gmail.com", phone: "123512342" },
            { id: '2', firstname: 'Erika', lastname: 'Mustermann', email: "d@gmail.com", phone: "15132151" },
        ]
    },
    {
        id: 2,
        title: 'Handy App Entwicklung',
        status: 'Abgeschlossen',
        author: 'Erika Mustermann',
        description: 'Entwicklung einer nativen App für iOS und Android',
        members: [
            { id: '3', firstname: 'John', lastname: 'Doe', email: "a@gmail.com", phone: "1234567890" },
            { id: '4', firstname: 'Jane', lastname: 'Doe', email: "", phone: "1234567890" },
        ]
    },
    {
        id: 3,
        title: 'Datenbank Migration',
        status: 'Geplant',
        author: 'John Doe',
        description: 'Migration der alten MySQL-Datenbank zu PostgreSQL',
        members: [
            { id: '5', firstname: 'Alice', lastname: 'Smith', email: "b@gmail.com", phone: "1234567890" },
            { id: '6', firstname: 'Bob', lastname: 'Johnson', email: "c@gmail.com", phone: "1235123125" },
        ]
    }
];

const projectTitles = ['Alle Projekte', ...Array.from(new Set(projects.map(p => p.title)))];
const authors = ['Alle Autoren', ...Array.from(new Set(projects.map(p => p.author)))];
const statuses = ['Alle Status', 'Geplant', 'In Bearbeitung', 'Abgeschlossen'];


export default function Team() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProject, setSelectedProject] = useState('Alle Projekte');
    const [selectedAuthor, setSelectedAuthor] = useState('Alle Autoren');
    const [selectedStatus, setSelectedStatus] = useState('Alle Status');
    const [memberDialog, setMemberDialog] = useState<Member | null>(null);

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
                {projects.map((project) => (
                    <div key={project.id} className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        <h3 className="text-xl font-semibold text-gray-900">{project.title}</h3>
                        {project.members.map((member) => (
                            <div key={member.id} className="text-gray-700" onClick={() => {setMemberDialog(member)}} style={{ cursor: 'pointer' }}>
                                {member.firstname} {member.lastname}
                            </div>
                        ))}
                    </div>
                ))}

                {projects.length === 0 && (
                    <div className="text-center text-gray-500">
                        Keine Projekte gefunden.
                    </div>
                )}
            </div>
            <Modal
                open={!!memberDialog}
                onClose={() => {
                    setMemberDialog(null);
                }}
                title={
                    memberDialog ? `${memberDialog.firstname} ${memberDialog.lastname}` : 'Loading'
                }
            >
                {memberDialog ? (
                    <>
                        <p>Email: {memberDialog.email ?? "—"}</p>
                        <p>Phone: {memberDialog.phone ?? "—"}</p>
                    </>
                ) : (
                    <p>Loading...</p>
                )} 
            </Modal>
        </div>
    );
}
   