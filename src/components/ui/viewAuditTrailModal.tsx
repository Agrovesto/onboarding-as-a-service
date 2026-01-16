import React, { Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import moment from "moment";

export type AuditEntry = {
  action: string;
  performedByName: string;
  performedOn: string;
  remarks?: string;
  performedByUserId: string;
};

interface ViewAuditTrailModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditTrail: AuditEntry[];
  farmName?: string;
}

const ViewAuditTrailModal: React.FC<ViewAuditTrailModalProps> = ({
  isOpen,
  onClose,
  auditTrail,
  farmName,
}) => {
  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-lg transform overflow-hidden rounded-xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <Dialog.Title
                  as="h3"
                  className="text-lg font-medium leading-6 text-gray-900"
                >
                  Audit Trail for {farmName} Farm
                </Dialog.Title>

                <div className="mt-4 max-h-96 overflow-y-auto space-y-3">
                  {auditTrail.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No audit history found.
                    </p>
                  ) : (
                    auditTrail.map((entry, idx) => (
                      <div
                        key={idx}
                        className="text-sm border-b pb-2 text-gray-700"
                      >
                        <div>
                          <strong>Action:</strong> {entry.action}
                        </div>
                        <div>
                          <strong>User:</strong> {entry.performedByName}
                        </div>
                        <div>
                          <strong>Time:</strong>{" "}
                          {moment(entry.performedOn).format(
                            "DD/MM/YYYY | hh:mm A"
                          )}
                        </div>
                        {entry.remarks && (
                          <div>
                            <strong>Reason:</strong> {entry.remarks}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-6 text-right">
                  <button
                    onClick={onClose}
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-100"
                  >
                    Close
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default ViewAuditTrailModal;
