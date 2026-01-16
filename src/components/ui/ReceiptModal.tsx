// import React, { useRef } from "react";
// import { Dialog } from "@headlessui/react";
// import { useReactToPrint } from "react-to-print";
// import Receipt from "./Receipt";

// export default function ReceiptModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
//     const componentRef = useRef<HTMLDivElement>(null);

//     const handlePrint = useReactToPrint({
//       content: () => componentRef.current as HTMLDivElement,
//     });

//   return (
//     <div>
//     {isOpen && (
//       <div className="modal">
//         <div className="modal-content">
//           <Receipt ref={componentRef} />
//           <button onClick={handlePrint}>Print</button>
//           <button onClick={onClose}>Close</button>
//         </div>
//       </div>
//     )}
//   </div>
//   );
// }
