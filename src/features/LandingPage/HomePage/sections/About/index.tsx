/* eslint-disable react/react-in-jsx-scope */
import {  ChevronRight, DollarSign, FileText, Package, Users } from 'lucide-react';

const stakeholders = [
  {
    title: "Farmer Organizations & Cooperatives",
    description: "Empower your farmer communities with comprehensive management tools",
    icon: Users,
    color: "bg-emerald-50 border-emerald-200",
    iconColor: "text-emerald-600",
    headerColor: "bg-[#c8ead4]",
    learnMoreColor: "text-emerald-600",
    features: [
      "Farmer registration and biometric profiling",
      "Digital membership management", 
      "Cooperative financial tracking",
      "Group purchasing coordination"
    ],
    dotColor: "bg-green-700",
  },
  {
    title: "Farm Input Providers & Manufacturers",
    description: "Streamline distribution and track product performance",
    icon: Package,
    color: "bg-blue-50 border-blue-200",
    iconColor: "text-blue-600",
    headerColor: "bg-[#e1f3fe]",
    learnMoreColor: "text-blue-600",
    features: [
      "Input disbursement tracking",
      "Inventory management systems",
      "Farmer credit assessment",
      "Product performance analytics"
    ],
    dotColor: "bg-blue-700",
  },
  {
    title: "Financial Institutions",
    description: "Make informed lending decisions with comprehensive farmer data",
    icon: DollarSign,
    color: "bg-amber-50 border-amber-200",
    iconColor: "text-amber-600",
    headerColor: "bg-[#ece5df]",
    learnMoreColor: "text-amber-600",
      features: [
      "Risk assessment tools",
      "Credit scoring algorithms",
      "Loan portfolio management",
      "Real-time farmer insights"
    ],
    dotColor: "bg-amber-700",
  },
  {
    title: "Bulk Offtakers & Processors",
    description: "Source quality produce with full traceability",
    icon: FileText,
    color: "bg-teal-50 border-teal-200",
    iconColor: "text-teal-600",
    headerColor: "bg-[#c8ead4]",
    learnMoreColor: "text-teal-600",
    features: [
      "Supply chain transparency",
      "Quality verification systems",
      "Harvest forecasting",
      "Contract farming management"
    ],
    dotColor: "bg-teal-700",
  }
];

const About = () => {

  return (
<section className="py-20 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Built for Every <span className="text-emerald-600">Stakeholder</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our platform serves the entire agricultural ecosystem, providing tailored solutions for 
              each stakeholder in the value chain.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {stakeholders.map((stakeholder, index) => {
              const IconComponent = stakeholder.icon;
              return (
                <div 
                  key={index} 
                  className={`group shadow-lg rounded-2xl  hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer`}
                >
                  <div className={`flex items-start space-x-4 mb-6 p-4 ${stakeholder.headerColor} rounded-t-xl`}>
                    <div className={`w-14 h-14 ${stakeholder.iconColor} bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <IconComponent className="w-7 h-7" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 transition-colors">
                        {stakeholder.title}
                      </h3>
                      <p className="text-gray-600">
                        {stakeholder.description}
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-6 p-4">
                    {stakeholder.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center space-x-3 text-gray-700">
                        <div className={`w-2 h-2 ${stakeholder.dotColor} rounded-full flex-shrink-0`}></div>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button className={`group/btn flex items-center space-x-2 font-semibold  transition-colors p-4 ${stakeholder.learnMoreColor}`}>
                    <span>Learn More</span>
                    <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
  );
};

export default About;
