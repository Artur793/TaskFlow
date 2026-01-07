// Team.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjectsWithUsers, type TeamProject } from '../api/team.api';
import { Modal } from '../components/MemberModal';
import type { ProjectMember } from '../api/projectMembers.api';
import { ChevronDown } from "lucide-react";

export default function Team() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<TeamProject[]>([]);
  const [memberDialog, setMemberDialog] = useState<ProjectMember | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [openMembers, setOpenMembers] = useState<number[]>([]);

  useEffect(() => {
    getProjectsWithUsers()
      .then((data) => setProjects(data))
      .catch((err) => console.error("Fehler beim Laden der Projekte:", err));
  }, []);

  const toggleMembers = (projectId: number) => {
    setOpenMembers((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId) // close
        : [...prev, projectId]                  // open
    );
  };

  // Filtered projects by search term
  const filteredProjects = projects.filter(project =>
    project.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">Team</h1>

      {/* Search input */}
      <div className="mb-6">
        <input
          type="search"
          placeholder="Projekte suchen…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-4 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
        />
      </div>

      {/* Project list */}
      <div className="flex flex-col gap-4">
        {filteredProjects.length === 0 && (
          <div className="text-center text-gray-500 py-6">
            Keine Projekte gefunden.
          </div>
        )}

        {filteredProjects.map((project) => {
          const isOpen = openMembers.includes(project.id);

          return (
            <div
              key={project.id}
              className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow hover:shadow-md transition-shadow border border-gray-200"
            >
              {/* Header row: title + author + arrow */}
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl font-semibold text-gray-900">
                    <span
                      className="cursor-pointer text-gray-700 hover:underline"
                      onClick={() => navigate(`/project/${project.id}`)}
                    >
                      {project.title}
                    </span>
                  </h3>

                  {/* Author */}
                  <p className="text-gray-700 text-sm">
                    Author:{" "}
                    <span
                      className="font-medium cursor-pointer hover:underline"
                      onClick={() => {
                        if (project.author) {
                          setMemberDialog({
                            id: project.createdByUserId,
                            firstName: project.author.firstName,
                            lastName: project.author.lastName,
                            email: project.author.email,
                            imageUrl: null,
                            phoneNumber: null,
                          });
                        }
                      }}
                    >
                      {project.author
                        ? `${project.author.firstName} ${project.author.lastName}`
                        : "Unbekannt"}
                    </span>
                  </p>
                </div>

                {/* Arrow button */}
                {project.members && project.members.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleMembers(project.id)}
                    className="p-2 rounded hover:bg-gray-100 transition"
                    aria-label="Toggle Mitglieder"
                  >
                    <ChevronDown
                      className={`h-6 w-6 text-gray-600 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>

              {/* Members dropdown */}
              {isOpen && project.members && project.members.length > 0 && (
                <div className="mt-4 ml-4 flex flex-col gap-2">
                  {project.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-col md:flex-row md:justify-between gap-1 md:gap-4 text-gray-700 bg-gray-50 p-2 rounded hover:bg-gray-100 transition cursor-pointer"
                      onClick={() => setMemberDialog(member)}
                    >
                      <span className="font-medium">{member.firstName} {member.lastName}</span>
                      <span className="text-sm text-gray-500">Email: {member.email}</span>
                      <span className="text-sm text-gray-500">
                        Telefon: {member.phoneNumber ?? "-"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Member modal */}
      {memberDialog && (
        <Modal
          open={!!memberDialog}
          onClose={() => setMemberDialog(null)}
          user={memberDialog}
        />
      )}
    </div>
  );
}