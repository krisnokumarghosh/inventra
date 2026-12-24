import Breakout from "@/components/home/Breakout";
import CallToAction from "@/components/home/CallToAction";
import Hero from "@/components/home/Hero";
import Dashboard from "@/components/home/Dashboard";
import ModuleTicker from "@/components/home/ModuleTicker";
import Modules from "@/components/home/Modules";
import Plans from "@/components/home/Plans";
import Roles from "@/components/home/Roles";
import Testimonials from "@/components/home/Testimonials";
import Workflow from "@/components/home/Workflow";

export default function Home() {
  return (
    <main>
      <Hero />
      <ModuleTicker />
      <Dashboard />
      {/* Scopes the pinned breakout so it releases after the modules. */}
      <div>
        <Breakout />
        <Modules />
      </div>
      <Workflow />
      <Plans />
      <Testimonials />
      <Roles />
      <CallToAction />
    </main>
  );
}
