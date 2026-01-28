/* eslint-disable react/react-in-jsx-scope */
 
import { JSX, useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar/Sidebar";
import Header from "@/components/Sidebar/Header";
import { useMediaQuery } from "@/hooks/useMediaQuery";

interface LayoutProps {
  children: JSX.Element;
}

const DashboardLayout = (props: LayoutProps) => {
  const isMobileView = useMediaQuery("(max-width: 640px)");
  const isTabletView = useMediaQuery("(max-width: 840px)");
  const [isSideNavVisible, setSideNavVisible] = useState(true);
  // const [setOpen] = useState(false);

  useEffect(() => {
    if (isMobileView) {
      setSideNavVisible(false);
    } else {
      setSideNavVisible(true);
    }
  }, [isMobileView]);

  return (
    <div className="lg:flex h-[100vh]  bg-[#F1F1F3]">
      {isMobileView || isTabletView ? (
        <div
          className={`fixed top-0 left-0 bottom-0 w-full bg-gray-800/60 z-20 ${isSideNavVisible ? "" : "hidden"
            }`}
          onClick={() => setSideNavVisible(false)}
        />
      ) : null}

      <Sidebar
        {...{
          open: isSideNavVisible,
          onClose: () => setSideNavVisible(false),
          setOpen: (open: boolean) => setSideNavVisible(open),
        }}
      />

      <div className="w-full lg:flex-1 h-[calc(100vh-40px)] overflow-hidden bg-white m-5 border border-[#E4E4E6] rounded-[16px]">
        <Header onMenu={() => setSideNavVisible(true)} />

        <div className="w-full  overflow-y-auto h-[calc(100vh-100px)]">
          <div className="p-4 lg:p-8">
            {props.children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
