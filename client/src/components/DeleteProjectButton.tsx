// client/src/components/DeleteProjectButton.tsx
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DeleteProjectButtonProps {
  projectId: number;
  projectName: string;
  onDeleteSuccess?: (deletedId: number) => void; // Callback für Listen-Updates
  redirectAfterDelete?: boolean; // Soll nach dem Löschen weitergeleitet werden?
}

export default function DeleteProjectButton({ 
  projectId, 
  projectName, 
  onDeleteSuccess,
  redirectAfterDelete = false 
}: DeleteProjectButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  const handleDelete = async (e: React.MouseEvent) => {
    // Verhindert, dass Klicks auf den Button z.B. das Accordion öffnen
    e.stopPropagation();
    e.preventDefault();

    // Sicherheitsabfrage
    if (!window.confirm(`Möchten Sie das Projekt "${projectName}" wirklich löschen? Alle zugehörigen Aufgaben werden ebenfalls gelöscht.`)) {
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Fehler beim Löschen des Projekts');
      }

      // Erfolgsfall
      if (onDeleteSuccess) {
        onDeleteSuccess(projectId);
      }

      if (redirectAfterDelete) {
        navigate('/projects');
      }

    } catch (error) {
      console.error(error);
      alert('Das Projekt konnte nicht gelöscht werden.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isDeleting}
      className="p-2 text-red-600 hover:text-red-600 rounded-full transition-colors cursor-pointer"
      title="Projekt löschen"
    >
      <Trash2 size={20} className={isDeleting ? 'opacity-50' : ''} />
    </button>
  );
}