import { Store } from "@/states/store";
const token = Store.getState().auths.token;
export const getLoginJsonHeaders = (IsBusiness: boolean) => {

  return {
    "Content-Type": "application/json",
    Domain: IsBusiness ? "IsBusiness" : "IsAgrovesto",
  };
};

export const getJsonHeaders = () => {

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};