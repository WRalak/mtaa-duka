// Generated from docs/design/screens/F-A16.dc.html (approved sidebar); hrefs follow the repository route layout.
// P1 adds App versions (A28) and Privacy requests (A29); their frames await approval.
export interface NavItem {
  label: string;
  href: string;
  screen: string;
  slice: string;
  iconPaths: string;
}
export interface NavGroup {
  group: string;
  items: NavItem[];
}
export const opsNav: NavGroup[] = [
  {
    group: 'Overview',
    items: [
      {
        label: 'Dashboard',
        href: '/',
        screen: 'A02',
        slice: 'I',
        iconPaths: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
      },
      {
        label: 'Live deliveries',
        href: '/live',
        screen: 'A03',
        slice: 'E',
        iconPaths:
          '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
      },
      {
        label: 'Approvals inbox',
        href: '/approvals',
        screen: 'A16',
        slice: 'A',
        iconPaths: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
      },
    ],
  },
  {
    group: 'Operations',
    items: [
      {
        label: 'Orders',
        href: '/orders',
        screen: 'A03',
        slice: 'E',
        iconPaths: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6"/>',
      },
      {
        label: 'Customers',
        href: '/customers',
        screen: 'A05',
        slice: 'F',
        iconPaths: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
      },
      {
        label: 'Shops',
        href: '/shops',
        screen: 'A06',
        slice: 'B',
        iconPaths: '<path d="M3 9l1.5-5h15L21 9"/><path d="M5 13v8h14v-8"/>',
      },
      {
        label: 'Riders',
        href: '/riders',
        screen: 'A07',
        slice: 'E',
        iconPaths:
          '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17l4-8h5l3 8"/>',
      },
      {
        label: 'Verification',
        href: '/verification',
        screen: 'A04',
        slice: 'B',
        iconPaths: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
      },
      {
        label: 'Neighbourhoods',
        href: '/neighbourhoods',
        screen: 'A13',
        slice: 'C',
        iconPaths: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
      },
      {
        label: 'Categories',
        href: '/categories',
        screen: 'A13',
        slice: 'C',
        iconPaths: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
      },
    ],
  },
  {
    group: 'Money',
    items: [
      {
        label: 'Payments',
        href: '/payments',
        screen: 'A08',
        slice: 'D',
        iconPaths: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
      },
      {
        label: 'M-Pesa transactions',
        href: '/mpesa',
        screen: 'A08',
        slice: 'D',
        iconPaths: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
      },
      {
        label: 'Refunds',
        href: '/refunds',
        screen: 'A08',
        slice: 'D',
        iconPaths: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
      },
      {
        label: 'Commission',
        href: '/commission',
        screen: 'A08',
        slice: 'D',
        iconPaths: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
      },
      {
        label: 'Settlements',
        href: '/settlements',
        screen: 'A08',
        slice: 'D',
        iconPaths: '<path d="M3 7h16a2 2 0 0 1 2 2v10H3z"/><path d="M3 7l12-4v4"/>',
      },
      {
        label: 'B2C float',
        href: '/float',
        screen: 'A20',
        slice: 'D',
        iconPaths: '<path d="M3 8h18v12H3z"/><path d="M3 8l3-4h12l3 4"/><path d="M15 14h3"/>',
      },
      {
        label: 'Funds on hold',
        href: '/holds',
        screen: 'A21',
        slice: 'D',
        iconPaths: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
      },
    ],
  },
  {
    group: 'Trust & safety',
    items: [
      {
        label: 'Fraud & risk',
        href: '/fraud',
        screen: 'A10',
        slice: 'H',
        iconPaths: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
      },
      {
        label: 'Investigation cases',
        href: '/cases',
        screen: 'A17',
        slice: 'H',
        iconPaths: '<path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3"/>',
      },
      {
        label: 'Disputes',
        href: '/disputes',
        screen: 'A09',
        slice: 'F',
        iconPaths: '<path d="M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z"/>',
      },
      {
        label: 'Customer support',
        href: '/support',
        screen: 'A09',
        slice: 'F',
        iconPaths: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
      },
      {
        label: 'Privacy requests',
        href: '/privacy-requests',
        screen: 'A29',
        slice: 'P1',
        iconPaths: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12h6"/>',
      },
    ],
  },
  {
    group: 'Insights',
    items: [
      {
        label: 'Analytics & reports',
        href: '/reports',
        screen: 'A14',
        slice: 'I',
        iconPaths: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      },
    ],
  },
  {
    group: 'Admin',
    items: [
      {
        label: 'Staff',
        href: '/staff',
        screen: 'A15',
        slice: 'A',
        iconPaths:
          '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/>',
      },
      {
        label: 'Roles & permissions',
        href: '/roles',
        screen: 'A15',
        slice: 'A',
        iconPaths: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      },
      {
        label: 'Audit logs',
        href: '/audit',
        screen: 'A18',
        slice: 'A',
        iconPaths: '<path d="M6 2h9l5 5v15H6z"/><path d="M9 13h6M9 17h6"/>',
      },
      {
        label: 'Platform settings',
        href: '/settings',
        screen: 'A15',
        slice: 'A',
        iconPaths:
          '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
      },
      {
        label: 'App versions',
        href: '/releases',
        screen: 'A28',
        slice: 'P1',
        iconPaths: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v6M9 10l3 3 3-3"/>',
      },
    ],
  },
];
