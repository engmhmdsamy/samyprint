type IconName =
  | 'printer'
  | 'palette'
  | 'doc'
  | 'spiral'
  | 'card'
  | 'pen'
  | 'bag'
  | 'gift'
  | 'pin'
  | 'phone'
  | 'chat'
  | 'clock';

const paths: Record<IconName, React.ReactNode> = {
  printer: (
    <>
      <path d="M7 8V4h10v4" />
      <rect x="3" y="8" width="18" height="8" rx="2" />
      <path d="M7 13h10v7H7z" />
      <path d="M17 11h.01" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4 6 6 0 0 0-6-6z" />
      <path d="M7.5 10.5h.01M10 7h.01M14 7h.01" />
    </>
  ),
  doc: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>
  ),
  spiral: (
    <>
      <rect x="7" y="3" width="12" height="18" rx="2" />
      <path d="M7 7h4M7 12h4M7 17h4" />
      <circle cx="5" cy="7" r="1.6" />
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="5" cy="17" r="1.6" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M13 10h5M13 14h5M5.5 16c.7-1.6 4.3-1.6 5 0" />
    </>
  ),
  pen: (
    <>
      <path d="M15.5 4.5 19.5 8.5 8 20H4v-4z" />
      <path d="M13 7l4 4" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2M9 13h6" />
    </>
  ),
  gift: (
    <>
      <path d="M4 11h16v9H4z" />
      <path d="M2 7h20v4H2zM12 7v13" />
      <path d="M12 7S10.5 3 8 3a2 2 0 0 0 0 4zM12 7s1.5-4 4-4a2 2 0 0 1 0 4z" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  phone: (
    <>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </>
  ),
  chat: (
    <>
      <path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-6a8 8 0 1 1 17-5z" />
      <path d="M8.5 11.5c.8 1.8 2.2 3.2 4 4l1.2-1.6 2.3 1.2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export type { IconName };
