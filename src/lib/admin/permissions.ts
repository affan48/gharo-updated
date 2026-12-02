export type Role = "super_admin" | "content_manager" | "property_manager" | "enquiry_manager";

export type Permission =
  | "dashboard"
  | "pages"
  | "sections"
  | "properties"
  | "rentals"
  | "land"
  | "map"
  | "animation"
  | "media"
  | "enquiries"
  | "services"
  | "navigation"
  | "header_footer"
  | "seo"
  | "settings"
  | "users"
  | "activity";

/** Default matrix — the live source of truth is the role_permissions table (seeded from the same data). */
const MATRIX: Record<Role, Permission[] | "*"> = {
  super_admin: "*",
  content_manager: ["dashboard", "pages", "sections", "media", "services", "navigation", "header_footer", "seo", "map", "animation"],
  property_manager: ["dashboard", "properties", "rentals", "land", "map", "media", "seo"],
  enquiry_manager: ["dashboard", "enquiries"],
};

/** Accepts a permission list (preferred — from the database) or a role name (default matrix). */
export const can = (who: Role | Permission[] | null | undefined, p: Permission) =>
  Array.isArray(who) ? who.includes(p) : !!who && (MATRIX[who] === "*" || (MATRIX[who] as Permission[]).includes(p));

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  content_manager: "Content Manager",
  property_manager: "Property Manager",
  enquiry_manager: "Enquiry Manager",
};

export const NAV: { href: string; label: string; perm: Permission; group: string }[] = [
  { href: "/admin", label: "Dashboard", perm: "dashboard", group: "Overview" },
  { href: "/admin/pages", label: "Website Pages", perm: "pages", group: "Content" },
  { href: "/admin/sections", label: "Sections Manager", perm: "sections", group: "Content" },
  { href: "/admin/media", label: "Media Library", perm: "media", group: "Content" },
  { href: "/admin/services", label: "Services", perm: "services", group: "Content" },
  { href: "/admin/navigation", label: "Navigation", perm: "navigation", group: "Content" },
  { href: "/admin/header-footer", label: "Header & Footer", perm: "header_footer", group: "Content" },
  { href: "/admin/policies", label: "Policies & Legal Pages", perm: "pages", group: "Content" },
  { href: "/admin/seo", label: "SEO Manager", perm: "seo", group: "Content" },
  { href: "/admin/properties", label: "Properties", perm: "properties", group: "Listings" },
  { href: "/admin/rentals", label: "Rental Listings", perm: "rentals", group: "Listings" },
  { href: "/admin/land", label: "Land Cutting Manager", perm: "land", group: "Listings" },
  { href: "/admin/map", label: "Regional Connectivity", perm: "map", group: "Maps" },
  { href: "/admin/map-explorer", label: "Land Explorer", perm: "map", group: "Maps" },
  { href: "/admin/map-health", label: "API Health & Usage", perm: "map", group: "Maps" },
  { href: "/admin/map/settings", label: "General Map Settings", perm: "map", group: "Maps" },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries", group: "Customers" },
  { href: "/admin/animation", label: "Animation Settings", perm: "animation", group: "System" },
  { href: "/admin/settings", label: "Global Settings", perm: "settings", group: "System" },
  { href: "/admin/users", label: "Users & Roles", perm: "users", group: "System" },
  { href: "/admin/activity", label: "Activity Logs", perm: "activity", group: "System" },
];
