import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Lao } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import { FeedbackProvider } from "@/components/feedback";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const lao = Noto_Sans_Lao({
  variable: "--font-lao",
  subsets: ["lao"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ຈົດລາຍຮັບ-ລາຍຈ່າຍ",
  description: "ຈົດລາຍຮັບ-ລາຍຈ່າຍ",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F5F2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="lo" className={`${inter.variable} ${lao.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AuthProvider>
          <FeedbackProvider>{children}</FeedbackProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
