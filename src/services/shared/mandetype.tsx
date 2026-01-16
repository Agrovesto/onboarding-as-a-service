// src/types/activity.ts
export interface ActivityType {
  id: string; // or number (match your backend)
  name: string;
  description?: string | null;
  belongToBusinessCode: string;
  organizationCode: string;
}

export interface SubActivity {
  id: string;
  name: string;
  activityTypeId: string;
}

export interface FieldDefinition {
  id: number;
  subActivityId: number;
  label: string;
  key: string;
  fieldType: "text" | "number" | "date" | "select" | "checkbox" | "textarea";
  isRequired: boolean;
  options?: string[]; // <-- simple array of strings
  businessCode?: string;
  organizationCode?: string;
}

export interface Farmer {
  id: string;
  name: string;
}

export interface FieldValueDto {
  fieldDefinitionId: string;
  value: string;
}

export interface CreateLogDto {
  farmerId: string;
  subActivityId: string;
  values: FieldValueDto[];
}

export interface ActivityLogDto {
  activityDate: string;
  id: number;
  farmerUserId: string;
  subActivityId: number;
  activityTypeId: number;
  attachmentUrl?: string;
  farmPlotId: number;
  notes: string;
  dateLogged: string;
  fieldData: Record<string, any>;
  farmer?: Farmer; // if your backend embeds it
}
