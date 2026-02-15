import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useColor } from "../providers/useColor";
import type { ProjectMember } from "../api/projectMembers.api";
import { X, Mail, Phone } from "lucide-react";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    user: ProjectMember;
}

export function Modal({ open, onClose, user }: ModalProps) {
    const colors = useColor();
    const modalRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "Tab" && modalRef.current) {
                // Trap focus inside modal
                const focusable = modalRef.current.querySelectorAll<HTMLElement>(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                } else if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            }
        };

        document.addEventListener("keydown", handleKey);
        setTimeout(() => {
            if (modalRef.current) {
                const btn = modalRef.current.querySelector<HTMLElement>("button, [tabindex='0']");
                btn?.focus();
            }
        }, 100);
        return () => document.removeEventListener("keydown", handleKey);
    }, [open, onClose]);

    if (!open) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-2">
            {/* Backdrop */}
            <div
                className="absolute inset-0"
                style={{ background: colors.transparent + 'CC', backdropFilter: 'blur(2px)', backgroundColor: 'rgba(0,0,0,0.4)' }}
                onClick={onClose}
            />

            {/* Modal */}
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-label="Teammitglied Details"
                className="relative z-10 w-full max-w-md mx-2 rounded-2xl flex flex-col items-center"
                style={{
                    background: `linear-gradient(135deg, ${colors.cardBg} 80%, #f3f4f6 100%)`,
                    border: `1.5px solid ${colors.border}`,
                    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.18), 0 1.5px 8px 0 rgba(60,60,60,0.10)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    aria-label="Schließen"
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2"
                    style={{ background: colors.hover, color: colors.primary, boxShadow: '0 1px 4px 0 rgba(0,0,0,0.08)' }}
                    tabIndex={0}
                >
                    <X size={20} />
                </button>

                {/* Avatar and Name */}
                <div className="flex flex-col items-center w-full pt-10 pb-4 px-6">
                    {user.imageUrl ? (
                        <img
                            src={user.imageUrl}
                            alt={`${user.firstName} ${user.lastName}`}
                            className="h-28 w-28 rounded-full object-cover border-2 shadow"
                            style={{ borderColor: colors.primary }}
                        />
                    ) : (
                        <div
                            className="flex h-28 w-28 items-center justify-center rounded-full text-4xl font-bold border-2 shadow"
                            style={{ background: colors.disabled, color: colors.disabledText, borderColor: colors.primary }}
                        >
                            {user.firstName?.[0] ?? ""}
                        </div>
                    )}
                    <h1 className="mt-5 text-2xl font-bold text-center w-full" style={{ color: colors.primary, letterSpacing: 0.2 }}>
                        {user.firstName} {user.lastName}
                    </h1>
                </div>

                {/* Divider */}
                <div className="w-full border-t my-6" style={{ borderColor: colors.border }} />

                {/* Info Grid - single column for better email display */}
                <div className="w-full px-8 pb-6 flex flex-col gap-6">
                    <div className="flex items-start gap-3 min-w-0">
                        <Mail size={20} style={{ color: colors.secondary, opacity: 0.85, marginTop: 2 }} />
                        <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: colors.secondary, opacity: 0.7, fontWeight: 600, letterSpacing: 1 }}>
                                Email
                            </span>
                            <span className="text-base leading-relaxed" style={{ color: colors.contentText, fontWeight: 500, wordBreak: 'break-word', overflowWrap: 'break-word' }}>{user.email}</span>
                        </div>
                    </div>
                    <div className="flex items-start gap-3 min-w-0">
                        <Phone size={20} style={{ color: colors.secondary, opacity: 0.85, marginTop: 2 }} />
                        <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: colors.secondary, opacity: 0.7, fontWeight: 600, letterSpacing: 1 }}>
                                Telefon
                            </span>
                            <span className="text-base leading-relaxed" style={{ color: colors.contentText, fontWeight: 500 }}>{user.phoneNumber ? user.phoneNumber : "--"}</span>
                        </div>
                    </div>
                </div>

                {/* Modal Bottom Section */}
                {/* Subtle bottom space for visual balance */}
                <div style={{ width: '100%', height: '32px', borderBottomLeftRadius: '1rem', borderBottomRightRadius: '1rem' }} />
            </div>
        </div>,
        document.body,
    );
}
