import { Pencil } from 'lucide-react';
import type { ReactNode } from 'react';

export interface StepReviewProps {
  isWarehouseVariant: boolean;
  requireOwnership: boolean;
  locationName: string;
  locationTypeLabel: string;
  ownerShip: string;
  moduleLabelsJoined: string;
  stateLabel: string;
  lgaLabel: string;
  wardLabel: string;
  addressLine: string;
  latitude: number;
  longitude: number;
  storageLabelsJoined: string;
  capacityLabel: string;
  locationStatus: string;
  hasTemperatureControl: boolean;
  temperatureTypeLabel: string;
  dateOfCommissioning: string;
  onEditStep: (step: 1 | 2 | 3 | 4 | 5) => void;
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4 text-[14px]">
    <span className="text-[#686868]">{label}</span>
    <span className="max-w-[55%] text-right font-medium text-[#1e1e1e]">{value}</span>
  </div>
);

const Section = ({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) => (
  <div className="border-b border-[#efeff3] py-4 last:border-0">
    <div className="mb-3 flex items-center justify-between">
      <h4 className="text-[15px] font-semibold text-[#1e1e1e]">{title}</h4>
      <button type="button" onClick={onEdit} className="text-[#059669]" aria-label={`Edit ${title}`}>
        <Pencil className="h-4 w-4" />
      </button>
    </div>
    <div className="space-y-2">{children}</div>
  </div>
);

const StepReview = ({
  isWarehouseVariant,
  requireOwnership,
  locationName,
  locationTypeLabel,
  ownerShip,
  moduleLabelsJoined,
  stateLabel,
  lgaLabel,
  wardLabel,
  addressLine,
  latitude,
  longitude,
  storageLabelsJoined,
  capacityLabel,
  locationStatus,
  hasTemperatureControl,
  temperatureTypeLabel,
  dateOfCommissioning,
  onEditStep,
}: StepReviewProps) => {
  return (
    <div className="space-y-2">
      <div className="mb-2">
        <h3 className="text-[18px] font-semibold text-[#1e1e1e]">Review & Confirmation</h3>
        <p className="mt-1 text-[13px] text-[#686868]">
          {isWarehouseVariant
            ? 'Please review the warehouse information carefully before saving.'
            : 'Please review the location information carefully before saving.'}
        </p>
      </div>

      <Section title={isWarehouseVariant ? 'Warehouse Information' : 'Location information'} onEdit={() => onEditStep(1)}>
        <Row label="Name" value={locationName || '—'} />
        <Row label="Type" value={locationTypeLabel || '—'} />
        {requireOwnership ? <Row label="Ownership Type" value={ownerShip || '—'} /> : null}
      </Section>

      <Section title="Module Access Configuration" onEdit={() => onEditStep(2)}>
        <Row label="Modules" value={moduleLabelsJoined || '—'} />
      </Section>

      <Section title="Location" onEdit={() => onEditStep(3)}>
        <Row label="State" value={stateLabel || '—'} />
        <Row label="LGA" value={lgaLabel || '—'} />
        <Row label="Ward" value={wardLabel || '—'} />
        <Row label="Full Address" value={addressLine || '—'} />
        <Row label="Latitude" value={String(latitude)} />
        <Row label="Longitude" value={String(longitude)} />
      </Section>

      <Section title="Storage Category" onEdit={() => onEditStep(4)}>
        <Row label="Categories" value={storageLabelsJoined || '—'} />
      </Section>

      <Section title="Capacity & Operational" onEdit={() => onEditStep(5)}>
        <Row label="Warehouse status" value={locationStatus || '—'} />
        <Row label="Capacity" value={capacityLabel || '—'} />
        <Row label="Temperature control" value={hasTemperatureControl ? 'Yes' : 'No'} />
        <Row label="Temperature type" value={hasTemperatureControl ? temperatureTypeLabel || '—' : '—'} />
        <Row label="Date of commissioning" value={dateOfCommissioning || '—'} />
      </Section>
    </div>
  );
};

export default StepReview;
