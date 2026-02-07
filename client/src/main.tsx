// src/main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./providers/AuthProvider.tsx";
import App from "./App.tsx";
import { ColorSchemeProvider } from "./providers/colorProvider.tsx";
import { SocketProvider } from "./providers/SocketProvider.tsx";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <SocketProvider>
                    <ColorSchemeProvider>
                        <App />
                    </ColorSchemeProvider>
                </SocketProvider>
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>,
);
