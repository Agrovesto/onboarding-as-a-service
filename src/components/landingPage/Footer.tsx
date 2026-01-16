import {
  Apple,
  Google,
  Instagram,
  Logo,
  Tiktok,
  Twitter,
  Youtube,
} from "@/assets/LandingPage";
import { HelpCircle, Mail } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="w-full border-t bg-background">
      <div className="container px-4 md:px-6 py-16 mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and Contact Section */}
          <div className="space-y-4">
            <Link to="/" className="block">
              <img src={Logo} alt="Agrovesto Logo" className="h-12 w-auto" />
            </Link>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#45574b] text-[16px] leading-[20px] font-bold">
                <HelpCircle className="h-4 w-4" />
                <span>Help Center</span>
              </div>
              <div className="flex items-center gap-2 text-[#45574b] text-[16px] leading-[20px] font-bold">
                <Mail className="h-4 w-4" />
                <a href="mailto:agrovesto@gmail.com">agrovesto@gmail.com</a>
              </div>
            </div>
            {/* Social Media Icons */}
            <div className="flex gap-4">
              <Link
                to="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <img src={Instagram} alt="" srcSet="" />
              </Link>
              <Link
                to="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <img src={Twitter} alt="" srcSet="" />
              </Link>
              <Link
                to="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <img src={Youtube} alt="" srcSet="" />
              </Link>
              <Link
                to="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <img src={Tiktok} alt="" srcSet="" />
              </Link>
            </div>
            <div className=" pt-8">
              <p className=" text-[16px] text-[#45574b] font-normal">
                © 2024 Copyright Agrovesto. <br />
                All rights Reserved
              </p>
            </div>
          </div>

          {/* Company Section */}
          <div className="space-y-4">
            <h3 className="text-[16px] leading-[24px] font-semibold">
              COMPANY
            </h3>
            <nav className="flex flex-col space-y-2">
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Our Terms
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                About Us
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Contact Us
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Privacy Policy
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                FAQ
              </Link>
            </nav>
          </div>

          {/* Products Section */}
          <div className="space-y-4">
            <h3 className="text-[16px] leading-[24px] font-semibold">
              PRODUCTS
            </h3>
            <nav className="flex flex-col space-y-2">
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Invest Commodity
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Trade Commodity
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Sell Commodity
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground" 
              >
                Buy Commodity
              </Link>
              <Link
                to="#"
                className="text-[#45574b] text-[16px] leading-[20px] font-normal hover:text-foreground"
              >
                Blog
              </Link>
            </nav>
          </div>

          {/* Install App Section */}
          <div className="space-y-4">
            <h3 className="text-[16px] leading-[24px] font-semibold">
              INSTALL APP (COMING SOON)
            </h3>
            <div className="flex flex-col gap-3">
              <Link to="#" className="inline-block">
                <img
                  src={Google}
                  alt="Get it on Google Play"
                  className="h-10 w-auto"
                />
              </Link>
              <Link to="#" className="inline-block">
                <img
                  src={Apple}
                  alt="Download on the App Store"
                  className="h-10 w-auto"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
