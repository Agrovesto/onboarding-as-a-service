/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';

import AgentOnboardingProcess from './AgentOnboardingProcess';
import FarmerOnboardingProcess from './FarmerOnboardingProcess';
import MembershipOnboardingProcess from './MembershipOnboardingProcess';
import OrganizationOnboardingProcess from './OrganizationOnboardingProcess';

import { Arrow_Right_Icon, Signup_User_Icon } from '@/assets/images';
import { AuthWrapper } from '@/components/auth';
import { useAppDispatch } from '@/hooks';
import authApis from '@/services/auth/authApis';
import {
  setBusinessCode,
  setBusinessLogo,
  setBusinessName,
  setBusinessWebsite,
  setSignage,
} from '@/states/slices/businessReducer';



const SignUp = () => {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const bsCd = searchParams.get('bsCd') ?? import.meta.env.VITE_BSCD;
  const signage = searchParams.get('signage') ?? import.meta.env.VITE_SIGNAGE;

  dispatch(setBusinessCode(bsCd));
  dispatch(setSignage(signage));

  const [businessData, setBusinessData] = useState<{
    data?: {
      businessLogo?: string;
      businessName?: string;
    };
  } | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [showForm, setShowForm] = useState(false);

  // Load business details
  const getBusinessCode = useCallback(async () => {
    if (!bsCd || !signage) return;
    try {
      const response = await authApis.loadBusiness({
        businessCode: bsCd,
        signage,
      });
      setBusinessData(response);
      const { data } = response;
      dispatch(setBusinessName(data.businessName));
      dispatch(setBusinessCode(data.businessCode));
      dispatch(setBusinessLogo(data.businessLogo));
      dispatch(setBusinessWebsite(data.website));
    } catch {
      toast.error('Failed to fetch business data');
    }
  }, [bsCd, signage, dispatch]);

  useEffect(() => {
    void getBusinessCode();
  }, [getBusinessCode]);

  const handleRoleSelect = (role: string) => {
    setSelectedRole(role);
    setShowForm(false); // Reset form when role changes
  };

  const handleNext = () => {
    if (!selectedRole) return;

    if (selectedRole === 'Agent') {
      // Show Agent form inline
      setShowForm(true);
      setSelectedRole('Agent');
    } else if (selectedRole === 'Membership') {
      setShowForm(true);
      setSelectedRole('Membership');
    } else if (selectedRole === 'Organization') {
      setShowForm(true);
      setSelectedRole('Organization');
    } else if (selectedRole === 'Farmer') {
      setShowForm(true);
      setSelectedRole('Farmer');
    }
  };


  const handleGoBack = () => {
    setShowForm(false);
    setSelectedRole('');
  };

  if (showForm && selectedRole === 'Agent') {
    return <AgentOnboardingProcess onGoBack={handleGoBack} />;
  }
  if (showForm && selectedRole === 'Farmer') {
    return <FarmerOnboardingProcess onGoBack={handleGoBack} />;
  }
  if (showForm && selectedRole === 'Organization') {
    return <OrganizationOnboardingProcess onGoBack={handleGoBack} />;
  }
  if (showForm && selectedRole === 'Membership') {
    return <MembershipOnboardingProcess onGoBack={handleGoBack} />;
  }

  return (
    <AuthWrapper
      businessLogo={businessData?.data?.businessLogo}
      businessName={businessData?.data?.businessName}
    >
      <div className="w-full max-w-md flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[8px] items-start text-left">
          <div className="w-full mb-4">
            <img
              src={Signup_User_Icon}
              alt="user"
              className=""
            />
          </div>
          <h1 className="text-[32px] font-medium text-[#1E1E1E]">
            Create your NomaOS account
          </h1>
          <p className="text-[16px] font-normal text-[#686868]">
            Choose how you want to use NomaOS
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Agent', value: 'Agent' },
            { label: 'Farmer', value: 'Farmer' },
            { label: 'Membership', value: 'Membership' },
            { label: 'Organization', value: 'Organization' },
          ].map((role) => (
            <motion.button
              key={role.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => handleRoleSelect(role.value)}
              className={`p-4 text-[14px] leading-[21.12px] font-medium border rounded-[12px] text-center transition ${selectedRole === role.value
                ? 'border-[#B2DED1] bg-[#E6F5F0] text-[#059669]'
                : 'border-[#EFEFF3] bg-white text-[#686868] hover:border-[#059669]'
                }`}
            >
              <span className="text-[16px] font-medium">{role.label}</span>
            </motion.button>
          ))}
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          type="button"
          onClick={handleNext}
          disabled={!selectedRole}
          className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] border border-white px-4 py-3 shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]  hover:bg-[#047857] disabled:opacity-50 flex items-center justify-center gap-2  disabled:cursor-not-allowed"
        >
          Next{' '}
          <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4" />
        </motion.button>

        <p className="text-center text-[14px] font-normal text-[#686868]">
          Have an account already?{' '}
          <Link to="/login" className="text-[#059669] underline">
            Sign In
          </Link>
        </p>
      </div>
    </AuthWrapper>
  );
};

export default SignUp;
