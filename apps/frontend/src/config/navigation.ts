export type AdminNavGroup = "Film" | "Ads" | "Section" | "Users";

export interface AdminNavLink {
  name: string;
  href: string;
  icon: string;
  group?: AdminNavGroup;
}

export const ADMIN_NAV_GROUP_ICONS: Record<AdminNavGroup, string> = {
  Film: "film",
  Ads: "ads",
  Section: "layout",
  Users: "users",
};

export const NAV_LINKS = {
  public: [
    { name: "Beranda", href: "/", icon: "" },
    { name: "Film & Tayangan", href: "/movies", icon: "" },
    { name: "Kategori", href: "/categories", icon: "" },
  ],
  member: [
    { name: "Home", href: "/home", icon: "" },
    { name: "Movies & Shows", href: "/movies", icon: "" },
    { name: "Kategori", href: "/categories", icon: "" },
  ],

  // Menu untuk admin biasa
  adminBasic: [
    { name: "Home", href: "/admin", icon: "dashboard" },
    { name: "Katalog Film", href: "/admin/movies", icon: "film", group: "Film" },
    { name: "Verifikasi Film", href: "/admin/verifikasi-film", icon: "monitor-play", group: "Film" },
    { name: "Informasi Film", href: "/admin/info", icon: "info", group: "Film" },
    { name: "Logo", href: "/admin/ads", icon: "ads", group: "Ads" },
    { name: "Banner Iklan", href: "/admin/banner-ads", icon: "ads", group: "Ads" },
    { name: "Kelola Banner", href: "/admin/banners", icon: "image", group: "Ads" },
    { name: "Home Sections", href: "/admin/sections", icon: "sliders-horizontal", group: "Section" },
    { name: "Footer", href: "/admin/footer", icon: "layout", group: "Section" },
    { name: "Kelola Users", href: "/admin/users", icon: "users", group: "Users" },
    { name: "Verifikasi Kontributor", href: "/admin/verifikasi-kontributor", icon: "shield-check", group: "Users" },
    { name: "Laporan Bug", href: "/admin/reports", icon: "flag", group: "Users" },
    { name: "Akses Manual (Temp)", href: "/admin/akses-manual", icon: "shield-check", group: "Users" },
    { name: "Batch 2 (Testing)", href: "/admin/batch2", icon: "film" },
  ] as AdminNavLink[],

  // Menu tambahan untuk superadmin (semua + management)
  adminSuper: [
    { name: "Home", href: "/superadmin", icon: "dashboard" },
    { name: "Katalog Film", href: "/superadmin/movies", icon: "film", group: "Film" },
    { name: "Verifikasi Film", href: "/admin/verifikasi-film", icon: "monitor-play", group: "Film" },
    { name: "Informasi Film", href: "/superadmin/info", icon: "info", group: "Film" },
    { name: "Logo", href: "/superadmin/ads", icon: "ads", group: "Ads" },
    { name: "Banner Iklan", href: "/superadmin/banner-ads", icon: "ads", group: "Ads" },
    { name: "Kelola Banner", href: "/superadmin/banners", icon: "image", group: "Ads" },
    { name: "Home Sections", href: "/admin/sections", icon: "sliders-horizontal", group: "Section" },
    { name: "Footer", href: "/admin/footer", icon: "layout", group: "Section" },
    { name: "Kelola Users", href: "/superadmin/users", icon: "users", group: "Users" },
    { name: "Verifikasi Kontributor", href: "/admin/verifikasi-kontributor", icon: "shield-check", group: "Users" },
    { name: "Laporan Bug", href: "/admin/reports", icon: "flag", group: "Users" },
    { name: "Akses Manual (Temp)", href: "/admin/akses-manual", icon: "shield-check", group: "Users" },
    { name: "Batch 2 (Testing)", href: "/admin/batch2", icon: "film" },
    { name: "Subscriptions", href: "/superadmin/subscriptions", icon: "coins" },
    { name: "Discounts", href: "/superadmin/discounts", icon: "tag" },
  ] as AdminNavLink[],

  // Legacy alias — backward compatibility
  admin: [
    { name: "Home", href: "/admin", icon: "dashboard" },
    { name: "Movies", href: "/admin/movies", icon: "film" },
    { name: "Home Sections", href: "/admin/sections", icon: "sliders-horizontal" },

    { name: "Genre & Kategori", href: "/admin/info", icon: "info" },
    { name: "Banners", href: "/admin/banners", icon: "image" },
    { name: "Ads", href: "/admin/ads", icon: "ads" },
    { name: "Laporan Bug", href: "/admin/reports", icon: "flag" },
    { name: "Users", href: "/admin/users", icon: "users" },
    { name: "Akses Manual (Temp)", href: "/admin/akses-manual", icon: "shield-check" },
    { name: "Batch 2 (Testing)", href: "/admin/batch2", icon: "film" },
  ],
};
