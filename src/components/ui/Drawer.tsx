import { Dialog, Transition } from '@headlessui/react';
import { X } from 'lucide-react';
import { Fragment, ReactNode } from 'react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
  floatingCloseBtn?: boolean;

}

const Drawer = ({ isOpen, onClose, children, maxWidth = 'max-w-[539px]', floatingCloseBtn = false }: DrawerProps) => {
  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="transition-opacity ease-linear duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity ease-linear duration-300"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-40" />
        </Transition.Child>

        {/* Drawer Panel */}
        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-300"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-300"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className={`pointer-events-auto w-screen ${maxWidth}`}>
                  <div className="flex h-full flex-col overflow-y-scroll bg-white shadow-xl rounded-l-[18px]">
                    {floatingCloseBtn ? 
                    (
                      <button
                        onClick={onClose}
                        className="text-[#686868] hover:text-[#1e1e1e] transition-colors absolute top-4 right-6 z-50 bg-white rounded-full p-1"
                      >
                        <X className="h-6 w-6" />
                      </button>
                    ) :
                    (
                      <div className="flex items-center justify-end px-6 py-4 ">
                       
                        <button
                          onClick={onClose}
                          className="text-[#686868] hover:text-[#1e1e1e] transition-colors"
                        >
                          <X className="h-6 w-6" />
                        </button>
                      </div>
                    )}
                    <div className="flex-1 bg-white ">{children}</div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default Drawer;
