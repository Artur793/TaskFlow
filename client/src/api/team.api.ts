// client/src/api/team.api.ts
import { getMyProjects, getProjectAuthor, type Project, type ProjectFilter } from "./projects.api";
import { getProjectMembers, type ProjectMember } from "./projectMembers.api";

// Der Typ, den deine View braucht
export interface TeamProject extends Project {
    members: ProjectMember[];
    author: {
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string;
        imageUrl: string;
    };
}

/**
 * Diese Funktion fasst die komplexen Aufrufe zusammen.
 * Sie holt Projekte und lädt für jedes Projekt parallel Autor und Mitglieder nach.
 */
export async function getProjectsWithUsers(searchTerm: string = ""): Promise<TeamProject[]> {
    // 1. Projekte inkl. serverseitigem Suchfilter holen
    const filter: ProjectFilter = {};
    if (searchTerm) {
        filter.search = searchTerm;
    }

    const myProjects = await getMyProjects(filter);

    // 2. Daten anreichern (das was vorher in deinem useEffect stand)
    const projectsWithMembers = (
        await Promise.all(
            myProjects.map(async (project) => {
                try {
                    // Parallel Autor und Mitglieder laden für maximale Geschwindigkeit
                    const [members, authorData] = await Promise.all([
                        getProjectMembers(project.id),
                        getProjectAuthor(project.id),
                    ]);

                    return {
                        ...project,
                        members,
                        author: authorData,
                    };
                } catch (e) {
                    console.error(`Fehler bei Projekt ${project.id}`, e);
                    // Fallback, falls ein Unteraufruf fehlschlägt
                    return null;
                }
            }),
        )
    ).filter((project): project is TeamProject => project !== null);

    return projectsWithMembers;
}
