import { MenuIcon } from "lucide-react";
//import { useAppSelector } from "@/hooks";
//import { selectRoles } from "@/states/slices/authReducer";
interface HeaderProps {
  onMenu: () => void;
}

const Header = (props: HeaderProps) => {
  const now = new Date();
  const daysOfWeek = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dayOfWeek = daysOfWeek[now.getDay()];
  const month = months[now.getMonth()];
  const dayOfMonth = now.getDate();
  const year = now.getFullYear();

  const formattedDate = `${dayOfWeek} ${month} ${dayOfMonth}, ${year}`;

  //get Business Name if role is business
  //const role = useAppSelector(selectRoles);
 // const businessName = useAppSelector((state) => state.business.businessName);
  return (
    <div className="h-[10vh] flex items-center justify-between px-4 border-b border-gray-200">
      <div className="lg:flex lg:flex-1 lg:flex-col items-start gap-x-5 mr-3 hidden">
        <span className="font-bold text-[28px] leading-[26.4px] flex gap-x-2 flex-col">
          Welcome,
          {/* {role[0] === "Business" ? businessName : role[0]} */}
          <span className="text-[#9A9A9A] text-[15px] leading-[19.8px] font-normal">
            {formattedDate}
          </span>
        </span>
      </div>
      <div className="flex items-center lg:hidden">
        <button onClick={props.onMenu}>
          <MenuIcon />
        </button>
      </div>
    </div>
  );
};
export default Header;
