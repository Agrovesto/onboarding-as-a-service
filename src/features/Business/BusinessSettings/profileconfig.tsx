import { ArrowLeft, Lock, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Profilesettings = () => {
  const navigate = useNavigate();

  const cards = [
    {
      title: "Update Profile",
      description: "Update your personal and business information",
      icon: <CreditCard size={24} />,
      route: "/business/settings/profile/update-profile",
    },
    {
      title: "Change Password",
      description: "Update your account password",
      icon: <Lock size={24} />,
      route: "/business/settings/profile/change-password",
    },
    {
      title: "Wallet / Account Details",
      description: "View your bank and wallet information",
      icon: <CreditCard size={24} />,
      route: "/business/settings/wallet",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200 mb-8"
      >
        <ArrowLeft size={18} /> Back
      </button>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => (
          <div
            key={card.title}
            onClick={() => navigate(card.route)}
            className="cursor-pointer p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition flex flex-col gap-4"
          >
            <div className="text-green-600">{card.icon}</div>
            <h2 className="text-lg font-semibold text-gray-800">
              {card.title}
            </h2>
            <p className="text-sm text-gray-500">{card.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Profilesettings;
