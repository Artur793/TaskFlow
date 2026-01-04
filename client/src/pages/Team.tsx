import { useState, useEffect } from 'react';
import { Modal } from '../components/MemberModal';
import { getProjectsWithUsers } from '../api/team.api';
import type {Project, User} from '../api/team.api';
import { useNavigate } from 'react-router-dom';

export default function Team() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('Alle Status');
    const [memberDialog, setMemberDialog] = useState<User | null>(null);

    const [projects, setProjects] = useState<Project[]>([]);
    const statuses = ['Alle Status', 'Offen', 'In Bearbeitung', 'Abgeschlossen'];
    const navigate = useNavigate();

    useEffect(() => {
        const projects = getProjectsWithUsers(searchTerm);
        projects.then((data) => {
            setProjects(data);
        });

    }, [searchTerm]);

    return (
        <div className="space-y-8">
            {/* Header mit Filtern */}
            <div className="flex flex-col gap-6 mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Team</h1>

                {/* Filter-Zeile */}
                <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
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
                        <h3 className="text-xl font-semibold text-gray-900"><span
                            className='hover:underline cursor-pointer text-gray-700' 
                            onClick = {() => {navigate(`/project/${project.id}`)}}
                        >{project.title}</span></h3>
                        {project.description && (<p className="text-gray-700">Description: {project.description}</p>)}
                        <p className="text-gray-700">Author: <span
                            className="font-medium cursor-pointer hover:underline"
                            onClick={() => {setMemberDialog({
                                id: project.createdByUserId,
                                firstName: project.creatorFirstName,
                                lastName: project.creatorLastName,
                                email: project.creatorEmail,
                                phoneNumber: project.creatorPhoneNumber,
                            })}}
                            >{project.creatorFirstName} {project.creatorLastName}</span></p>
                        {project.members && project.members.length > 0 && (project.members.map((member) => (
                            <div key={member.id} className="text-gray-700 cursor-pointer hover:underline" onClick={() => {setMemberDialog(member)}} style={{ cursor: 'pointer' }}>
                                -   {member.firstName} {member.lastName}
                            </div>
                        )))}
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
                    memberDialog ? `${memberDialog.firstName} ${memberDialog.lastName}` : 'Loading'
                }
            >
                {memberDialog ? (
                    <>
                        <p>Email: {memberDialog.email ?? "—"}</p>
                        <p>Phone: {memberDialog.phoneNumber ?? "—"}</p>
                    </>
                ) : (
                    <p>Loading...</p>
                )} 
            </Modal>
        </div>
    );
}
   