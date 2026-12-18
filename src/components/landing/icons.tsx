import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  phone: <path d="M5.2 3h2.6l1.2 3.4-1.7 1.2a9 9 0 004.1 4.1l1.2-1.7 3.4 1.2v2.6a1.8 1.8 0 01-2 1.8A11.7 11.7 0 013.4 5 1.8 1.8 0 015.2 3z" />,
  clock: (<><circle cx="10" cy="10" r="7" /><path d="M10 6v4.3l2.8 1.7" /></>),
  cap: (<><path d="M2 7.5l8-4 8 4-8 4-8-4z" /><path d="M5.5 9.7v3.5c0 1 2 2 4.5 2s4.5-1 4.5-2V9.7" /></>),
  calendar: (<><rect x="3" y="4.5" width="14" height="12" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" /></>),
  pin: (<><path d="M10 17.5s5.5-4.7 5.5-9a5.5 5.5 0 10-11 0c0 4.3 5.5 9 5.5 9z" /><circle cx="10" cy="8.5" r="2" /></>),
  flag: <path d="M5 17V3.5M5 4h9l-1.8 3L14 10H5" />,
  x: (<><circle cx="10" cy="10" r="7" /><path d="M7.5 7.5l5 5M12.5 7.5l-5 5" /></>),
  callback: (<><path d="M4.5 9.5A5.5 5.5 0 1110 15.5a5.5 5.5 0 01-4.3-2.1" /><path d="M4.5 6v3.5H8" /><path d="M10 7.5V10l2 1.2" /></>),
  phoneOff: (<><path d="M15.8 14.3v2a1.5 1.5 0 01-1.6 1.5 10.5 10.5 0 01-4.6-1.6m-2.7-2.2A10.5 10.5 0 014 6.2 1.5 1.5 0 015.5 4.6h2l1 2.8-1.4 1" /><path d="M3.5 3.5l13 13" /></>),
  wrongPerson: (<><circle cx="8" cy="7" r="3" /><path d="M2.8 16.2a5.2 5.2 0 0110.4 0" /><path d="M14 7.5l3 3m0-3l-3 3" /></>),
  "calendar-clock": (<><path d="M16.5 9.2V5.5A1.5 1.5 0 0015 4H4.5A1.5 1.5 0 003 5.5V15a1.5 1.5 0 001.5 1.5h4.8" /><path d="M6.5 2.5v3M12.5 2.5v3M3 8h13.5" /><circle cx="14.2" cy="14.2" r="3.6" /><path d="M14.2 12.6v1.6l1.1.7" /></>),
  "thumbs-down": <path d="M14.5 3.5h2A1.5 1.5 0 0118 5v5a1.5 1.5 0 01-1.5 1.5h-2m0-8H6.8a1.6 1.6 0 00-1.6 1.3l-1.1 6a1.6 1.6 0 001.6 1.8h4l-.6 3.1a1.4 1.4 0 002.4 1.2l3-4.3V3.5z" />,
  "user-round-x": (<><circle cx="8.5" cy="6.8" r="3.2" /><path d="M2.8 16.5a5.8 5.8 0 018.8-4.9" /><path d="M13.5 12.5l4 4m0-4l-4 4" /></>),
  check: <path d="M4.5 10.5l3.6 3.6 7.4-8" />,
  eye: (<><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" /><circle cx="10" cy="10" r="2.4" /></>),
  headphones: (<><path d="M3.5 12V10a6.5 6.5 0 0113 0v2" /><rect x="2.5" y="11.5" width="3.5" height="5.5" rx="1.5" /><rect x="14" y="11.5" width="3.5" height="5.5" rx="1.5" /></>),
  play: <path d="M6.5 4.5v11l9-5.5-9-5.5z" fill="currentColor" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

/* Same glyphs, for use inside an <svg>. Stroke stays 1.6px whatever the size. */
export function SvgIcon({ name, x, y, size = 20, color = "currentColor" }: {
  name: IconName; x: number; y: number; size?: number; color?: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 20})`}
      fill="none"
      stroke={color}
      strokeWidth={(1.6 * 20) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color }}
    >
      {paths[name]}
    </g>
  );
}
