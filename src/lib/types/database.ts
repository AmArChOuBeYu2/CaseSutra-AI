export type FirmRole = "partner" | "associate" | "paralegal" | "admin";

export type CaseType =
  | "civil"
  | "criminal"
  | "writ"
  | "commercial"
  | "arbitration"
  | "family"
  | "insolvency"
  | "tax"
  | "labour"
  | "other";

export type CaseStatus =
  | "active"
  | "pending_filing"
  | "stayed"
  | "disposed"
  | "archived";

export type CaseStage =
  | "filing"
  | "notice"
  | "pleadings"
  | "issues_framing"
  | "evidence"
  | "arguments"
  | "reserved_for_orders"
  | "compliance"
  | "appeal"
  | "closed";

export type CaseMemberRole =
  | "lead_counsel"
  | "counsel"
  | "paralegal"
  | "observer";

export type ExtractionStatus =
  | "pending"
  | "extracted"
  | "partial_ocr_required"
  | "requires_ocr"
  | "failed";

export type DocumentCategory =
  | "unclassified"
  | "petition_plaint"
  | "written_statement"
  | "counter_affidavit"
  | "rejoinder"
  | "court_order"
  | "annexure_exhibit"
  | "legal_notice"
  | "vakalatnama"
  | "misc";

export type FirmRow = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type ProfileRow = {
  id: string;
  firm_id: string;
  full_name: string;
  email: string;
  role: FirmRole;
  bar_council_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CaseRow = {
  id: string;
  firm_id: string;
  created_by: string;
  title: string;
  case_number: string;
  cnr_number: string | null;
  court_name: string;
  case_type: CaseType;
  petitioner: string;
  respondent: string;
  status: CaseStatus;
  stage: CaseStage;
  next_hearing_date: string | null;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CaseMemberRow = {
  id: string;
  firm_id: string;
  case_id: string;
  user_id: string;
  case_role: CaseMemberRole;
  assigned_at: string;
};

export type DocumentRow = {
  id: string;
  firm_id: string;
  case_id: string;
  uploaded_by: string;
  title: string;
  file_name: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  extraction_status: ExtractionStatus;
  requires_ocr: boolean;
  extracted_char_count: number;
  document_category: DocumentCategory;
  extraction_error: string | null;
  created_at: string;
  updated_at: string;
};

export type DocumentPageRow = {
  id: string;
  firm_id: string;
  document_id: string;
  page_number: number;
  text_content: string;
  char_count: number;
  has_selectable_text: boolean;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      firms: {
        Row: FirmRow;
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          firm_id: string;
          full_name: string;
          email: string;
          role?: FirmRole;
          bar_council_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          full_name?: string;
          email?: string;
          role?: FirmRole;
          bar_council_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_firm_id_fkey";
            columns: ["firm_id"];
            isOneToOne: false;
            referencedRelation: "firms";
            referencedColumns: ["id"];
          },
        ];
      };
      cases: {
        Row: CaseRow;
        Insert: {
          id?: string;
          firm_id: string;
          created_by: string;
          title: string;
          case_number: string;
          cnr_number?: string | null;
          court_name: string;
          case_type: CaseType;
          petitioner: string;
          respondent: string;
          status?: CaseStatus;
          stage?: CaseStage;
          next_hearing_date?: string | null;
          notes?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          created_by?: string;
          title?: string;
          case_number?: string;
          cnr_number?: string | null;
          court_name?: string;
          case_type?: CaseType;
          petitioner?: string;
          respondent?: string;
          status?: CaseStatus;
          stage?: CaseStage;
          next_hearing_date?: string | null;
          notes?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cases_firm_id_fkey";
            columns: ["firm_id"];
            isOneToOne: false;
            referencedRelation: "firms";
            referencedColumns: ["id"];
          },
        ];
      };
      case_members: {
        Row: CaseMemberRow;
        Insert: {
          id?: string;
          firm_id: string;
          case_id: string;
          user_id: string;
          case_role?: CaseMemberRole;
          assigned_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          case_id?: string;
          user_id?: string;
          case_role?: CaseMemberRole;
          assigned_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "case_members_case_id_firm_id_fkey";
            columns: ["case_id", "firm_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id", "firm_id"];
          },
          {
            foreignKeyName: "case_members_user_id_firm_id_fkey";
            columns: ["user_id", "firm_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id", "firm_id"];
          },
        ];
      };
      documents: {
        Row: DocumentRow;
        Insert: {
          id?: string;
          firm_id: string;
          case_id: string;
          uploaded_by: string;
          title: string;
          file_name: string;
          storage_bucket?: string;
          storage_path: string;
          mime_type?: string;
          file_size_bytes: number;
          page_count?: number;
          extraction_status?: ExtractionStatus;
          requires_ocr?: boolean;
          extracted_char_count?: number;
          document_category?: DocumentCategory;
          extraction_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          case_id?: string;
          uploaded_by?: string;
          title?: string;
          file_name?: string;
          storage_bucket?: string;
          storage_path?: string;
          mime_type?: string;
          file_size_bytes?: number;
          page_count?: number;
          extraction_status?: ExtractionStatus;
          requires_ocr?: boolean;
          extracted_char_count?: number;
          document_category?: DocumentCategory;
          extraction_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_case_id_firm_id_fkey";
            columns: ["case_id", "firm_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id", "firm_id"];
          },
        ];
      };
      document_pages: {
        Row: DocumentPageRow;
        Insert: {
          id?: string;
          firm_id: string;
          document_id: string;
          page_number: number;
          text_content: string;
          char_count: number;
          has_selectable_text: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          document_id?: string;
          page_number?: number;
          text_content?: string;
          char_count?: number;
          has_selectable_text?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "document_pages_document_id_firm_id_fkey";
            columns: ["document_id", "firm_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id", "firm_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      bootstrap_firm_profile: {
        Args: {
          p_firm_name: string;
          p_full_name: string;
          p_bar_council_id?: string | null;
        };
        Returns: ProfileRow;
      };
      current_user_firm_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
    };
  };
};
