/* eslint-disable react/react-in-jsx-scope */
import LandingPage from "@/layouts/LandingPage";

// Import sections
import Hero from './sections/Hero';
import About from './sections/About';
import CoreCapabilities from "./sections/CoreCapabilities.tsx";
import Features from "./sections/Features/index.tsx";
import CTA from "./sections/CTA/index.tsx";
// import HowItWorks from './sections/HowItWorks';
// import Features from './sections/Features';
// import Testimonials from './sections/Testimonials';
// import CTA from './sections/CTA';

const HomePage = () => {
  return (
    <LandingPage>
      <Hero />
      <About />
      <CoreCapabilities />
      <Features />
      <CTA />
    </LandingPage>
  );
};

export default HomePage;
