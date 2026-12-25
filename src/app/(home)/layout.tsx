import "lenis/dist/lenis.css";
import Footer from "@/components/home/Footer";
import Navbar from "@/components/home/Navbar";
import SmoothScroll from "@/components/home/SmoothScroll";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <SmoothScroll>
      <Navbar />
      {children}
      <Footer />
    </SmoothScroll>
  );
}
