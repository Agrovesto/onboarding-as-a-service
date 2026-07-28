import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { RootState } from "../store";

interface BusinessState {
  businessCode: string | null;
  businessName: string | null;
  businessLogo: string | null;
  businessWebsite: string | null;
  signage: string | null;
}

const initialState: BusinessState = {
  businessCode: null,
  businessName: null,
  businessLogo: null,
  businessWebsite: null,
  signage: null,
};

export const businessSlice = createSlice({
  name: "business",
  initialState, 
  reducers: {
    setBusinessCode: (state, action: PayloadAction<string | null>) => {
      state.businessCode = action.payload;
    },

    setBusinessName: (state, action: PayloadAction<string | null>) => {
      state.businessName = action.payload;
    },
    setBusinessLogo: (state, action: PayloadAction<string | null>) => {
      state.businessLogo = action.payload;
    },
    setBusinessWebsite: (state, action: PayloadAction<string | null>) => {
      state.businessWebsite = action.payload;
    },
    setSignage: (state, action: PayloadAction<string | null>) => {
      state.signage = action.payload;
    },
  },
});
export const { setBusinessCode, setBusinessName, setBusinessLogo, setBusinessWebsite, setSignage } = businessSlice.actions;

export const selectBusinessCode = (state: RootState) => state.business.businessCode;
export const selectBusinessName = (state: RootState) => state.business.businessName;
export const selectBusinessLogo = (state: RootState) => state.business.businessLogo;
export const selectBusinessWebsite = (state: RootState) => state.business.businessWebsite;
export const selectSignage = (state: RootState) => state.business.signage;

export const businessReducer = businessSlice.reducer;
