export type AddressType = "Home" | "Work" | "Other";

export interface Address {
  id: string;
  type: AddressType;
  name: string;
  line: string;
  area: string;
  phone: string;
  def: boolean;
}

export interface AddressFormValues {
  type: AddressType;
  name: string;
  line: string;
  area: string;
  phone: string;
}
