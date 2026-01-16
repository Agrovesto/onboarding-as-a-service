import { Logo } from "@/assets/LandingPage";
import React from "react";
import { useNavigate } from "react-router-dom";

const Header: React.FC = () => {
  
  const navigate = useNavigate();
return (
<header className="fixed top-0 w-full bg-white/95 backdrop-blur-md border-b border-gray-200 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src={Logo} alt="" className="w-[120px] " />
          </div>
          
          <nav className="hidden md:flex space-x-8">
            <a href="#" className="text-gray-700 hover:text-emerald-600 transition-colors font-medium">Features</a>
            <a href="#" className="text-gray-700 hover:text-emerald-600 transition-colors font-medium">Solutions</a>
            <a href="#" className="text-gray-700 hover:text-emerald-600 transition-colors font-medium">Platform</a>
            <a href="#" className="text-gray-700 hover:text-emerald-600 transition-colors font-medium">Pricing</a>
          </nav>
          
          <div className="flex items-center space-x-4">
            <button 
             onClick={() =>
                              navigate(
                                `/login`
                              )
                            }
            className="text-gray-700 hover:text-emerald-600 transition-colors font-medium"
            > 
              Sign In
            </button>
             <button 
             onClick={() =>
                              navigate(
                                `/signup`
                              )
                            }
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg transition-colors font-medium">
              Get Started
            </button>
           
            {/* <a href="https://calendly.com/agrovesto"  
            // onClick={() =>
            //                   navigate(
            //                     `/orgsignup`
            //                   )
            //                 }
            
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg transition-colors font-medium">
              Get Started
            </a> */}
          </div>
        </div>
      </header>
  );
};

export default Header;


