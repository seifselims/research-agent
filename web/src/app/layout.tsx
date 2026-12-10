import type { Metadata } from "next";
import { MobileBar, Sidebar } from "@/components/sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Research", template: "%s · Research" },
  description: "Ask a question. Get a cited report built from sources the agent actually read.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileBar />
          <main className="flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
