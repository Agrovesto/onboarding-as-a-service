import { FarmerDetailDto } from "@/services/shared/type";

export default function FarmerInfoTab({ data }: { data: FarmerDetailDto }) {
  return (
    <div className="space-y-4">
      {data.farmerImage?.imageKey && (
        <img
          src={data.farmerImage?.imageKey}
          alt="Farmer"
          className="w-32 h-32 rounded-full object-cover"
        />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <p>
          <strong>Full Name:</strong> {data.farmer?.name}
        </p>
        <p>
          <strong>NIN:</strong> {data.farmer?.nin}
        </p>
        <p>
          <strong>Phone Number:</strong> {data.farmer?.phoneNumber}
        </p>
        <p>
          <strong>Gender:</strong> {data.farmer?.gender}
        </p>
        <p>
          <strong>DOB:</strong> {data.farmer?.dateOfBirth}
        </p>
        <p>
          <strong>Location:</strong> {data.farmer?.state}-{data.farmer?.lga}-
          {data.farmer?.ward}-{data.farmer?.location}
        </p>
        <p>
          <strong>Education:</strong> {data.farmer?.highestLevelOfEducation}
        </p>
        <p>
          <strong>Year In Business:</strong> {data.farmer?.yearsInAgric}
        </p>
        <p>
          <strong>Value Chain:</strong> {data.farmer?.farmerCategory}
        </p>

        <p>
          <strong>Onboarded:</strong>{" "}
          {new Date(data.farmer?.onBoardedOn).toLocaleDateString()}
        </p>
        <p>
          <strong>Cooperative:</strong> {data.cooperatives[0]?.name}{" "}
        </p>
        {data.agents && (
          <>
            <p>
              <strong>Agent:</strong> {data.agents[0]?.name}
            </p>
            <p>
              <strong>Agent Phone:</strong> {data.agents[0]?.phoneNumber}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
