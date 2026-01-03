import { useState, useEffect } from 'react';
import { Modal } from '../components/MemberModal';

interface User {
    id: string;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
}

interface  Project {
    id: string;
    title: string;
    description: string;
    createdByUserId: string;
    members: User[];
}

export default function Team() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProject, setSelectedProject] = useState('Alle Projekte');
    const [selectedAuthor, setSelectedAuthor] = useState('Alle Autoren');
    const [selectedStatus, setSelectedStatus] = useState('Alle Status');
    const [memberDialog, setMemberDialog] = useState<User | null>(null);

    const [projects, setProjects] = useState<Project[]>([]);

    useEffect(() => {
        const fetchUsers = () => {
            fetch('/api/projects/users/')
                .then((response) => response.json())
                .then((data) => setProjects(data))
                .catch((error) => console.error('Error fetching projects:', error)); 
        };
        fetchUsers();  
        console.log(projects);
    }, [projects]);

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
   