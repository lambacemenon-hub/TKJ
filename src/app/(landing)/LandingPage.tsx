import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { Profile } from "@/components/sections/Profile";
import { Stats } from "@/components/sections/Stats";
import { Services } from "@/components/sections/Services";
import { Certification } from "@/components/sections/Certification";
import { CareerProspects } from "@/components/sections/CareerProspects";

export function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Profile />
        <Services />
        <Stats />
        <Certification />
        <CareerProspects />
      </main>
      <Footer />
    </>
  );
}
