import { ColorContext } from "./colorContext";
import React from "react";

export const useColor = () => {
    const context = React.useContext(ColorContext);
    if (!context) {
        throw new Error("useColor must be used within a ColorProvider");
    }
    return context;
};
