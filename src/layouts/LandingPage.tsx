import React from "react";

import { Header, Footer } from "../components/landingPage";

interface LandingPageProps {
  children: React.ReactNode;
}

const LandingPage = ({ children }: LandingPageProps) => {
  return (
    <div>
      <Header />
      {children}
      <Footer />
    </div>
  );
};

export default LandingPage;
