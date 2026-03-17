import { Check, ChevronDown, Pencil, Wallet } from 'lucide-react';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import Drawer from '@/components/ui/Drawer';
import { farmerApis } from '@/services/farmer';
import { selectOrganizations, selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';


const WALLET_PROVIDERS: { code: string; name: string }[] = [
  { code: 'MTN_MOMO', name: 'MTN MoMo' },
  { code: 'ETRANZACT', name: 'Etranzact' },
  { code: 'FLUTTERWAVE', name: 'Flutterwave Wallet' },
];

interface CreateWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateWalletModal = ({ isOpen, onClose, onSuccess }: CreateWalletModalProps) => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const organizations = useSelector(selectOrganizations);

  const [step, setStep] = useState(1);
  const [provider, setProvider] = useState<{ code: string; name: string } | null>(null);
  const [providerDropdownOpen, setProviderDropdownOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [nin, setNin] = useState('');
  const [dob, setDob] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successDetails, setSuccessDetails] = useState<{ accountName?: string; walletAccountNumber?: string } | null>(null);

  const bizCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';
  const env = import.meta.env.VITE_ENV ?? '';
  const organizationCode = organizations[0]?.organizationCode ?? '';

  const reset = useCallback(() => {
    setStep(1);
    setProvider(null);
    setPhone('');
    setFullName('');
    setNin('');
    setDob('');
    setIsDefault(false);
    setSubmitting(false);
    setSuccessDetails(null);
  }, []);

  const handleClose = useCallback(() => {
    onClose();
    reset();
  }, [onClose, reset]);

  const canContinueStep1 = !!provider;
  const canContinueStep2 =
    phone.trim().length > 0 && fullName.trim().length > 0 && nin.trim().length > 0 && dob.trim().length > 0;

  const maskNin = (value: string) => {
    if (value.length < 4) return value;
    return `*******${value.slice(-3)}`;
  };

  const handleCreate = async () => {
    if (!provider || !user?.id) return;
    setSubmitting(true);
    try {
      const response = await farmerApis.createFarmerWallet(
        {
          businessCode: bizCode,
          organizationCode,
          userId: user.id,
          id: provider.code,
          env,
        },
        { walletProviderCode: provider.code, isDefault }
      );
      const { data } = (response as { data?: { accountName?: string; walletAccountNumber?: string } });
      setSuccessDetails(data ?? null);
      setStep(4);
    } catch (error) {
      console.error('Create wallet error:', error);
      toast.error('Failed to create wallet. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const goToWallet = () => {
    handleClose();
    void onSuccess();
    void navigate('/farmer/wallet');
  };

  return (
    <Drawer isOpen={isOpen} onClose={handleClose}>
      <div className="px-6 pb-8">
        {step === 1 && (
          <>
            <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Create Wallet</h2>
            <p className="text-[#686868] text-[13px] mt-1 mb-4">Choose a wallet provider to get started.</p>
            <label className="block text-[#686868] text-[13px] font-medium mb-2">Wallet Provider</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProviderDropdownOpen((open) => !open)}
                className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white"
                aria-haspopup="listbox"
                aria-expanded={providerDropdownOpen}
              >
                <span>{provider ? provider.name : 'Select Wallet Provider'}</span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </button>
              {providerDropdownOpen && (
                <ul
                  className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                  role="listbox"
                >
                  {WALLET_PROVIDERS.map((provider) => (
                    <li
                      key={provider.code}
                      role="option"
                      aria-selected={provider.code === provider.code}
                      onClick={() => {
                        void setProvider(provider);
                        void setProviderDropdownOpen(false);
                      }}
                      className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                    >
                      {provider.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex gap-2 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void setStep(2)}
                disabled={!canContinueStep1}
                className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-[#1e1e1e] text-[18px] font-semibold">
              Create {provider?.name ?? 'Wallet'} Wallet
            </h2>
            <p className="text-[#686868] text-[13px] mt-1 mb-4">
              Enter your details exactly as registered with {provider?.name ?? 'the provider'}.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-[#686868] text-[13px] font-medium mb-2">Registered Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e]"
                  aria-label="Phone number"
                />
              </div>
              <div>
                <label className="block text-[#686868] text-[13px] font-medium mb-2">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As on ID"
                  className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e]"
                  aria-label="Full name"
                />
              </div>
              <div>
                <label className="block text-[#686868] text-[13px] font-medium mb-2">National Identification Number (NIN)</label>
                <input
                  type="text"
                  value={nin}
                  onChange={(e) => setNin(e.target.value)}
                  placeholder="11-digit NIN"
                  className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e]"
                  aria-label="NIN"
                />
              </div>
              <div>
                <label className="block text-[#686868] text-[13px] font-medium mb-2">Date of Birth</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e]"
                  aria-label="Date of birth"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={!canContinueStep2}
                className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-[#1e1e1e] text-[18px] font-semibold flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#059669]" />
              Confirm Wallet Details
            </h2>
            <div className="mt-4 p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#686868]">Provider</span>
                <span className="text-[#1e1e1e] font-medium">{provider?.name}</span>
              </div>
              <div className="flex justify-between text-[13px]">
                <span className="text-[#686868]">Phone Number</span>
                <span className="text-[#1e1e1e] font-medium">{phone}</span>
              </div>
              <div className="flex justify-between text-[13px]">
                <span className="text-[#686868]">Name</span>
                <span className="text-[#1e1e1e] font-medium">{fullName}</span>
              </div>
              <div className="flex justify-between text-[13px]">
                <span className="text-[#686868]">NIN</span>
                <span className="text-[#1e1e1e] font-medium">{maskNin(nin)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="mt-2 flex items-center gap-1 text-[#059669] text-[13px] font-medium"
            >
              <Pencil className="w-4 h-4" />
              Edit details
            </button>
            <p className="text-[#686868] text-[12px] mt-4">
              Verify all details are accurate to avoid delays in wallet activation.
            </p>
            <div className="flex gap-2 mt-6">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreate()}
                disabled={submitting}
                className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
              >
                {submitting ? 'Creating…' : 'Create Wallet'}
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="text-[#1e1e1e] text-[18px] font-semibold flex items-center gap-2">
              <Check className="w-5 h-5 text-[#059669]" />
              Created Successfully
            </h2>
            <p className="text-[#686868] text-[13px] mt-2">
              Your {provider?.name ?? 'wallet'} wallet is now active and ready to use.
            </p>
            {(successDetails?.accountName ?? successDetails?.walletAccountNumber) && (
              <div className="mt-4 p-4 border border-[#e4e4e6] rounded-[12px] space-y-2">
                {successDetails.accountName && (
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Account Name</span>
                    <span className="text-[#1e1e1e] font-medium">{successDetails.accountName}</span>
                  </div>
                )}
                {successDetails.walletAccountNumber && (
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Wallet Account Number</span>
                    <span className="text-[#1e1e1e] font-medium">{successDetails.walletAccountNumber}</span>
                  </div>
                )}
              </div>
            )}
            <div className="mt-6">
              <button
                type="button"
                onClick={goToWallet}
                className="w-full px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium"
              >
                Go to Wallet
              </button>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default CreateWalletModal;
