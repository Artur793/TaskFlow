import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getProjectsWithUsers, type TeamProject } from "../api/team.api";
import { Modal } from "../components/MemberModal";
import type { ProjectMember } from "../api/projectMembers.api";
import { ChevronDown } from "lucide-react";
import { useColor } from "../providers/useColor";

export default function Team() {
    const navigate = useNavigate();
    const location = useLocation();
    const [projects, setProjects] = useState<TeamProject[]>([]);
    const [memberDialog, setMemberDialog] = useState<ProjectMember | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [openMembers, setOpenMembers] = useState<number[]>(() => {
        return location.state?.openProjectId ? [location.state.openProjectId] : [];
    });
    const colors = useColor();
    const projectRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

    useEffect(() => {
        getProjectsWithUsers()
            .then(setProjects)
            .catch((err) => console.error("Fehler beim Laden der Projekte:", err));
    }, []);

    // Auto-scroll to project if navigated from ProjectListPage
    useEffect(() => {
        if (location.state?.openProjectId && projects.length > 0) {
            const projectId = location.state.openProjectId;
            setTimeout(() => {
                const el = projectRefs.current[projectId];
                if (el) {
                    // Try to find the nearest scrollable parent
                    function getScrollableParent(node: HTMLElement | null): HTMLElement | null {
                        if (!node) return null;
                        if (node.scrollHeight > node.clientHeight) return node;
                        return getScrollableParent(node.parentElement as HTMLElement | null);
                    }
                    const scrollParent = getScrollableParent(
                        el.parentElement as HTMLElement | null,
                    );
                    // If no scrollable parent, fallback to window
                    if (!scrollParent || scrollParent === document.body) {
                        // Custom center logic for window
                        const rect = el.getBoundingClientRect();
                        const absoluteElementTop = rect.top + window.pageYOffset;
                        const middle =
                            absoluteElementTop - window.innerHeight / 2 + rect.height / 2;
                        // Only scroll if not already in view
                        if (rect.top < 0 || rect.bottom > window.innerHeight) {
                            window.scrollTo({
                                top: middle,
                                behavior: "smooth",
                            });
                        } else {
                            // Already in view, do nothing
                        }
                    } else {
                        // Custom center logic for scrollable parent
                        const parentRect = scrollParent.getBoundingClientRect();
                        const elRect = el.getBoundingClientRect();
                        const scrollTop = scrollParent.scrollTop;
                        const offset =
                            elRect.top -
                            parentRect.top +
                            scrollTop -
                            scrollParent.clientHeight / 2 +
                            elRect.height / 2;
                        // Only scroll if not already in view
                        if (elRect.top < parentRect.top || elRect.bottom > parentRect.bottom) {
                            scrollParent.scrollTo({
                                top: offset,
                                behavior: "smooth",
                            });
                        } else {
                            // Already in view, do nothing
                        }
                    }
                    // Fallback: if still not visible, use scrollIntoView
                    setTimeout(() => {
                        const rect = el.getBoundingClientRect();
                        if (rect.top < 0 || rect.bottom > window.innerHeight) {
                            el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                    }, 500);
                }
            }, 300);
        }
    }, [location.state?.openProjectId, projects.length]);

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
            style={{
                backgroundColor: colors.pageBg,
                color: colors.contentText,
                paddingBottom: 400,
            }}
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
                            ref={(el) => {
                                projectRefs.current[project.id] = el;
                            }}
                            onClick={() => toggleMembers(project.id)}
                            className="group rounded-lg p-5 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl cursor-pointer"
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
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/project/${project.id}`);
                                            }}
                                            className="cursor-pointer hover:underline transition-all duration-300 hover:opacity-75"
                                            style={{ color: colors.contentText }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.color = colors.primary)
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.color = colors.contentText)
                                            }
                                        >
                                            {project.title}
                                        </span>
                                    </h3>

                                    <p className="text-sm">
                                        Author:{" "}
                                        <span
                                            className="font-medium cursor-pointer hover:underline"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (project.author) {
                                                    setMemberDialog({
                                                        userId: project.createdByUserId,
                                                        firstName: project.author.firstName,
                                                        lastName: project.author.lastName,
                                                        email: project.author.email,
                                                        phoneNumber: project.author.phoneNumber,
                                                        imageUrl: project.author.imageUrl,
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

                                {project.members?.length > 0 && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMembers(project.id);
                                        }}
                                        data-testid={`toggle-members-${project.id}`}
                                        className="p-2 rounded transition-all duration-300 hover:scale-110 hover:shadow-md"
                                        style={{
                                            backgroundColor: colors.transparent,
                                            transition: "all 300ms ease-in-out",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = `${colors.primary}20`;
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
                                <div
                                    className="mt-6 p-4 rounded-lg"
                                    style={{
                                        backgroundColor: colors.pageBg,
                                        border: `1px solid ${colors.border}`,
                                    }}
                                >
                                    <div
                                        className="mb-3 grid grid-cols-12 gap-4 text-xs font-semibold uppercase tracking-wide"
                                        style={{ color: colors.disabledText }}
                                    >
                                        <div className="col-span-3">Name</div>
                                        <div className="col-span-5">Email</div>
                                        <div className="col-span-4">Telefon</div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        {project.members.map((member) => (
                                            <div
                                                key={member.userId}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setMemberDialog(member);
                                                }}
                                                className="grid grid-cols-12 gap-4 items-center rounded-md p-3 cursor-pointer transition-all duration-200 hover:shadow-md"
                                                style={{
                                                    backgroundColor: `${colors.primary}08`,
                                                    border: `1px solid ${colors.border}`,
                                                    borderLeftWidth: "3px",
                                                    borderLeftColor: `${colors.primary}60`,
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.backgroundColor = `${colors.primary}15`;
                                                    e.currentTarget.style.borderLeftColor =
                                                        colors.primary;
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.backgroundColor = `${colors.primary}08`;
                                                    e.currentTarget.style.borderLeftColor = `${colors.primary}60`;
                                                }}
                                            >
                                                <div
                                                    className="col-span-3 font-medium"
                                                    style={{ color: colors.contentText }}
                                                >
                                                    {member.firstName} {member.lastName}
                                                </div>
                                                <div
                                                    className="col-span-5 text-sm"
                                                    style={{ color: colors.contentText }}
                                                >
                                                    {member.email}
                                                </div>
                                                <div
                                                    className="col-span-4 text-sm"
                                                    style={{ color: colors.disabledText }}
                                                >
                                                    {member.phoneNumber &&
                                                    member.phoneNumber.trim() !== ""
                                                        ? member.phoneNumber
                                                        : "-"}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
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
