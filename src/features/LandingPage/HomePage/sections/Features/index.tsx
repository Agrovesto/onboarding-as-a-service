/* eslint-disable react/react-in-jsx-scope */

import { AlarmCheckIcon, BarChart3, Brain, CloudIcon, CreditCard, Fingerprint, MapPin, ShoppingCart, TrendingUp, TruckIcon, WarehouseIcon, WholeWordIcon } from "lucide-react";

const Features = () => {

  return (
    <section className="py-20 bg-[#e1f3fe4d]">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Comprehensive Platform <span className="text-emerald-600">Features</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto">
              Every tool you need to digitize and optimize agricultural operations, from farm 
              registration to global market access.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-12">
            {/* Registration & Profiling */}
            <div className=" ">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Registration & Profiling
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <Fingerprint className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Biometric Farmer Registration</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Secure farmer identification using fingerprint and facial recognition technology
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Security</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Identity</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <MapPin className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Geospatial Farm Mapping</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Precision mapping with GPS coordinates and crop-specific metadata
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Mapping</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">GPS</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Services */}
            <div className="">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Financial Services
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <CreditCard className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Input Disbursement Tracking</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Real-time monitoring of agricultural input distribution and usage
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Finance</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Tracking</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Credit Scoring System</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    AI-powered credit assessment based on farmer behavioral history
                  </p>
                  <div className="flex space-x-3">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Credit</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">AI</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics & Intelligence */}
            <div className="">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Analytics & Intelligence
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <BarChart3 className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Yield Recording & Analysis</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Comprehensive yield tracking with performance analytics over time
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Analytics</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Performance</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <Brain className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">AI/ML Agronomic Advisory</h4>
                  </div>
                  <p className="text-gray-600 mb-4">
                    Personalized farming recommendations using machine learning models
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">AI</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Advisory</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Market & Trading */}
            <div className=" ">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Market & Trading
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <ShoppingCart className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Digital Trading Platform</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                      Local and global market access for farmer produce trading
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Trading</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Markets</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <TruckIcon className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Supply Chain Management</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    End-to-end supply chain visibility and management tools
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Supply Chain</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Logistics</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Data Integration */}
            <div className="">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Data Integration
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <CloudIcon className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Weather & Market Data</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Real-time weather forecasts and market price integration
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Weather</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Data</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <WarehouseIcon className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Warehouse Inventory</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Automated inventory management for agricultural warehouses
                  </p>
                  <div className="flex space-x-3">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Inventory</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Management</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Management */}
            <div className="">
              <h3 className="text-[24px] font-bold text-emerald-600 mb-4 text-left">
                Risk Managment
              </h3>
              
              <div className="space-y-8">
                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <AlarmCheckIcon className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Pest & Disease Alerts</h4>
                  </div>
                  <p className="text-gray-600 mb-4 ">
                    Early warning systems for pest outbreaks and disease management
                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Alerts</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Risk</span>
                  </div>
                </div>

                <div className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center bg-[linear-gradient(135deg,#157f3c,#007acc)] transition-colors">
                      <WholeWordIcon className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Global Market Access</h4>
                  </div>
                  <p className="text-gray-600 mb-4">
                    Connect farmers to international buyers and export opportunities


                  </p>
                  <div className="flex space-x-3 ">
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Global</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">Export</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

  );
};

export default Features;
