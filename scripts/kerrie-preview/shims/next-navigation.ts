import { navigate } from "../router";

/** Stand-in for next/navigation in the preview. */
export function useRouter() {
  return { push: navigate, replace: navigate, back: () => window.history.back(), forward: () => window.history.forward(), refresh: () => {}, prefetch: () => {} };
}

export function notFound(): never {
  throw new Error("not found");
}
