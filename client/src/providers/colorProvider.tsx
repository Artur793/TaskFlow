import { type ColorScheme, defaultScheme, ColorContext } from "./colorContext";

export const ColorSchemeProvider: React.FC<{
    scheme?: ColorScheme;
    children: React.ReactNode;
}> = ({ scheme = defaultScheme, children }) => {
    return <ColorContext.Provider value={scheme}>{children}</ColorContext.Provider>;
};
