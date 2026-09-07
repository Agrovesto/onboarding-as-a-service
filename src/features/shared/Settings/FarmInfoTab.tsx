import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

const LAND_SIZE_UNITS = ['Hectares', 'Acres', 'Plots', 'Square Meters'];
const LOCATION_VISIBILITY_OPTIONS = [
    'Show farm location to assigned agents',
    'Hide farm location from assigned agents',
    'Only show state and LGA',
];

export const FarmInfoTab = () => {
    const [landUnit, setLandUnit] = useState('Hectares');
    const [locationVisibility, setLocationVisibility] = useState(
        'Show farm location to assigned agents'
    );

    const [openSelect, setOpenSelect] = useState<'unit' | 'visibility' | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSave = async () => {
        setIsSubmitting(true);
        try {
            // TODO: Integrate with actual farm information preferences API when available
            // Example:
            // await farmerApis.updatePreferences({ landUnit, locationVisibility });

            console.log('TODO: Submit Farm Preferences', { landUnit, locationVisibility });
            toast.success('Farm preferences saved successfully');
        } catch (error) {
            toast.error('Failed to save preferences.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-[#e8e8ec] bg-[#f8f8f8] px-6 py-3.5">
                <p className="text-[13px] font-medium leading-[1.2] text-[#989898]">
                Farm & Location Preferences
                </p>
            </div>

            <div className="flex flex-col gap-6 p-6">
                <p className="text-[13px] leading-[1.2] text-[#686868]">
                    Control how your farm data is collected and displayed
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Default Land Size Unit */}
                    <div>
                        <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                        Default Land Size Unit
                        </label>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                setOpenSelect((prev) => (prev === 'unit' ? null : 'unit'))
                                }
                                className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                            >
                                <span>{landUnit}</span>
                                <ChevronDown
                                className={`h-4 w-4 text-[#686868] transition-transform ${
                                    openSelect === 'unit' ? 'rotate-180' : ''
                                }`}
                                />
                            </button>

                            {openSelect === 'unit' && (
                                <>
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => setOpenSelect(null)}
                                    />
                                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
                                        {LAND_SIZE_UNITS.map((unit) => (
                                        <button
                                            key={unit}
                                            type="button"
                                            onClick={() => {
                                            setLandUnit(unit);
                                            setOpenSelect(null);
                                            }}
                                            className="w-full px-4 py-2.5 text-left text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]"
                                        >
                                            {unit}
                                        </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Location Visibility */}
                    <div>
                        <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                        Location Visibility
                        </label>
                        <div className="relative">
                        <button
                            type="button"
                            onClick={() =>
                            setOpenSelect((prev) => (prev === 'visibility' ? null : 'visibility'))
                            }
                            className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left text-[13px] text-[#1e1e1e] focus:border-[#059669] focus:outline-none"
                        >
                            <span>{locationVisibility}</span>
                            <ChevronDown
                            className={`h-4 w-4 text-[#686868] transition-transform ${
                                openSelect === 'visibility' ? 'rotate-180' : ''
                            }`}
                            />
                        </button>

                        {openSelect === 'visibility' && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setOpenSelect(null)}
                                />
                                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
                                    {LOCATION_VISIBILITY_OPTIONS.map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        onClick={() => {
                                        setLocationVisibility(option);
                                        setOpenSelect(null);
                                        }}
                                        className="w-full px-4 py-2.5 text-left text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]"
                                    >
                                        {option}
                                    </button>
                                    ))}
                                </div>
                            </>
                        )}
                        </div>
                    </div>
                </div>

                <div>
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={isSubmitting}
                        className="rounded-[16px] border border-[#e4e4e6] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58)] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSubmitting ? 'Saving...' : 'Save preferences'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FarmInfoTab;