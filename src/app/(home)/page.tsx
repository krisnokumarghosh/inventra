import Businesses from "@/components/home/Businesses";
import CallToAction from "@/components/home/CallToAction";
import Dashboard from "@/components/home/Dashboard";
import Hero from "@/components/home/Hero";
import Modules from "@/components/home/Modules";
import ModuleTicker from "@/components/home/ModuleTicker";
import Plans from "@/components/home/Plans";
import Roles from "@/components/home/Roles";
import Safeguards from "@/components/home/Safeguards";
import Testimonials from "@/components/home/Testimonials";
import Workflow from "@/components/home/Workflow";

export default function Home() {
  return (
    <main>
      <Hero />
      <ModuleTicker />
      <Modules />
      <Workflow />
      <Businesses />
      <Dashboard />
      <Roles />
      <Safeguards />
      <Plans />
      <Testimonials />
      <CallToAction />
    </main>
  );
}
