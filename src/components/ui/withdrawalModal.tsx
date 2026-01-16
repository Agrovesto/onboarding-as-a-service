import { useEffect, useState } from "react";
import { PlusCircle, Eye, ChevronDown, Search } from "lucide-react";
import { Bank, BankResponse } from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { API } from "@/config";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

type WithdrawModalProps = {
    availableBalance: number;
};

export default function WithdrawModal({ availableBalance }: WithdrawModalProps) {

    const businessCode = useSelector(selectBusinessCode);
    const [showModal, setShowModal] = useState(false);
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [formData, setFormData] = useState({
        destinationBank: "",
        destinationAccountNumber: "",
        destinationAccountName: "",
        amount: 0,
        narration: "",
    });
    const [isVerifying, setIsVerifying] = useState(false);

    const [isLoading, setIsLoading] = useState(false);
    const [banks, setBanks] = useState<Bank[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
    const [pin, setPin] = useState(["", "", "", ""]);
  
    const getBanks = async () => {
        try {
            const response: BankResponse = await sharedApis.getBanks();
            setBanks(response.data);
        } catch (error) {
            console.error("Error fetching banks:", error);
        }
    };
    useEffect(() => {
        getBanks();
    }, []);
    const nameEnquiry = async (params: {
        env: string;
        accountNumber: string;
        bankCode: string;
    }) => {
        const response = await API.get<ApiResponse<any>>(
            `api/lov/resolve-user-account/${params.accountNumber}/${params.bankCode}?env=${params.env}`
        );
        return response.data;
    };
    useEffect(() => {
        const { destinationAccountNumber, destinationBank } = formData;

        if (destinationAccountNumber.length === 10 && destinationBank) {
            setIsVerifying(true);
            nameEnquiry({
                env: import.meta.env.VITE_ENV,
                accountNumber: destinationAccountNumber,
                bankCode: destinationBank,
            })
                .then((data) => {
                    console.log('data', data.data);
                    if (data?.data.data.accountName) {
                        setFormData((prev) => ({
                            ...prev,
                            destinationAccountName: data?.data.data.accountName,
                        }));
                    } else {
                        setFormData((prev) => ({
                            ...prev,
                            destinationAccountName: "",
                        }));
                    }
                })
                .catch(() => {
                    setFormData((prev) => ({
                        ...prev,
                        destinationAccountName: "",
                    }));
                })
                .finally(() => {
                    setIsVerifying(false);
                });
        } else {
            setFormData((prev) => ({
                ...prev,
                destinationAccountName: "",
            }));
        }
    }, [formData.destinationAccountNumber, formData.destinationBank]);

    const filteredBanks = banks?.length
        ? banks.filter((bank: Bank) =>
            bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())
        )
        : [];
    const formatCurrency = (value: number) =>
        new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2,
        }).format(value);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleNext = () => {
        const { destinationBank, destinationAccountNumber, amount, destinationAccountName } = formData;
     
        if(!destinationAccountName){
            toast.error("Could not verify destination account! Please again later");
            return;
        }
        if (!destinationBank || !destinationAccountNumber || !amount || !destinationAccountName) {
            toast.error("Please fill in all required fields and ensure account has been verified.");
            return;
        }

        setStep(2);
    };

    // const handlePay = () => {
    //    // setStep(3);
    // };

    const handleClose = () => {
        setShowModal(false);
        setStep(1);
        setFormData({ destinationBank: "", destinationAccountNumber: "", destinationAccountName: "", amount: 0, narration: "" });
        setPin(["", "", "", ""]);
    };


    const handleSubmitPin = async (e: React.MouseEvent<HTMLButtonElement>) => {
        // const pinValue = pin.join("");
        // if (pinValue.length !== 4) {
        //     toast.error("Enter a 4-digit PIN");
        //     return;
        // }

        const payload = {
            ...formData,
            //pin: pinValue,
        };


        // TODO: replace with actual API call
        const params = {
            businessCode: businessCode,
            env: import.meta.env.VITE_ENV,
        };
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await sharedApis.payout(params, payload);

            toast.success(response?.message);

            handleClose();
            window.location.reload();
        } catch (error: any) {
            toast.error(error.response.data?.message || "Unable to process withdrawal:");
        } finally {
            setIsLoading(false);
        }// Close modal after transaction
    };


    return (
        <div>
            <button
                className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
                onClick={() => setShowModal(true)}
            >
                <PlusCircle size={16} /> Withdraw
            </button>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                    <div className="bg-white w-full max-w-md rounded-xl shadow-lg p-6 relative">
                        <div
                            className="absolute top-4 right-6 text-gray-500 hover:text-black cursor-pointer text-xl"
                            onClick={handleClose}
                        >
                            ×
                        </div>

                        {step === 1 && (
                            <>
                                {/* Step 1: Form */}
                                <div className="bg-green-600 text-white rounded-lg p-4 mb-6">
                                    <h2 className="text-2xl font-bold">Withdraw From Wallet</h2>
                                    <div className="mt-2 flex items-center gap-4">
                                        <div className="text-lg">Total Balance</div>
                                        <Eye size={16} />
                                    </div>
                                    <div className="text-3xl font-bold mt-1">
                                        {formatCurrency(availableBalance)}{" "}
                                        <span className="text-sm text-white ml-2">↑ 15.09%</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">

                                    <div className="flex flex-col gap-2">
                                        <label
                                            htmlFor="destinationBank"
                                            className="block text-sm font-medium text-primary50 mb-1"
                                        >
                                            Select bank
                                        </label>
                                        <div
                                            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        >
                                            <input
                                                type="text"
                                                id="destinationBank"
                                                value={selectedBank ? selectedBank?.bankname : ""}
                                                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${searchTerm ? "text-gray-800" : "text-gray-500"
                                                    }`}
                                                placeholder="Search or select bank"
                                                readOnly
                                            />
                                            <ChevronDown className="text-gray-400" />
                                        </div>
                                        {isDropdownOpen && (
                                            <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                                                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                                                    <div className="relative">
                                                        <input
                                                            type="text"
                                                            value={searchTerm}
                                                            onChange={(e) =>
                                                                setSearchTerm(e.target.value)
                                                            }
                                                            className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                                                            placeholder="Search banks..."
                                                        />
                                                        <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                                    </div>
                                                </div>
                                                {filteredBanks.map((bank: Bank) => (
                                                    <div
                                                        key={bank.bankcode}
                                                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                                        onClick={() => {
                                                            setSelectedBank(bank);
                                                            setFormData((prev) => ({
                                                                ...prev,
                                                                destinationBank: bank.bankcode, // Use bank code
                                                            }));
                                                            setIsDropdownOpen(false);
                                                            setSearchTerm("");
                                                        }}

                                                    >
                                                        {bank.bankname}
                                                    </div>
                                                ))}
                                                {filteredBanks.length === 0 && (
                                                    <div className="px-4 py-2 text-gray-500">
                                                        No banks found
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>



                                    {/* Account Number Input */}
                                    <div className="flex flex-col gap-2">
                                        <label htmlFor="destinationAccountNumber" className="text-sm font-medium">Account Number</label>
                                        <input
                                            type="text"
                                            id="destinationAccountNumber"
                                            name="destinationAccountNumber"
                                            maxLength={10}
                                            className="w-full p-2 border border-gray-300 rounded-md"
                                            value={formData.destinationAccountNumber}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    destinationAccountNumber: e.target.value,
                                                }))
                                            }
                                        />
                                    </div>

                                    {/* Spinner or Account Name */}
                                    {isVerifying && (
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-sm text-gray-600">Verifying account...</span>
                                            <svg
                                                className="animate-spin h-5 w-5 text-gray-500"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                ></circle>
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8v8H4z"
                                                ></path>
                                            </svg>
                                        </div>
                                    )}

                                    {/* Show Account Name after verification */}
                                    {formData.destinationAccountName && !isVerifying && (
                                        <div className="flex flex-col gap-2 mt-2">
                                            <label htmlFor="destinationAccountName" className="text-sm font-medium">Account Name</label>
                                            <input
                                                type="text"
                                                id="destinationAccountName"
                                                className="w-full p-2 border border-gray-300 rounded-md bg-gray-100"
                                                value={formData.destinationAccountName}
                                                readOnly
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="block font-medium mb-1">Amount</label>
                                        <input
                                            type="number"
                                            name="amount"
                                            placeholder="Enter amount"
                                            value={formData.amount}
                                            onChange={handleChange}
                                            className="w-full border rounded-lg px-4 py-2 shadow-md"
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-medium mb-1">Narration</label>
                                        <input
                                            type="text"
                                            name="narration"
                                            placeholder="Enter narration"
                                            value={formData.narration}
                                            onChange={handleChange}
                                            className="w-full border rounded-lg px-4 py-2 shadow-md"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-center mt-6">
                                    <button
                                        className="px-6 py-2 bg-lime-400 text-white font-semibold rounded-lg hover:bg-lime-500"
                                        onClick={handleNext}
                                    >
                                        Next
                                    </button>
                                </div>
                            </>
                        )}

                        {step === 2 && (
                            <>
                                {/* Step 2: Confirmation */}
                                <div className="text-center text-3xl font-bold text-green-900 mb-6">
                                    {formatCurrency(Number(formData.amount))}
                                </div>

                                <div className="grid grid-cols-2 gap-y-4 text-sm font-medium">


                                    <span className="text-green-700">Account Name:</span>
                                    <span>{formData.destinationAccountName}</span>

                                    <span className="text-green-700">Amount:</span>
                                    <span>{formatCurrency(Number(formData.amount))}</span>
                                    {/* 
                                    <span className="text-green-700">Transaction Fee:</span>
                                    <span>{formatCurrency(transactionFee)}</span> */}
                                </div>

                                <div className="flex justify-center mt-6">
                                    <button
                                        className="px-6 py-2 bg-lime-400 text-white font-semibold rounded-lg hover:bg-lime-500"
                                        onClick={handleSubmitPin}
                                    >
                                        Pay
                                    </button>
                                </div>
                            </>
                        )}

                        {step === 3 && (
                            <>
                                {/* Step 3: Enter PIN with Keypad */}
                                <h2 className="text-xl font-semibold text-center mb-4">Enter Password</h2>

                                {/* PIN Boxes */}
                                <div className="flex justify-center gap-4 mb-6">
                                    {pin.map((digit, index) => (
                                        <div
                                            key={index}
                                            className="w-12 h-12 border border-gray-300 rounded-lg shadow-sm text-2xl text-center flex items-center justify-center bg-white"
                                        >
                                            {digit ? "•" : ""}
                                        </div>
                                    ))}
                                </div>

                                {/* Keypad */}
                                <div className="grid grid-cols-3 gap-4 w-56 mx-auto mb-6">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                        <button
                                            key={num}
                                            onClick={() => {
                                                const nextIndex = pin.findIndex((d) => d === "");
                                                if (nextIndex !== -1) {
                                                    const newPin = [...pin];
                                                    newPin[nextIndex] = num.toString();
                                                    setPin(newPin);
                                                }
                                            }}
                                            className="text-2xl font-semibold py-2 border rounded-md bg-white shadow hover:bg-gray-100"
                                        >
                                            {num}
                                        </button>
                                    ))}
                                </div>

                                {/* Pay Button */}
                                <div className="flex justify-center">
                                    <button
                                        onClick={handleSubmitPin}
                                        className="bg-lime-400 text-white px-8 py-2 rounded-lg font-medium hover:bg-lime-500"
                                    >
                                        Pay
                                    </button>
                                    {isLoading && (
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-sm text-gray-600">Processing request...</span>
                                            <svg
                                                className="animate-spin h-5 w-5 text-gray-500"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                ></circle>
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8v8H4z"
                                                ></path>
                                            </svg>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                    </div>
                </div>
            )}
        </div>
    );
}
