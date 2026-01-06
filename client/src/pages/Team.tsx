// Team.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjectsWithUsers, type TeamProject } from '../api/team.api';
import { Modal } from '../components/MemberModal';
import type { ProjectMember } from '../api/projectMembers.api';

export default function Team() {
    const navigate = useNavigate();
    // Typ auf TeamProject[] geändert, damit 'members' und 'author' bekannt sind
    const [projects, setProjects] = useState<TeamProject[]>([]);
    const [memberDialog, setMemberDialog] = useState<ProjectMember | null>(null);

    // Initiales Laden der Projekte (ohne Suchbegriff)
    useEffect(() => {
        getProjectsWithUsers()
            .then((data) => setProjects(data))
            .catch((err) => console.error("Fehler beim Laden der Projekte:", err));
    }, []);

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Team Projekte</h1>

            <div className="flex flex-col gap-4">
                {projects.map((project) => (
                    <div key={project.id} className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:bg-gray-100">
                        
                        {/* Projekttitel */}
                        <h3 className="text-xl font-semibold text-gray-900">
                            <span
                                className='hover:underline cursor-pointer text-gray-700' 
                                onClick={() => { navigate(`/project/${project.id}`) }}
                            >
                                {project.title}
                            </span>
                        </h3>

                        {/* Autor - Zugriff jetzt über project.author Objekt */}
                        <p className="text-gray-700">
                            Author: <span
                                className="font-medium cursor-pointer hover:underline"
                                onClick={() => {
                                    // Wir prüfen, ob Author-Daten da sind, und bauen das Objekt für den Modal
                                    if (project.author) {
                                        setMemberDialog({
                                            id: project.createdByUserId,
                                            firstName: project.author.firstName,
                                            lastName: project.author.lastName,
                                            email: project.author.email,
                                            imageUrl: null,
                                            phoneNumber: null // Falls nicht im Author-Objekt enthalten
                                        });
                                    }
                                }}
                            >
                                {project.author 
                                    ? `${project.author.firstName} ${project.author.lastName}` 
                                    : 'Unbekannt'}
                            </span>
                        </p>

                        {/* Mitglieder - Zugriff über project.members Array */}
                        {project.members && project.members.length > 0 && (
                            <div>
                                <p className="text-gray-700 font-medium mb-1">Mitglieder:</p>
                                {project.members.map((member) => (
                                    <div 
                                        key={member.id} 
                                        className="text-gray-700 cursor-pointer hover:underline ml-4" 
                                        onClick={() => { setMemberDialog(member) }}
                                    >
                                        - {member.firstName} {member.lastName}
                                    </div>
                                ))}
                            </div>
                        )}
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
                user={memberDialog!} 
            />    
        </div>
    );
}