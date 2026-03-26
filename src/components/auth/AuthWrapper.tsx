import React from 'react';
import { Link } from 'react-router-dom';

import { Auth_background, Auth_Image } from '@/assets/images';

interface AuthWrapperProps {
  children: React.ReactNode;
  businessLogo?: string;
  businessName?: string;
}

const AuthWrapper: React.FC<AuthWrapperProps> = ({
  children,
  // businessLogo,
  //businessName,
}) => {

  return (
    <div className="flex h-screen">
      <div className="w-full lg:w-1/2 flex flex-col p-8 relative">
        <Link to="/" className="w-full flex items-start ">
          <img
            src={Auth_Image}
            alt="splash"
            className=" h-full w-[120px]"
          />
        </Link>
        {/* <div className="w-full lg:w-1/2 flex">
          {businessLogo && (
            <img
              src={businessLogo}
              alt="business logo"
              className="absolute top-4 left-4 w-24 rounded-full"
            />
          )}
        </div> */}
        {/* {businessName && (
          <h1 className="absolute top-4 right-4 text-lg font-bold">
            {businessName}
          </h1>
        )} */}
        <div className="flex flex-col items-center justify-center h-full">
          {children}
        </div>
      </div>
      <div className="w-1/2 relative hidden md:block">
        <img
          src={Auth_background}
          alt="login"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export default AuthWrapper;
