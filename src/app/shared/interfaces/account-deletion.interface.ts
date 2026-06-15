export interface AccountDeletionReason {
  id: number;
  code: string;
  label: string;
  sort_order: number;
}

export interface DeleteAccountRequest {
  reasonId: number;
  comment?: string;
}

export interface DeleteAccountResponse {
  deleted: boolean;
  subscription?: {
    source: string;
    operator: string | null;
    hadActive: boolean;
    cancelStatus: string;
    cancelError: string | null;
  };
}
