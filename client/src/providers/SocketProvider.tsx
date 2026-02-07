import React, { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "../hooks/useAuth";
import { SocketContext } from "../providers/SocketContext";

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
    const { user } = useAuth(); 
    
    // Token holen
    const token = localStorage.getItem("token") || localStorage.getItem("accessToken");

    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Abbruchbedingung
        if (!user || !token) {
            return;
        }

        console.log("Initializing Socket.IO connection...");

        // 2. Verbindung aufbauen
        const socketInstance = io("http://localhost:5000", { 
             auth: {
                 token: token
             },
             transports: ["websocket"],
        });

        // 3. Listener setzen
        socketInstance.on("connect", () => {
            console.log("Connected to Socket.IO, ID:", socketInstance.id);
            setIsConnected(true);
            setSocket(socketInstance);
        });

        socketInstance.on("connect_error", (err) => {
            console.error("Socket Connection Error:", err.message);
        });

        socketInstance.on("disconnect", () => {
            console.log("Disconnected from Socket.IO");
            setIsConnected(false);
            setSocket(null);
        });

        // 5. Cleanup-Funktion
        return () => {
            console.log("Cleaning up socket connection...");
            socketInstance.removeAllListeners();
            socketInstance.disconnect();
            
            setSocket(null);
            setIsConnected(false);
        };

    }, [user?.id, token]);

    return (
        <SocketContext.Provider value={{ socket, isConnected }}>
            {children}
        </SocketContext.Provider>
    );
};