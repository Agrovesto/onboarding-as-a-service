import { Check, X } from "lucide-react";

import { Button } from "./button";

import { FarmerDetailDto } from "@/services/shared/type";

export default function FarmerValueChainTab({
  valuechain,
}: {
  valuechain: FarmerDetailDto["farmer"];
}) {
  console.log(valuechain);
  return (
    <div>
      {valuechain.valueChainItems?.length > 0 ? (
        <table className="w-full border">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 border">Type</th>
              <th className="p-2 border">Name</th>

              <th className="p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {valuechain.valueChainItems.map((p, i) => (
              <tr key={i}>
                <td className="p-2 border">{p?.typeName}</td>
                <td className="p-2 border">{p?.itemName}</td>

                <td className="p-2 flex gap-2">
                  <Button size="sm" className="bg-green-500 text-white p-1">
                    <Check size={16} />
                  </Button>
                  <Button size="sm" className="bg-red-500 text-white p-1">
                    <X size={16} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No plots recorded.</p>
      )}
    </div>
  );
}
