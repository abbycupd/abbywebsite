import type { Metadata } from "next";
import { NoticeBoard } from "../_components/notices/notice-board";

export const metadata: Metadata = { title: "notices." };

export default function NoticesPage() {
  return <NoticeBoard />;
}
