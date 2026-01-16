import React, { useEffect, useState } from "react";
import { ArrowRight, Sprout, TrendingUp, Users } from "lucide-react";
import { Hero_Image } from "@/assets/images";
//import { useNavigate } from 'react-router-dom';

interface CountUpProps {
  end: number;
  duration?: number;
  suffix?: string;
}

const Hero = () => {
  //const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const stats = [
    { number: 10, suffix: "K+", label: "Registered Farmers" },
    { number: 80, suffix: "+", label: "Partner Organizations" },
    { number: 95, suffix: "%", label: "Yield Improvement" },
  ];

  const CountUp: React.FC<CountUpProps> = ({
    end,
    duration = 2000,
    suffix = "",
  }) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
      let startTime: number;
      const animate = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        setCount(Math.floor(progress * end));
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }, [end, duration]);

    return (
      <span>
        {count.toLocaleString()}
        {suffix}
      </span>
    );
  };

  return (
    <>
      {/* Hero Section */}
      <section
        style={{
          backgroundImage: `url(${Hero_Image})`,
        }}
        className="pt-[150px] pb-16 relative overflow-hidden bg-cover bg-center"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#157f3c]/80 to-[#007acc]/80"></div>

        {/* Animated background elements */}
        <div className="absolute ">
          <div className="absolute top-[150px] left-10 w-[160px] h-32 animate-pulse delay-1000">
            <div className="flex flex-col space-y-2 mb-4 p-4 bg-white/20 backdrop-blur-md rounded-lg z-50 border border-white/20">
              <Users className="w-6 h-6 text-white" />
              <span className="text-white font-medium">
                Multi-Stakeholder Platform
              </span>
            </div>
          </div>
        </div>

        <div className="absolute top-[350px] right-10 w-[160px] h-32  animate-pulse delay-1000">
          <div className="flex flex-col space-y-2 mb-4 p-4 bg-white/20 backdrop-blur-md rounded-lg z-50 border border-white/20">
            <TrendingUp className="w-6 h-6 text-white" />
            <span className="text-white font-medium">AI-Powered Analytics</span>
          </div>
        </div>

        <div className=" mx-auto px-6 relative z-10">
          {/* Badge */}
          <div
            className={`flex justify-center mb-8 transition-all duration-1000 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className="bg-white/20 backdrop-blur-md rounded-full px-6 py-3 border border-white/30">
              <div className="flex items-center space-x-2 text-white">
                <Sprout className="w-5 h-5" />
                <span className="font-medium">
                  New-Generation AgTech Platform
                </span>
              </div>
            </div>
          </div>

          {/* Main heading */}
          <div
            className={`text-center mb-12 transition-all duration-1000 delay-300 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Transforming Agriculture
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-emerald-100">
                Through
              </span>
              <br />
              Digital Innovation
            </h1>
            <p className="text-xl md:text-2xl text-emerald-50 max-w-4xl mx-auto leading-relaxed">
              Comprehensive platform service connecting farmers, cooperatives,
              financial institutions, and agribusiness stakeholders through
              AI-powered solutions and data-driven insights.
            </p>
          </div>

          {/* Stats */}
          <div
            className={`flex flex-col md:flex-row justify-center items-center space-y-8 md:space-y-0 md:space-x-16 mb-12 transition-all duration-1000 delay-500 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">
                  <CountUp end={stat.number} suffix={stat.suffix} />
                </div>
                <div className="text-emerald-100 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div
            className={`flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6 transition-all duration-1000 delay-700 ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <a
              href="https://calendly.com/agrovesto"
              className="group bg-gradient-to-tr to-[#007acc] from-[#157f3c] hover:bg-gray-50 text-white px-8 py-2 rounded-xl font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-xl flex items-center space-x-2"
              // onClick={() =>
              //         navigate("/orgSignup")
              //       }
            >
              <span>Get Started Today</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </a>

            <button className="group border-1 border-white/30 text-white px-8 py-2 rounded-xl font-semibold text-lg transition-all duration-300 hover:bg-white/10 hover:scale-105 bg-white/10 backdrop-blur-md">
              Watch Demo
            </button>
          </div>
        </div>
      </section>
    </>
  );
};

export default Hero;
