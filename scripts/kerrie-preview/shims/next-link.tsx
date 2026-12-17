import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { hrefToHash, navigate } from "../router";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children?: ReactNode; prefetch?: boolean; scroll?: boolean };

/** Stand-in for next/link in the preview: same props, hash navigation. */
export default function Link({ href, children, onClick, prefetch: _p, scroll: _s, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={hrefToHash(href)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
