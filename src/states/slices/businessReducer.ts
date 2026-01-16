import { createSlice } from "@reduxjs/toolkit";
import { RootState } from "../store";
export const businessSlice = createSlice({
  name: "business",
  initialState: {
    businessCode: null,
    businessName: null,
    businessLogo: null,
    businessWebsite: null,

    signage: null
  },
  reducers: {
    setBusinessCode: (state, action) => {   
      state.businessCode = action.payload;
    },
    setBusinessName: (state, action) => {
      state.businessName = action.payload;
    },
    setBusinessLogo: (state, action) => {
      state.businessLogo = action.payload;
    },
    setBusinessWebsite: (state, action) => {
      state.businessWebsite = action.payload;
    },
    setSignage: (state, action) => {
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
