// The /tools directory. To add a tool, add an object to `tools` below.
// It appears on /tools/ (in this order), in the sitemap and in the ⌘K palette.
//
// - status "available" shows `launch` as the main button.
// - status "in-development" shows `note` instead and no download.
// - A tool hosted on this site (like QR Studio) lives in public/tools/<slug>/.
//   Copy it in from its own repo rather than editing it here.

export type ToolStatus = "available" | "in-development";

export type ToolLink = { label: string; href: string };

export type Tool = {
  slug: string; // also the anchor: /tools/#<slug>
  name: string;
  tagline: string;
  description: string;
  status: ToolStatus;
  platform: string; // e.g. "Web", "macOS"
  licence?: string; // e.g. "MIT", once the source is published
  stack: string[];
  features: string[];
  launch?: ToolLink; // where to use or download it
  source?: ToolLink; // the GitHub repository
  note?: string; // shown in place of the launch button
};

export const tools: Tool[] = [
  {
    slug: "qr-studio",
    name: "QR Studio",
    tagline: "Free QR codes. Forever. No accounts, no subscriptions, no expiry dates.",
    description:
      "Design and download static QR codes for websites, Wi-Fi, email, phone numbers, contact cards and plain text. Everything runs in your browser, so nothing you type or upload leaves your device.",
    status: "available",
    platform: "Web",
    licence: "MIT",
    stack: ["JavaScript", "HTML", "CSS", "SVG", "Canvas"],
    features: [
      "Export PNG, SVG, or print and save as PDF",
      "Custom colours, rounded modules, transparent backgrounds and an optional logo",
      "Batch-generate up to 100 codes from a CSV as one ZIP",
      "No watermarks, adverts, tracking or sign-up",
    ],
    launch: { label: "Open QR Studio", href: "/tools/qr-studio/" },
    source: { label: "View on GitHub", href: "https://github.com/abbycupd/qr-studio" },
  },
  {
    slug: "portside",
    name: "Portside",
    tagline: "See what's running on your ports.",
    description:
      "A native macOS menu bar utility for discovering and managing local development servers and listening ports. See which process owns which port, open or copy its local address, and stop servers you started.",
    status: "in-development",
    platform: "macOS",
    stack: ["Swift", "SwiftUI", "macOS 13+"],
    features: [
      "Lists listening TCP ports with process name, PID and address",
      "Search, and filter to localhost-only servers",
      "Stops only your own processes, after a confirmation, without sudo",
    ],
    note: "Not available to download yet. It will be published here once it has been built and tested on macOS.",
  },
];
