"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ZoomProvider } from "./parts";
import { useLandingMotion } from "./motion";
import { Announcement, Footer, Nav } from "./sections";

/** Frame shared by every marketing page: announcement, nav, footer, screenshot zoom and scroll animations. */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useLandingMotion(root, path);
  return (
    <ZoomProvider>
      <div ref={root} className="lx">
        <div className="lx-progress" aria-hidden="true"><i /></div>
        <a href="#main" className="lx-skip">Skip to content</a>
        <Announcement />
        <Nav />
        <main id="main" key={path}>{children}</main>
        <Footer />
      </div>
    </ZoomProvider>
  );
}
