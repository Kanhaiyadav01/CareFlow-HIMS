import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import { cookies } from "next/headers";
import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "CareFlow HIMS",
  description: "Hospital operations, seamlessly connected.",
  robots: { index: false, follow: false },
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const preference = (await cookies()).get("careflow-theme")?.value;
  const theme =
    preference === "dark" || preference === "light" ? preference : "system";
  return (
    <html lang="en" data-astryx-theme="neutral" data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
