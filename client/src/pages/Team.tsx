import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProjectsWithUsers, type TeamProject } from "../api/team.api";
import { Modal } from "../components/MemberModal";
import type { ProjectMember } from "../api/projectMembers.api";
import { ChevronDown } from "lucide-react";
import { useColor } from "../providers/useColor";

export default function Team() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState<TeamProject[]>([]);
    const [memberDialog, setMemberDialog] = useState<ProjectMember | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [openMembers, setOpenMembers] = useState<number[]>([]);
    const colors = useColor();

    useEffect(() => {
        getProjectsWithUsers()
            .then(setProjects)
            .catch((err) => console.error("Fehler beim Laden der Projekte:", err));
    }, []);

    const toggleMembers = (projectId: number) => {
        setOpenMembers((prev) =>
            prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId],
        );
    };

    const filteredProjects = projects.filter((project) =>
        project.title.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    return (
        <div
            className="space-y-8 p-6"
            style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
        >
            <h1 className="text-3xl font-bold mb-6">Team</h1>

            {/* Search */}
            <div
                className="mb-6 p-4 rounded-lg shadow-sm"
                style={{ backgroundColor: colors.pageBg, border: `1px solid ${colors.border}` }}
            >
                <input
                    type="search"
                    placeholder="Team suchen…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-[200px]"
                    style={{ border: `1px solid ${colors.border}` }}
                    aria-label="Team suchen"
                />
            </div>

            {/* Projects */}
            <div className="flex flex-col gap-4">
                {filteredProjects.length === 0 && (
                    <div className="text-center py-6 opacity-70">Keine Projekte gefunden.</div>
                )}

                {filteredProjects.map((project) => {
                    const isOpen = openMembers.includes(project.id);

                    return (
                        <div
                            key={project.id}
                            className="group rounded-lg p-5 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl"
                            style={{
                                backgroundColor: colors.cardBg,
                                border: `1px solid ${colors.border}`,
                                borderLeftWidth: colors.accentBorderWidth,
                                borderLeftColor: colors.primary,
                            }}
                        >
                            {/* Header */}
                            <div className="flex justify-between items-start">
                                <div className="flex flex-col gap-2">
                                    <h3 className="text-lg font-semibold">
                                        <span
                                            className="cursor-pointer hover:underline transition-all duration-300 hover:opacity-75"
                                            style={{
                                                transition: "all 300ms ease-in-out",
                                            }}
                                            onClick={() => navigate(`/project/${project.id}`)}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.color = colors.primary)
                                            }
                                            onMouseLeave={(e) => (e.currentTarget.style.color = "")}
                                        >
                                            {project.title}
                                        </span>
                                    </h3>

                                    <p className="text-sm">
                                        Author:{" "}
                                        <span
                                            className="font-medium cursor-pointer hover:underline"
                                            onClick={() =>
                                                project.author &&
                                                setMemberDialog({
                                                    userId: project.createdByUserId,
                                                    firstName: project.author.firstName,
                                                    lastName: project.author.lastName,
                                                    email: project.author.email,
                                                    phoneNumber: project.author.phoneNumber,
                                                    imageUrl: project.author.imageUrl,
                                                })
                                            }
                                        >
                                            {project.author
                                                ? `${project.author.firstName} ${project.author.lastName}`
                                                : "Unbekannt"}
                                        </span>
                                    </p>
                                </div>

                                {project.members?.length > 0 && (
                                    <button
                                        onClick={() => toggleMembers(project.id)}
                                        className="p-2 rounded transition-all duration-300 hover:scale-110"
                                        style={{
                                            backgroundColor: colors.transparent,
                                            transition: "all 300ms ease-in-out",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = `${colors.primary}${colors.badgeBgOpacity}`;
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor =
                                                colors.transparent;
                                        }}
                                    >
                                        <ChevronDown
                                            className={`h-6 w-6 transition-all duration-300 ${
                                                isOpen ? "rotate-180" : ""
                                            }`}
                                            style={{ color: colors.contentText }}
                                        />
                                    </button>
                                )}
                            </div>

                            {/* Members */}
                            {isOpen && project.members && (
                                <div className="mt-4 ml-4 flex flex-col gap-2">
                                    {project.members.map((member) => (
                                        <div
                                            key={member.userId}
                                            onClick={() => setMemberDialog(member)}
                                            className="flex flex-row align-center justify-between rounded-md p-3 cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                                            style={{
                                                backgroundColor: colors.cardBg,
                                                border: `1px solid ${colors.sidebarBorder}`,
                                                borderLeftWidth: colors.memberBorderWidth,
                                                borderLeftColor: colors.primary,
                                            }}
                                        >
                                            <div className="font-medium w-[30%]">
                                                {member.firstName} {member.lastName}
                                            </div>
                                            <div className="text-sm opacity-80 w-[50%]">
                                                Email: {member.email}
                                            </div>
                                            <div className="text-sm opacity-80 w-[12%]">
                                                Telefon: {member.phoneNumber ?? "-"}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Member Modal */}
            {memberDialog && (
                <Modal open onClose={() => setMemberDialog(null)} user={memberDialog} />
            )}
        </div>
    );
}
