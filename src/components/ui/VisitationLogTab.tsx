import { FarmerDetailDto } from "@/services/shared/type";

export default function VisitationLogTab({ visits }: { visits: FarmerDetailDto["visitations"] }) {
  return (
    <div>
      {visits.length > 0 ? (
        <ul className="space-y-3">
          {visits.map((v, i) => (
            <li key={i} className="border p-2 rounded bg-gray-50">
              <p><strong>Date:</strong> {new Date(v?.createdOn).toLocaleDateString()}</p>
              <p><strong>Visited By:</strong> {v?.officerName}</p>
              <p><strong>Notes:</strong> {v?.description}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p>No visitations yet.</p>
      )}
    </div>
  );
}
