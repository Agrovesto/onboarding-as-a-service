/* eslint-disable react/react-in-jsx-scope */
import {  TrendingUp, MapPin, Tractor, Shield } from 'lucide-react';

const CoreCapabilities = () => {  
 
  const coreCapabilities = [
    {
      icon: MapPin,
      title: "Geospatial Farm Mapping",
      description: "Precision mapping with crop-specific metadata and satellite integration",
      color: "text-emerald-500",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200"
    },
    {
      icon: TrendingUp,
      title: "AI-Powered Advisory",
      description: "Personalized agronomic recommendations using machine learning",
      color: "text-blue-500",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200"
    },
    {
      icon: Tractor,
      title: "Yield Recording & Analytics",
      description: "Comprehensive yield tracking and performance analysis over time",
      color: "text-orange-500",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200"
    },
    { 
      icon: Shield,
      title: "Integrated Risk Management",
      description: "Weather alerts, market data, and pest management systems",
      color: "text-emerald-500",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200"
    }
  ];

  return (
<section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Core Platform <span className="text-emerald-600">Capabilities</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto">
              Advanced technology features that power our comprehensive agricultural platform.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {coreCapabilities.map((capability, index) => {
              const IconComponent = capability.icon;
              return (
                <div 
                  key={index}
                 className={`group ${capability.bgColor} ${capability.borderColor}  rounded-2xl p-8 text-center hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer bg-[linear-gradient(145deg,hsl(0_0%_100%)_0%,hsl(204_94%_94%)_100%)]`} 
                >
                  <div className={`w-16 h-16 ${capability.color} bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4  transition-colors">
                    {capability.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {capability.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
  );
};

export default CoreCapabilities;
