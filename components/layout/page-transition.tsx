import { ReactNode } from "react";

// Animasi masuk halaman memakai CSS (.page-transition di app/globals.css).
// Sebelumnya framer-motion dengan `initial={{ opacity: 0 }}` membuat HTML dari server
// tidak terlihat sampai JavaScript selesai hydrate; CSS berjalan sejak paint pertama.
export default function PageTransition({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>;
}
