import { createContext } from "react";

export interface ColorScheme {
    primary: string;
    secondary: string;
    pageBg: string;
    sidebarBg: string;
    sidebarText: string;
    sidebarActiveBg: string;
    sidebarBorder: string;
    sidebarActiveText: string;
    contentText: string;

    // Semantic colors
    success: string;
    error: string;
    warning: string;
    info: string;
    infoLight: string;

    // Utility colors
    border: string;
    disabled: string;
    disabledText: string;
    hover: string;

    // Card colors
    cardBg: string;
    cardHoverBg: string;
    inputBg: string;

    // Badge/Badge background opacity levels
    badgeBgOpacity: string;

    // Border widths
    accentBorderWidth: string;
    memberBorderWidth: string;

    // Transition duration
    transitionDuration: string;
}

export const defaultScheme: ColorScheme = {
    primary: "#2F4858", // primary brand color
    secondary: "#9333ea", // secondary brand color
    pageBg: "#F7F3F3", // page background

    sidebarBg: "#2F4858", // sidebar background
    sidebarText: "#D9D9D9", // sidebar text
    sidebarActiveBg: "#34515A", // sidebar active / hover background
    sidebarBorder: "#888493", // borders in sidebar
    sidebarActiveText: "#F7F3F3", // active text color

    contentText: "#444444", // main content text

    // Semantic colors
    success: "#10b981", // green for success
    error: "#ef4444", // red for errors
    warning: "#f59e0b", // orange for warnings
    info: "#3b82f6", // blue for info
    infoLight: "#60a5fa", // lighter info

    // Utility colors
    border: "#e5e7eb", // default border color
    disabled: "#d1d5db", // disabled background
    disabledText: "#9ca3af", // disabled text
    hover: "#f3f4f6", // generic hover background

    // Card colors
    cardBg: "#ffffff", // card background
    cardHoverBg: "#fafafa", // card hover background
    inputBg: "#ffffff", // input field background

    // Badge/Badge background opacity levels
    badgeBgOpacity: "20", // opacity for badge backgrounds (used with color + opacity)

    // Border widths
    accentBorderWidth: "4px", // accent border width for cards
    memberBorderWidth: "3px", // border width for member cards

    // Transition duration
    transitionDuration: "300ms", // standard transition duration
};

export const ColorContext = createContext<ColorScheme>(defaultScheme);
