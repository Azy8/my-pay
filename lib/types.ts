export type TxType = "exp" | "inc";
export type PayMethod = "cash" | "transfer";

export interface Profile {
  id: string;
  display_name: string;
  phone: string;
  accent: string;
  monthly_budget: number;
  budget_alert: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: TxType;
  sort: number;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category_id: string | null;
  occurred_at: string;
  pay_method: PayMethod;
  note: string;
  categories?: { name: string } | null;
}

export const TX_SELECT =
  "id,type,amount,category_id,occurred_at,pay_method,note,categories(name)";
