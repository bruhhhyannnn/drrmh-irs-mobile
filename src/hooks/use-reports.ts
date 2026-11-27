import type { ReportFormData } from '@/lib';
import { supabase } from '@/lib';
import { useAuthStore } from '@/store';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface ReportCasualtyEntry {
  id: string;
  condition_id: string;
  name: string;
  age: number | null;
  sex: string | null;
}

export interface ReportMissingPersonEntry {
  id: string;
  name: string;
  age: number | null;
  sex: string | null;
}

export interface Report {
  id: string;
  event_id: string;
  cluster_id: string;
  unit_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_name: string | null;
  damage_condition_id: string | null;
  submitted_at: string;
  created_at: string;
  faculty_members: number;
  admin_members: number;
  reps_members: number;
  ra_members: number;
  students: number;
  philcare_staff: number;
  security_personnel: number;
  construction_workers: number;
  tenants: number;
  health_workers: number;
  non_academic_staff: number;
  guests: number;
  event: { id: string; name: string };
  cluster: { id: string; name: string };
  unit: { id: string; name: string } | null;
  casualties: ReportCasualtyEntry[];
  missing_persons: ReportMissingPersonEntry[];
}

const REPORT_LIST_SELECT = `
  id, event_id, cluster_id, unit_id, submitted_at, created_at,
  latitude, longitude, location_name, damage_condition_id,
  faculty_members, admin_members, reps_members, ra_members, students,
  philcare_staff, security_personnel, construction_workers, tenants,
  health_workers, non_academic_staff, guests,
  event:events(id, name),
  cluster:clusters(id, name),
  unit:units(id, name)
`;

const REPORT_DETAIL_SELECT = `
  ${REPORT_LIST_SELECT},
  casualties:report_casualties(id, condition_id, name, age, sex),
  missing_persons:report_missing_persons(id, name, age, sex)
`;

// ─── Hooks ────────────────────────────────────────────────────────────────────
export function useMyReports() {
  const { user } = useAuthStore();

  return useQuery({
    queryKey: ['reports', 'mine', user?.id],
    queryFn: async (): Promise<Report[]> => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('reports')
        .select(REPORT_LIST_SELECT)
        .eq('user_id', user.id)
        .order('submitted_at', { ascending: false });

      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        ...r,
        casualties: [],
        missing_persons: [],
      })) as unknown as Report[];
    },
    enabled: !!user?.id,
    refetchOnMount: 'always',
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: ['reports', id],
    queryFn: async (): Promise<Report | null> => {
      const { data, error } = await supabase
        .from('reports')
        .select(REPORT_DETAIL_SELECT)
        .eq('id', id)
        .single();
      if (error) throw new Error(error.message);
      return data as unknown as Report;
    },
    enabled: !!id,
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: async (payload: ReportFormData) => {
      const { report_casualties, report_missing_persons, ...reportData } = payload;

      const { data: report, error } = await supabase
        .from('reports')
        .insert({ ...reportData, user_id: user?.id ?? null })
        .select()
        .single();

      if (error) throw new Error(error.message);

      const casualtyRows = report_casualties
        .filter((c) => !!c.condition_id)
        .map((c) => ({
          report_id: report.id,
          condition_id: c.condition_id,
          name: c.name,
          age: c.age,
          sex: c.sex,
        }));
      if (casualtyRows.length > 0) {
        const { error: cErr } = await supabase.from('report_casualties').insert(casualtyRows);
        if (cErr) throw new Error(`Casualties: ${cErr.message}`);
      }

      const missingRows = report_missing_persons
        .filter((mp) => mp.name.trim().length > 0)
        .map((mp) => ({
          report_id: report.id,
          name: mp.name.trim(),
          age: mp.age,
          sex: mp.sex,
        }));
      if (missingRows.length > 0) {
        const { error: mErr } = await supabase.from('report_missing_persons').insert(missingRows);
        if (mErr) throw new Error(`Missing persons: ${mErr.message}`);
      }

      return report;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports', 'mine', user?.id] });
    },
  });
}

export function useUpdateReport(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ReportFormData) => {
      const { report_casualties, report_missing_persons, ...reportData } = payload;

      const { data, error } = await supabase
        .from('reports')
        .update(reportData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw new Error(error.message);

      await supabase.from('report_casualties').delete().eq('report_id', id);
      const casualtyRows = report_casualties
        .filter((c) => !!c.condition_id)
        .map((c) => ({
          report_id: id,
          condition_id: c.condition_id,
          name: c.name,
          age: c.age,
          sex: c.sex,
        }));
      if (casualtyRows.length > 0) {
        const { error: cErr } = await supabase.from('report_casualties').insert(casualtyRows);
        if (cErr) throw new Error(`Casualties: ${cErr.message}`);
      }

      await supabase.from('report_missing_persons').delete().eq('report_id', id);
      const missingRows = report_missing_persons
        .filter((mp) => mp.name.trim().length > 0)
        .map((mp) => ({
          report_id: id,
          name: mp.name.trim(),
          age: mp.age,
          sex: mp.sex,
        }));
      if (missingRows.length > 0) {
        const { error: mErr } = await supabase.from('report_missing_persons').insert(missingRows);
        if (mErr) throw new Error(`Missing persons: ${mErr.message}`);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
