import {FolderIcon, HomeIcon, RectangleStackIcon, UserIcon, WrenchScrewdriverIcon} from "@heroicons/react/24/outline";

export const navItems = [
    { href: "/admin/dashboard", label: "Tablero", icon: HomeIcon },
    { href: "/admin/projects", label: "Proyectos", icon: FolderIcon },
    { href: "/admin/catalog", label: "Catálogo", icon: RectangleStackIcon },
    { href: "/admin/skills", label: "Skills", icon: WrenchScrewdriverIcon },
    { href: "/admin/profile", label: "Perfil", icon: UserIcon },
];
