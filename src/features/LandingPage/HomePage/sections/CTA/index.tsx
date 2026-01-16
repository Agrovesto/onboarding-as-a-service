/* eslint-disable react/react-in-jsx-scope */
import { ArrowRight, Calendar, Mail, Phone,  } from 'lucide-react';
//import { useNavigate } from 'react-router-dom';


const CTA = () => {
  //const navigate = useNavigate();
  return (
  <section className="py-20 bg-[linear-gradient(135deg,#157f3c,#007acc)] relative overflow-hidden">


        <div className="container mx-auto px-6 relative z-10">
          <div className="bg-white/95 backdrop-blur-lg rounded-3xl p-12 shadow-2xl max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Ready to Transform Your<br />
                <span className="text-emerald-600">Agricultural Operations?</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                Join thousands of farmers, cooperatives, and agribusiness organizations 
                already benefiting from our comprehensive digital platform.
              </p>
            </div>

            {/* Enhanced Stats */}
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-emerald-600 mb-2">24/7</div>
                <div className="text-gray-700 font-medium">Platform Support</div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-emerald-600 mb-2">99.9%</div>
                <div className="text-gray-700 font-medium">Uptime Guarantee</div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-emerald-600 mb-2">30+</div>
                <div className="text-gray-700 font-medium">Businesses Served</div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
          <a href="https://calendly.com/agrovesto" className="group bg-gradient-to-tr to-[#007acc] from-[#157f3c] hover:bg-gray-50 text-white px-8 py-2 rounded-xl font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-xl flex items-center space-x-2"
          //  onClick={() =>
          //       navigate("/orgSignup")
          //     }
              >
              <span>Get Started Today</span>
  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
</a>
              <a href="mailto:info@agrovesto.com" className="group border-2 border-gray-300 hover:border-emerald-500 text-gray-700 hover:text-emerald-600 px-8 py-2 rounded-xl font-semibold text-lg transition-all duration-300 hover:scale-105 bg-white hover:bg-emerald-50">
                Request Demo
              </a>
            </div>

            {/* Contact Information */}
            <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-8 text-gray-600">
              <div className="flex items-center space-x-2 hover:text-emerald-600 transition-colors cursor-pointer">
                <Phone className="w-5 h-5" />
                <span>09010674515</span>
              </div>
              <div className="flex items-center space-x-2 hover:text-emerald-600 transition-colors cursor-pointer">
                <Mail className="w-5 h-5" />
               <a href="mailto:agrovesto@gmail.com"> <span> info@agrovesto.com</span></a>
              </div>
              <div className="flex items-center space-x-2 hover:text-emerald-600 transition-colors cursor-pointer">
                <Calendar className="w-5 h-5" />
               <a href="https://calendly.com/agrovesto"> <span>Schedule a Call</span></a>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
};

export default CTA;
