import { BystanderReportFormData, supabase } from '@/lib';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BystanderIncidentType {
  id: string;
  name: string;
  is_active: boolean;
}

export type BystanderReportRow = BystanderReportFormData & {
  id: string;
  submitted_at: string;
  created_at: string;
  status_id: string | null;
  clusters: { id: string; name: string };
  units: { id: string; name: string } | null;
  bystander_incident_types: { id: string; name: string } | null;
  bystander_report_statuses: { id: string; name: string } | null;
  report_missing_persons: { id: string; name: string }[];
  report_casualties: { id: string; name: string | null }[];
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useBystanderReports() {
  return useQuery({
    queryKey: ['bystander-reports'],
    queryFn: async (): Promise<BystanderReportRow[]> => {
      const { data, error } = await supabase
        .from('bystander_reports')
        .select(
          `
          id, cluster_id, unit_id, latitude, longitude, submitted_at, created_at,
          incident_type_id, status_id,
          clusters(id, name),
          units(id, name),
          bystander_incident_types(id, name),
          bystander_report_statuses(id, name),
          report_missing_persons(id, name),
          report_casualties(id, name)
        `
        )
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as BystanderReportRow[];
    },
  });
}

export function useSubmitBystanderReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: BystanderReportFormData) => {
      const { report_missing_persons, report_casualties, ...reportData } = input;

      // 1. Look up the "pending" status id
      const { data: statusRow, error: statusError } = await supabase
        .from('bystander_report_statuses')
        .select('id')
        .eq('name', 'pending')
        .single();

      if (statusError || !statusRow) throw new Error('Could not find pending status');

      // 2. Insert the main bystander report
      const { data: report, error: reportError } = await supabase
        .from('bystander_reports')
        .insert({ ...reportData, status_id: statusRow.id })
        .select()
        .single();

      if (reportError || !report)
        throw new Error(reportError?.message ?? 'Failed to submit report');

      // 3. Insert missing persons
      if (report_missing_persons?.length) {
        const rows = report_missing_persons.map((p) => ({
          bystander_report_id: report.id,
          name: p.name,
          age: p.age ?? null,
          sex: p.sex ?? null,
        }));
        const { error } = await supabase.from('report_missing_persons').insert(rows);
        if (error) throw new Error(`Missing persons: ${error.message}`);
      }

      // 4. Insert casualties
      if (report_casualties?.length) {
        const rows = report_casualties.map((c) => ({
          bystander_report_id: report.id,
          condition_id: c.condition_id,
          name: c.name,
          age: c.age ?? null,
          sex: c.sex ?? null,
        }));
        const { error } = await supabase.from('report_casualties').insert(rows);
        if (error) throw new Error(`Casualties: ${error.message}`);
      }

      return report;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bystander-reports'] });
    },
  });
}

export function useUpdateBystanderReportStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      statusName,
    }: {
      id: string;
      statusName: 'reviewed' | 'verified' | 'dismissed';
    }) => {
      const { data: statusRow, error: statusError } = await supabase
        .from('bystander_report_statuses')
        .select('id')
        .eq('name', statusName)
        .single();

      if (statusError || !statusRow) throw new Error('Could not find status');

      const { data, error } = await supabase
        .from('bystander_reports')
        .update({ status_id: statusRow.id })
        .eq('id', id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bystander-reports'] });
    },
  });
}

export function useBystanderIncidentTypes() {
  return useQuery({
    queryKey: ['bystander-incident-types'],
    queryFn: async (): Promise<BystanderIncidentType[]> => {
      const { data, error } = await supabase
        .from('bystander_incident_types')
        .select('id, name, is_active')
        .eq('is_active', true)
        .order('name');
      if (error) throw new Error(error.message);
      return (data ?? []) as BystanderIncidentType[];
    },
  });
}
