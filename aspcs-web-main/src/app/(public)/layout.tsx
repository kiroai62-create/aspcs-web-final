import { FaWhatsapp } from "react-icons/fa";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WelcomePopupController from "@/components/WelcomePopupController";
import ChatBot from "@/components/ChatBot";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <WelcomePopupController />
      <Navbar />
      <main id="main-content">{children}</main>
      <Footer />

      {/* WhatsApp floating button */}
      <a
        href="https://wa.me/919102997549?text=Hello%20ASPCS,%20I%20want%20more%20information%20about%20admissions."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with ASPCS on WhatsApp"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-2xl transition-all duration-300 hover:scale-105 hover:bg-green-600 sm:bottom-6 sm:right-6"
      >
        <FaWhatsapp size={30} />
      </a>

      <ChatBot />
    </>
  );
}
