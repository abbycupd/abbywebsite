/**
 * Little hand-drawn-ish icons. Slightly uneven strokes on purpose.
 * Decorative by default (aria-hidden); buttons carry their own labels.
 */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const CloseIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5.5 5.8c4.2 4 8.6 8.4 12.8 12.6M18.3 5.4C14 9.6 9.9 14 5.8 18.4" />
  </Svg>
);

export const PlusIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12.2 4.5c-.2 5-.1 10 .1 15M4.6 12.1c5-.3 9.9-.2 14.9.1" />
  </Svg>
);

export const MinusIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.6 12.1c5-.3 9.9-.2 14.9.1" />
  </Svg>
);

export const SearchIcon = (p: P) => (
  <Svg {...p}>
    <path d="M10.4 4.2c3.6-.2 6.3 2.5 6.2 5.9-.1 3.4-2.9 6-6.3 5.9-3.4-.1-6-2.8-5.9-6.1.1-3.1 2.7-5.6 6-5.7z" />
    <path d="M15.2 15.1c1.5 1.6 3 3.1 4.5 4.6" />
  </Svg>
);

export const StarIcon = ({ filled, ...p }: P & { filled?: boolean }) => (
  <Svg {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 3.6l2.5 5.1 5.6.7-4.1 3.9 1.1 5.6-5.1-2.8-5 2.8 1-5.6-4.1-3.9 5.6-.8z" />
  </Svg>
);

export const DiceIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5.2 4.6c4.6-.4 9.2-.3 13.9.2.5 4.8.4 9.6-.1 14.3-4.6.4-9.3.4-13.9-.1-.4-4.8-.4-9.6.1-14.4z" />
    <circle cx="8.6" cy="8.5" r=".9" fill="currentColor" />
    <circle cx="15.4" cy="15.4" r=".9" fill="currentColor" />
    <circle cx="12" cy="12" r=".9" fill="currentColor" />
    <circle cx="15.4" cy="8.5" r=".9" fill="currentColor" />
    <circle cx="8.6" cy="15.4" r=".9" fill="currentColor" />
  </Svg>
);

export const PencilIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.6 19.5l.8-4L15.8 5.1c.9-.9 2.3-.8 3.1.1.8.8.8 2.1 0 2.9L8.5 18.6l-3.9.9z" />
    <path d="M14 7l3 3" />
  </Svg>
);

export const TrashIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 6.6c5-.3 10-.2 15 .1M9.5 6.4c0-1.3.6-2 2.5-2s2.5.7 2.5 2M6.5 6.9l1 12.6c3 .3 6 .3 9 0l1-12.5" />
    <path d="M10.2 10.5l.3 5.8M13.9 10.5l-.3 5.8" />
  </Svg>
);

export const FitIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.6 9V4.7h4.5M19.4 9V4.6h-4.5M4.6 15v4.4h4.5M19.4 15v4.4h-4.5" />
  </Svg>
);

export const BoardIcon = (p: P) => (
  <Svg {...p}>
    <path d="M3.8 5.1c5.5-.4 10.9-.3 16.4.1.3 4.6.3 9.2-.1 13.8-5.4.4-10.9.4-16.3-.1-.4-4.6-.4-9.2 0-13.8z" />
    <path d="M7.2 8.4h4v3.6h-4zM13.6 12.2h3.6v3.6h-3.6z" />
  </Svg>
);

export const ListIcon = (p: P) => (
  <Svg {...p}>
    <path d="M8.5 6.6c3.8-.2 7.5-.1 11.2.1M8.5 12c3.8-.2 7.5-.1 11.2.1M8.5 17.4c3.8-.2 7.5-.1 11.2.1" />
    <circle cx="4.6" cy="6.6" r=".9" fill="currentColor" />
    <circle cx="4.6" cy="12" r=".9" fill="currentColor" />
    <circle cx="4.6" cy="17.4" r=".9" fill="currentColor" />
  </Svg>
);

export const KeyIcon = (p: P) => (
  <Svg {...p}>
    <path d="M8.2 10.9c-2.1 0-3.7 1.6-3.6 3.6 0 2 1.7 3.5 3.7 3.4 2-.1 3.5-1.7 3.4-3.6 0-.4-.1-.8-.2-1.1L19.6 6M16.2 9.4l2 2M14 11.5l1.6 1.6" />
  </Svg>
);

export const BackIcon = (p: P) => (
  <Svg {...p}>
    <path d="M19.5 12.3c-4.9-.3-9.8-.2-14.8 0M9.6 6.8c-1.8 1.8-3.5 3.6-5 5.5 1.6 1.8 3.3 3.6 5.1 5.4" />
  </Svg>
);

export const CheckIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.6 12.8c1.6 1.6 3.2 3.4 4.6 5.2C12.3 13 15.6 8.6 19.6 5" />
  </Svg>
);

export const PinIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 21.2c-3.4-4.1-6.1-7.6-6.1-10.8 0-3.4 2.7-6 6.1-6 3.4 0 6.1 2.6 6.1 6 0 3.2-2.7 6.7-6.1 10.8z" />
    <circle cx="12" cy="10.3" r="2.2" />
  </Svg>
);

export const CameraIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.2 8.1c1.4-.1 2.6-.1 3.5-.2l1.4-2.2c2-.2 3.9-.2 5.8 0l1.4 2.2c1.1.1 2.2.1 3.5.2.3 3.6.3 7.1-.1 10.7-5.1.4-10.2.4-15.4 0-.4-3.6-.4-7.2-.1-10.7z" />
    <circle cx="12" cy="13" r="3.2" />
  </Svg>
);

export const ArrowIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 12.3c4.9-.3 9.8-.2 14.8 0M14.4 6.8c1.8 1.8 3.5 3.6 5 5.5-1.6 1.8-3.3 3.6-5.1 5.4" />
  </Svg>
);

export const UpIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 14.6c2-2 4-4 6-6.1 2 2 4 4.1 6 6.1" />
  </Svg>
);

export const DownIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 9.4c2 2 4 4 6 6.1 2-2 4-4.1 6-6.1" />
  </Svg>
);
