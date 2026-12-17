import type { Metadata } from "next";
import { Post } from "../_components/post/post";

export const metadata: Metadata = { title: "the post office" };

export default function PostPage() {
  return <Post />;
}
