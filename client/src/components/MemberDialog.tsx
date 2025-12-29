import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Button,
  Text,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";


interface Member {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

export default function MemberDialog({
  memberId,
  onClose,
}: {
    memberId: number | null;
    onClose: () => void;
}) 
{
    const [ member, setMember ] = useState<Member | null>(null);

    useEffect(() => {
        if (memberId) {
            const fetchMember = async () => {
                fetch(`/api/members/${memberId}`)
                    .then((response) => response.json())
                    .then((data) => setMember(data))
                    .catch(() => setMember(null));
            }
            fetchMember();
        }
    }, [memberId]
    );

    return (
       <Dialog>
            <DialogTrigger>

            </DialogTrigger>
            <DialogContent>
                {member ? (
                <>
                    <DialogHeader>
                    {member.firstname} {member.lastname}
                    </DialogHeader>

                    <DialogBody>
                    <Text>Email: {member.email ?? "—"}</Text>
                    <Text>Phone: {member.phone ?? "—"}</Text>
                    </DialogBody>
                </>
                ) : (
                <DialogBody>
                    <Text>Loading...</Text>
                </DialogBody>
                )}

                <DialogFooter>
                <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog> 
    );
}
