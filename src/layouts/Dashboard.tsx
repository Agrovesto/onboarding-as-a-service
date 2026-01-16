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
    <div className="lg:flex h-screen w-screen ">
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

      <div className="w-full lg:w-[82vw] h-full flex-1 ">
        <Header onMenu={() => setSideNavVisible(true)} />

        <div className=" w-full  overflow-x-hidden h-[80%] bg-[#f4f4f4] ">
          <div className=" pb-0 md:pb-80  px-4 lg:px-0 lg:pb-0 ">

            {props.children}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
