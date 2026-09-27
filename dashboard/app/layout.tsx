/* Website ka common layout: theme, navigation aur beta notice sab pages par lagte hain. */
import { publicRuntime } from "../../shared/src/public-contact.js";
import { PublicRuntimeProvider, BetaNotice } from "../components/prix/beta-notice";
import "../styles/day12.css";
import "../styles/day16.css";
import NavigationBar from "../components/prix/navigation-bar";
import type { Metadata } from "next";
import "../styles/globals.css";
import "../styles/prix-control.css";
import "../styles/public-site.css";
import "../styles/prix-orbit.css";
export const metadata: Metadata = {
  title: "Prix Control Center",
  description: "Configure Prix modules, commands, permissions and messages.",
  other: {
    "codex-preview": "development"
  },
  icons: {
    icon: "/prix-logo.jpg",
    shortcut: "/prix-logo.jpg"
  }
};
export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <html lang="en">
      <body className="antialiased"><PublicRuntimeProvider initialConfig={publicRuntime(process.env)}><NavigationBar /><BetaNotice />{children}</PublicRuntimeProvider></body>
    </html>;
}

import "../styles/day17.css";

import '../styles/day18.css';

import "../styles/public-update.css";
