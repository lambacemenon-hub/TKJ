import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { Profile } from "@/components/sections/Profile";
import { Stats } from "@/components/sections/Stats";
import { Services } from "@/components/sections/Services";

export function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Stats />
        <Profile />
        <Services />
      </main>
      <Footer />
    </>
  );
}
