import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";

import { Auth_Image, Splash_Icon } from "@/assets/images";

const SplashScreen = () => {
  const navigate = useNavigate();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.3,
        delayChildren: 0.2,
      },
    },
  };

  const iconVariants = {
    hidden: { opacity: 0, scale: 0.5 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
      },
    },
  };

  const textVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  const buttonVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };
  const paragraphVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        delay: 1.1,
      },
    },
  };

  return (
    <section className="h-screen">
      <div className="h-[5vh] w-full px-6 flex items-start ">
        <Link to="/" className="w-full flex items-start pt-5 lg:pt-4">
          <img
            src={Auth_Image}
            alt="splash"
            className=" h-full w-[120px]"
          />
        </Link>
      </div>
      <div className="flex flex-col items-center justify-center h-[95vh] px-6 lg:px-0">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="lg:w-[470px] w-full h-[243px] flex flex-col items-center justify-center gap-[32px]"
        >
          <motion.img
            src={Splash_Icon}
            alt="splash"
            className="w-10 h-10"
            variants={iconVariants}
          />
          <motion.div
            className="flex flex-col gap-[9px] text-center"
            variants={textVariants}
          >
            <h1 className="text-[32px] font-medium text-[#1E1E1E]">
              Welcome to NomaOS
            </h1>
            <p className="text-[16px] font-normal text-[#686868]">
              NomaOS connects farmers to agents, cooperatives and opportunities
              that help grow productivity , income, and impact.
            </p>
          </motion.div>

          <motion.div className="flex flex-col lg:flex-row gap-[16px] w-full" variants={buttonVariants}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={() => navigate("/login")}
              className="text-[14px] font-medium lg:w-[227px] w-full h-[50px] bg-[#059669]  text-white rounded-[16px] border border-white px-4 py-3 shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]  hover:bg-[#047857] disabled:opacity-50 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Sign in
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={() => navigate("/signup")}
              className="text-[14px] font-medium lg:w-[227px] w-full h-[50px] border border-[#E5E5E5] text-[#686868] rounded-[16px] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]"
            >
              Create account
            </motion.button>
          </motion.div>
        </motion.div>

        <motion.div variants={paragraphVariants} initial="hidden" animate="visible" className="rounded-full bg-[#f8f8f8] p-2 w-[352px]  border border-[#E5E5E5] mt-[100px]">
          <p
            className="text-[12px] font-normal text-[#686868] text-center"
          >
            New to NomaOS? Join as a Farmer or Cooperative
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default SplashScreen;
