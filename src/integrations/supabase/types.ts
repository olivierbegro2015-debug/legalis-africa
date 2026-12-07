export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string
          context: string
          created_at: string
          detail: string
          entity_id: string | null
          entity_type: string
          id: string
          subject_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role: string
          context?: string
          created_at?: string
          detail?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          subject_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string
          context?: string
          created_at?: string
          detail?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          subject_id?: string | null
        }
        Relationships: []
      }
      client_companies: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      client_contracts: {
        Row: {
          auto_renewal: boolean
          company: string
          counterparty: string
          created_at: string
          end_date: string | null
          id: string
          kind: string
          notice_days: number
          start_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_renewal?: boolean
          company?: string
          counterparty?: string
          created_at?: string
          end_date?: string | null
          id?: string
          kind: string
          notice_days?: number
          start_date?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          auto_renewal?: boolean
          company?: string
          counterparty?: string
          created_at?: string
          end_date?: string | null
          id?: string
          kind?: string
          notice_days?: number
          start_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contract_documents: {
        Row: {
          content_type: string
          contract_id: string
          created_at: string
          file_name: string
          id: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          contract_id: string
          created_at?: string
          file_name: string
          id?: string
          size_bytes: number
          storage_path: string
          user_id?: string
        }
        Update: {
          content_type?: string
          contract_id?: string
          created_at?: string
          file_name?: string
          id?: string
          size_bytes?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_documents_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "client_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_signatures: {
        Row: {
          contract_id: string
          document_id: string
          document_sha256: string
          id: string
          signed_at: string
          signer_capacity: string
          signer_name: string
          statement: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          document_id: string
          document_sha256: string
          id?: string
          signed_at?: string
          signer_capacity?: string
          signer_name: string
          statement: string
          user_id: string
        }
        Update: {
          contract_id?: string
          document_id?: string
          document_sha256?: string
          id?: string
          signed_at?: string
          signer_capacity?: string
          signer_name?: string
          statement?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_signatures_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "client_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_signatures_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "contract_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      convocation_sends: {
        Row: {
          created_at: string
          decision_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decision_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      document_reminders: {
        Row: {
          control_id: string
          id: string
          sent_at: string
          step: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          control_id: string
          id?: string
          sent_at?: string
          step: number
          user_id: string
        }
        Update: {
          control_id?: string
          id?: string
          sent_at?: string
          step?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_reminders_control_id_fkey"
            columns: ["control_id"]
            isOneToOne: false
            referencedRelation: "monthly_controls"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_filings: {
        Row: {
          created_at: string
          declared_on: string
          due_date: string
          id: string
          obligation_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          declared_on: string
          due_date: string
          id?: string
          obligation_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          declared_on?: string
          due_date?: string
          id?: string
          obligation_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_filings_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "fiscal_obligations"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_obligations: {
        Row: {
          company: string
          created_at: string
          due_day: number
          due_month: number
          id: string
          kind: string
          periodicity: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string
          created_at?: string
          due_day: number
          due_month?: number
          id?: string
          kind: string
          periodicity: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          company?: string
          created_at?: string
          due_day?: number
          due_month?: number
          id?: string
          kind?: string
          periodicity?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      governance_attendance: {
        Row: {
          capacity: string
          created_at: string
          decision_id: string
          id: string
          name: string
          position: number
          presence: string
          proxy: string
          shares: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capacity?: string
          created_at?: string
          decision_id: string
          id?: string
          name: string
          position: number
          presence?: string
          proxy?: string
          shares?: number | null
          user_id?: string
        }
        Update: {
          capacity?: string
          created_at?: string
          decision_id?: string
          id?: string
          name?: string
          position?: number
          presence?: string
          proxy?: string
          shares?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "governance_attendance_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "governance_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      governance_decisions: {
        Row: {
          agenda: string
          company: string
          convener: string
          convocation_sent_on: string | null
          created_at: string
          decision_date: string
          id: string
          kind: string
          meeting_place: string
          meeting_time: string
          minutes_done: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agenda?: string
          company?: string
          convener?: string
          convocation_sent_on?: string | null
          created_at?: string
          decision_date: string
          id?: string
          kind: string
          meeting_place?: string
          meeting_time?: string
          minutes_done?: boolean
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          agenda?: string
          company?: string
          convener?: string
          convocation_sent_on?: string | null
          created_at?: string
          decision_date?: string
          id?: string
          kind?: string
          meeting_place?: string
          meeting_time?: string
          minutes_done?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      governance_resolutions: {
        Row: {
          abstentions: number | null
          body: string
          created_at: string
          decision_id: string
          id: string
          position: number
          title: string
          user_id: string
          votes_against: number | null
          votes_for: number | null
        }
        ComputedFields: never
        Insert: {
          abstentions?: number | null
          body?: string
          created_at?: string
          decision_id: string
          id?: string
          position: number
          title: string
          user_id?: string
          votes_against?: number | null
          votes_for?: number | null
        }
        Update: {
          abstentions?: number | null
          body?: string
          created_at?: string
          decision_id?: string
          id?: string
          position?: number
          title?: string
          user_id?: string
          votes_against?: number | null
          votes_for?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "governance_resolutions_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "governance_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_documents: {
        Row: {
          category: string
          content_type: string
          created_at: string
          employee_id: string
          file_name: string
          id: string
          label: string
          size_bytes: number
          storage_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          category: string
          content_type: string
          created_at?: string
          employee_id: string
          file_name: string
          id?: string
          label?: string
          size_bytes: number
          storage_path: string
          uploaded_by?: string
        }
        Update: {
          category?: string
          content_type?: string
          created_at?: string
          employee_id?: string
          file_name?: string
          id?: string
          label?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "hr_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_employees: {
        Row: {
          client_id: string | null
          company: string
          created_at: string
          created_by: string
          full_name: string
          id: string
          position: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          company: string
          created_at?: string
          created_by?: string
          full_name: string
          id?: string
          position?: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          company?: string
          created_at?: string
          created_by?: string
          full_name?: string
          id?: string
          position?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_employees_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_files: {
        Row: {
          company: string
          created_at: string
          fiscal_year_end_month: number
          id: string
          legal_form: string
          manager: string
          rccm: string
          share_capital: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company: string
          created_at?: string
          fiscal_year_end_month?: number
          id?: string
          legal_form: string
          manager?: string
          rccm?: string
          share_capital?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          company?: string
          created_at?: string
          fiscal_year_end_month?: number
          id?: string
          legal_form?: string
          manager?: string
          rccm?: string
          share_capital?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mission_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          assignee: string
          mission_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          assignee: string
          mission_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          assignee?: string
          mission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_assignments_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: true
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_documents: {
        Row: {
          content_type: string
          created_at: string
          file_name: string
          id: string
          mission_id: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          created_at?: string
          file_name: string
          id?: string
          mission_id: string
          size_bytes: number
          storage_path: string
          user_id?: string
        }
        Update: {
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          mission_id?: string
          size_bytes?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_documents_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          label: string
          mission_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          label: string
          mission_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          label?: string
          mission_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_events_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_messages: {
        Row: {
          author_id: string
          author_role: string
          body: string
          created_at: string
          id: string
          mission_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          author_role: string
          body: string
          created_at?: string
          id?: string
          mission_id: string
        }
        Update: {
          author_id?: string
          author_role?: string
          body?: string
          created_at?: string
          id?: string
          mission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_messages_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_summaries: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          mission_id: string
          status: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          mission_id: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          mission_id?: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_summaries_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: true
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          company: string
          created_at: string
          description: string
          id: string
          meeting_mode: string | null
          preferred_slot: string | null
          reference: string
          service_slug: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string
          created_at?: string
          description: string
          id?: string
          meeting_mode?: string | null
          preferred_slot?: string | null
          reference?: string
          service_slug: string
          status?: string
          title: string
          user_id?: string
        }
        Update: {
          company?: string
          created_at?: string
          description?: string
          id?: string
          meeting_mode?: string | null
          preferred_slot?: string | null
          reference?: string
          service_slug?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_control_items: {
        Row: {
          control_id: string
          domain: string
          id: string
          label: string
          note: string
          position: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          control_id: string
          domain: string
          id?: string
          label: string
          note?: string
          position?: number
          status?: string
          updated_at?: string
        }
        Update: {
          control_id?: string
          domain?: string
          id?: string
          label?: string
          note?: string
          position?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_control_items_control_id_fkey"
            columns: ["control_id"]
            isOneToOne: false
            referencedRelation: "monthly_controls"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_controls: {
        Row: {
          company: string
          created_at: string
          id: string
          mission_id: string
          period: string
          report: string
          status: string
          user_id: string
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string
          created_at?: string
          id?: string
          mission_id: string
          period: string
          report?: string
          status?: string
          user_id: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          company?: string
          created_at?: string
          id?: string
          mission_id?: string
          period?: string
          report?: string
          status?: string
          user_id?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monthly_controls_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_followups: {
        Row: {
          active: boolean
          company: string
          created_at: string
          started_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company?: string
          created_at?: string
          started_by?: string | null
          user_id: string
        }
        Update: {
          active?: boolean
          company?: string
          created_at?: string
          started_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      partner_applications: {
        Row: {
          activity: string
          contact_name: string
          country: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          email: string
          id: string
          message: string
          organisation: string
          phone: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          contact_name: string
          country?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email?: string
          id?: string
          message?: string
          organisation: string
          phone?: string
          status?: string
          user_id?: string
        }
        Update: {
          activity?: string
          contact_name?: string
          country?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email?: string
          id?: string
          message?: string
          organisation?: string
          phone?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_referrals: {
        Row: {
          company: string
          consent: boolean
          contact_email: string
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          need: string
          partner_id: string
          service_slug: string
          status: string
          status_at: string | null
          status_by: string | null
        }
        ComputedFields: never
        Insert: {
          company: string
          consent: boolean
          contact_email?: string
          contact_name: string
          contact_phone?: string
          created_at?: string
          id?: string
          need: string
          partner_id?: string
          service_slug?: string
          status?: string
          status_at?: string | null
          status_by?: string | null
        }
        Update: {
          company?: string
          consent?: boolean
          contact_email?: string
          contact_name?: string
          contact_phone?: string
          created_at?: string
          id?: string
          need?: string
          partner_id?: string
          service_slug?: string
          status?: string
          status_at?: string | null
          status_by?: string | null
        }
        Relationships: []
      }
      payment_attempts: {
        Row: {
          checked_at: string | null
          created_at: string
          id: string
          payment_request_id: string
          provider: string
          provider_ref: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          created_at?: string
          id?: string
          payment_request_id: string
          provider: string
          provider_ref?: string | null
          status?: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          id?: string
          payment_request_id?: string
          provider?: string
          provider_ref?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          amount: number
          cancelled_at: string | null
          created_at: string
          created_by: string
          currency: string
          id: string
          label: string
          mission_id: string
          paid_at: string | null
          paid_via: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cancelled_at?: string | null
          created_at?: string
          created_by: string
          currency?: string
          id?: string
          label: string
          mission_id: string
          paid_at?: string | null
          paid_via?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          label?: string
          mission_id?: string
          paid_at?: string | null
          paid_via?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active_company_id: string | null
          company: string
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          active_company_id?: string | null
          company?: string
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          active_company_id?: string | null
          company?: string
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_active_company_id_fkey"
            columns: ["active_company_id"]
            isOneToOne: false
            referencedRelation: "client_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      prospects: {
        Row: {
          company: string
          contact_name: string
          created_at: string
          created_by: string
          email: string
          id: string
          need: string
          next_action: string
          next_action_on: string | null
          notes: string
          phone: string
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company: string
          contact_name?: string
          created_at?: string
          created_by?: string
          email?: string
          id?: string
          need?: string
          next_action?: string
          next_action_on?: string | null
          notes?: string
          phone?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          company?: string
          contact_name?: string
          created_at?: string
          created_by?: string
          email?: string
          id?: string
          need?: string
          next_action?: string
          next_action_on?: string | null
          notes?: string
          phone?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviewer_emails: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      sankofa_event_receipts: {
        Row: {
          api_version: string
          business_id: string
          delivery_id: string
          event_type: string
          occurred_at: string
          processing_status: string
          received_at: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          api_version: string
          business_id: string
          delivery_id: string
          event_type: string
          occurred_at: string
          processing_status?: string
          received_at?: string
          target_id?: string | null
        }
        Update: {
          api_version?: string
          business_id?: string
          delivery_id?: string
          event_type?: string
          occurred_at?: string
          processing_status?: string
          received_at?: string
          target_id?: string | null
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          created_at: string
          created_by: string
          id: string
          minutes: number
          mission_id: string
          role: string
          worked_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          minutes: number
          mission_id: string
          role: string
          worked_on?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          minutes?: number
          mission_id?: string
          role?: string
          worked_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_payment_request: { Args: { _id: string }; Returns: boolean }
      ensure_monthly_controls: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_document_opened: {
        Args: { _document_id: string; _signed_copy: boolean }
        Returns: undefined
      }
      log_hr_document_opened: {
        Args: { _document_id: string }
        Returns: undefined
      }
      open_fiscal_folder: { Args: { _company: string }; Returns: string }
      open_monthly_control_for: {
        Args: { _company: string; _period: string; _user_id: string }
        Returns: undefined
      }
      record_convocation_send: {
        Args: { _decision_id: string; _user_id: string }
        Returns: {
          day_count: number
          meeting_count: number
          send_id: string
        }[]
      }
      request_payment: {
        Args: { _amount: number; _label: string; _mission_id: string }
        Returns: string
      }
      review_fiscal_filing: { Args: { _filing_id: string }; Returns: boolean }
      save_attendance: {
        Args: { _decision_id: string; _entries: Json }
        Returns: undefined
      }
      save_resolutions: {
        Args: { _decision_id: string; _entries: Json }
        Returns: undefined
      }
      start_monthly_followup: {
        Args: { _mission_id: string }
        Returns: undefined
      }
      write_audit: {
        Args: {
          _action: string
          _actor: string
          _context: string
          _detail: string
          _entity_id: string
          _entity_type: string
          _subject: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "reviewer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["reviewer"],
    },
  },
} as const
